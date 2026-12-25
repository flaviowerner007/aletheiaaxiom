#!/usr/bin/env python3
"""Reads the channel's public YouTube feed and updates films.json, the stills and the page.
New film: added on top. Changed title or thumbnail: taken over. Film gone from YouTube: hidden.
Shorts are left out. If YouTube can't be reached, nothing changes."""
import hashlib,io,json,pathlib,re,subprocess,sys,urllib.error,urllib.request
import xml.etree.ElementTree as ET
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parent.parent
FEED='https://www.youtube.com/feeds/videos.xml?channel_id=UCR-dp4uBTiT7bKGgGy4JpyA'
NS={'a':'http://www.w3.org/2005/Atom','y':'http://www.youtube.com/xml/schemas/2015','m':'http://search.yahoo.com/mrss/'}
def get(u):
    q=urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0','Accept-Language':'en'})
    with urllib.request.urlopen(q,timeout=30) as r:return r.read()
def code(v):
    try:get(f'https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v={v}');return 200
    except urllib.error.HTTPError as x:return x.code
    except Exception:return 0
def still(f):
    for n in ('maxresdefault','hqdefault'):
        try:raw=get(f"https://i.ytimg.com/vi/{f['id']}/{n}.jpg");break
        except Exception:raw=None
    if not raw:return
    h=hashlib.sha1(raw).hexdigest()[:12];p=ROOT/'site/img'/f"{f['id']}.webp"
    if h==f.get('still') and p.exists():return
    im=Image.open(io.BytesIO(raw)).convert('RGB');w,hh=im.size;t=round(w*9/16)
    if t<hh:im=im.crop((0,(hh-t)//2,w,(hh-t)//2+t))
    im.save(ROOT/'site/img'/f"{f['id']}-l.webp",quality=86);im.resize((720,405),Image.LANCZOS).save(p,quality=80);f['still']=h
def length(v):
    try:t=get('https://www.youtube.com/watch?v='+v).decode('utf-8','ignore')
    except Exception:return ''
    m=re.search(r'"lengthSeconds":"(\d+)"',t) or re.search(r'"approxDurationMs":"(\d+)\d{3}"',t)
    s=int(m[1]) if m else 0
    return '' if not s else f'{s//60}:{s%60:02}' if s<3600 else f'{s//3600}:{s%3600//60:02}:{s%60:02}'
def words(d):
    paras=[' '.join(p.split()) for p in re.split(r'\n\s*\n',d) if p.strip()]
    text=next((p for p in paras if 'http' not in p and not re.match(r'[\d#]',p)),'')
    out=''
    for s in re.split(r'(?<=[.?!])\s+',text):
        if out and len(out)+len(s)>165:break
        out=(out+' '+s).strip()
    ch=[[a,re.sub(r'^[\s\-–—·]*(?:[IVX]+\s*·\s*)?','',b).strip()] for a,b in re.findall(r'^\s*(\d{1,2}:\d\d)\s+(.+)$',d,re.M)]
    return out,text[:420],[c for c in ch if c[0] not in('0:00','00:00')]
def main():
    p=ROOT/'films.json';films=json.loads(p.read_text('utf-8'));by={f['id']:f for f in films}
    try:root=ET.fromstring(get(FEED))
    except Exception as x:print('Feed not reachable, nothing changed:',x);return
    for en in root.findall('a:entry',NS):
        if '/shorts/' in en.find("a:link[@rel='alternate']",NS).get('href'):continue
        v=en.find('y:videoId',NS).text;t=en.find('a:title',NS).text;d=en.findtext('m:group/m:description','',NS) or ''
        f=by.get(v)
        if not f:
            b,intro,ch=words(d);f=dict(id=v,title=t,date=en.find('a:published',NS).text[:10],length=length(v),blurb=b,intro=intro,chapters=ch,early=False)
            films.append(f);by[v]=f;print('New film:',t)
        elif f['title'].replace('’',"'")!=t.replace('’',"'"):print('New title:',f['title'],'->',t);f['title']=t
        if not f.get('length'):f['length']=length(v)
        still(f)
    c={f['id']:code(f['id']) for f in films}
    if 200 in c.values():
        for f in films:
            if c[f['id']]==200:f.pop('hidden',None)
            elif c[f['id']] in(400,401,403,404):f['hidden']=True;print('Not public any more:',f['title'])
    films=[f for f in films if (ROOT/'site/img'/f"{f['id']}-l.webp").exists() or f.get('hidden')]
    films.sort(key=lambda f:f['date'],reverse=True)
    p.write_text(json.dumps(films,indent=1,ensure_ascii=False)+'\n','utf-8')
    subprocess.run([sys.executable,str(ROOT/'tools/build.py')],check=True)
main()
