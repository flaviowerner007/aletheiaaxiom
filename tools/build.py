#!/usr/bin/env python3
# Writes site/index.html from films.json. Run: python3 tools/build.py
import html,json,pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
Y='https://www.youtube.com/watch?v='
CH='https://www.youtube.com/@aletheiaaxiom'
SUB=CH+'?sub_confirmation=1'
SRC='https://claude.ai/artifact/UDPk6p7cqfatXzwBT4KEPQ'
e=html.escape
def mark(w,cls='draw'):
    return f'<span class="mark {cls}">{w}<svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M4 13C48 7 110 5 168 7c44 1 88 2 126-2-60 5-150 7-212 14 40-3 92-4 140-3"/></svg></span>'
sec=lambda s:int(s.split(':')[0])*60+int(s.split(':')[1])

LIVE=[f for f in json.load(open(ROOT/'films.json')) if not f.get('hidden')]
LIVE.sort(key=lambda f:f['date'],reverse=True)
NOW=[f for f in LIVE if not f.get('early')];EARLY=[f for f in LIVE if f.get('early')];BY={f['id']:f for f in LIVE}
new=NOW[0]
def shot(v):return f'<span class="shot"><img src="img/{v}.webp" width="720" height="405" alt="" loading="lazy"></span>'
# rows of three, with one or two rows of two on top so that no row has a hole
n=len(NOW);wide={0:0,1:4,2:2}[n%3] if n>4 else n
films=''.join(f'<li{" class=w" if i<wide else ""}><a href="{Y}{f["id"]}">{shot(f["id"])}<h3>{e(f["title"])}</h3><p>{e(f["blurb"])}</p>'+(f'<small>{f["length"]}</small>' if f.get('length') else '')+'</a></li>\n' for i,f in enumerate(NOW))
MON='January February March April May June July August September October November December'.split()
when=lambda d:f"{MON[int(d[5:7])-1]} {d[:4]}"
early=''.join(f'<li><a href="{Y}{f["id"]}">{shot(f["id"])}<b>{e(f["title"])}</b><small>{when(f["date"])}</small></a></li>' for f in EARLY)
ft=new.get('feature') or dict(headline='',marked='',lead=new.get('intro') or new['blurb'],theme='night',alt='')
head=f"{e(ft['headline'])} {mark(ft['marked'])}" if ft['headline'] else e(new['title'])
chap=''.join(f'<li><a href="{Y}{new["id"]}&amp;t={sec(a)}s"><span>{a}</span><b>{e(b)}</b></a></li>' for a,b in new.get('chapters',[])[:9])
mins=f"<span>{int(new['length'].split(':')[0])} minutes</span>" if new.get('length') and new['length'].count(':')==1 else ''
PICK=[('tA_N49L7LG4','You’ve never watched one of these','What Happens If You Never Stop Accelerating? 12 minutes, one long flight.'),
('m9pUyRt5V_Y','You lie awake thinking about time','You Exist at Every Age at Once. 14 minutes.'),
('DczQ597HZTU','You want the big one','Is Our Universe Really Balanced on a Knife’s Edge? 24 minutes.')]
fst=''.join(f'<li><a href="{Y}{v}"><span><b>{a}</b><i>{b}</i></span>{shot(v)}</a></li>' for v,a,b in PICK if v in BY)
page=f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Aletheia Axiom</title>
<meta name="claude:search" content="Website of the science film channel Aletheia Axiom. A live ray-traced black hole opens the page. Scrolling zooms out until it is a point inside a whole spiral galaxy, then flies through at constant 1 g with relativistic light effects. Below are the newest film, a pi-on-a-sphere slider, all films from newest to oldest, corrections and a subscribe link. Black, parchment and blue, white serif headlines, one red hand-drawn line.">
<meta name="description" content="Long films about physics, space and maths. Each one starts with something you think you know.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#050507">
<meta property="og:title" content="Aletheia Axiom">
<meta property="og:description" content="Long films about physics, space and maths. Each one starts with something you think you know.">
<link rel="icon" href="img/icon.png">
<link rel="preload" href="fonts/newsreader.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css">
<noscript><style>#flight{{height:auto}}.stage{{position:relative;height:auto;padding-top:120px}}.hero,.cap{{position:relative;inset:auto;opacity:1;visibility:visible}}.cap{{padding:14px 5vw}}.panel,.chips{{display:none}}</style></noscript>
</head>
<body>
<a class="skip" href="#films">Skip to the films</a>
<header class="top"><a class="brand" href="#flight" aria-label="Aletheia Axiom, top of page"><img src="img/logo.png" width="58" height="36" alt=""><span>Aletheia Axiom</span></a>
<nav aria-label="Main"><a href="#films">Films</a><a href="#name">About</a><a href="{SUB}">Subscribe</a></nav></header>
<button id="sound" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 9.5v5h4l5 4v-13l-5 4z" fill="currentColor"/><path class="on" d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="off" d="M16 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>Sound off</span></button>
<main>
<section id="flight" aria-label="Introduction and a flight across the galaxy">
<div class="stage">
<canvas id="sky" aria-hidden="true"></canvas><div id="dot" aria-hidden="true"></div>
<div class="hero"><h1>Something you believe about the universe is {mark('wrong.','')}</h1>
<p class="lead">Aletheia Axiom makes long films about physics, space and maths. Each one starts with something you think you know.</p>
<div class="acts"><a class="btn" href="#films">Choose a film</a><a class="link" href="#newest">See the newest one</a></div></div>
<p class="cap" data-at="8,18">A black hole like this sits in the middle of our galaxy. It weighs as much as four million Suns.</p>
<p class="cap" data-at="20.5,33.5">Nobody has ever seen our galaxy from outside. So here’s another one, photographed by Hubble.</p>
<p class="cap" data-at="36,42.5">Now fly through it. The ship pushes at 1 g, so the floor feels like Earth.</p>
<p class="cap" data-at="44.5,53">You’re heading straight for the galaxy, and it seems to shrink. Going fast does that to light.</p>
<p class="cap" data-at="55,64">Eleven years in, everything ahead fits into one point. Turn the ship round and brake.</p>
<p class="cap" data-at="68,82">Now you’re looking back. As you slow down, the light catches up.</p>
<p class="cap" data-at="86,97.5">You covered 100,000 light-years in 22 years. Back on Earth, 100,000 years have gone by.<br><a class="link" href="{Y}tA_N49L7LG4">Watch the film about this trip</a></p>
<div class="scale"><span>Distance to the black hole</span><b id="o-far">210 million km</b></div>
<div class="panel"><dl><div><dt>Your clock</dt><dd id="o-ship">0.0 years</dd></div><div><dt>Clock on Earth</dt><dd id="o-earth">0.0 years</dd></div><div><dt>Speed of light reached</dt><dd id="o-speed">0%</dd></div><div><dt>Distance flown</dt><dd id="o-dist">0.0 ly</dd></div></dl>
<p class="fine">Clocks, speed and the bending of light follow Einstein’s equations. Brightness is toned down, and single stars are invented. Galaxy: M101, <a href="https://esahubble.org/images/heic0602a/">ESA/Hubble &amp; NASA</a>, CC BY 4.0, cropped and turned into 3D.</p></div>
</div>
</section>

<section class="band new {ft['theme']}" id="newest"><div class="wrap">
<h2>{head}</h2>
<p class="lead">{e(ft['lead'])}</p>
<div class="grid"><a class="plate" href="{Y}{new['id']}"><img src="img/{new['id']}-l.webp" width="1280" height="720" alt="{e(ft['alt'] or new['title'])}"></a>
<div><ol class="chap" aria-label="Chapters">{chap}</ol><div class="acts"><a class="btn" href="{Y}{new['id']}">Watch the film</a>{mins}</div></div></div>
</div></section>

<section class="band pi"><div class="wrap grid">
<div><h2>Pi isn’t always 3.14</h2>
<p class="lead">Pi is the distance around a circle divided by the distance across. Draw that circle on a ball and make it bigger.</p>
<p class="big" id="pi" aria-live="off">3.14</p>
<label for="size">Size of the circle</label><input type="range" id="size" min="4" max="90" value="52">
<p id="say"></p>
<a class="link" href="{Y}QBd5ksxwykw">From an early film: The Equation That Proves Pi Is 4</a></div>
<svg viewBox="30 30 540 540" role="img" aria-label="A ball with a circle drawn around its top and a line across the surface through the middle"><circle cx="300" cy="300" r="250" fill="#2a40cf"/><path id="net" fill="none" stroke="#8c9bff" stroke-width="1.2" opacity=".55"/><path id="ring2" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="3 9" opacity=".6"/><path id="across" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path id="ring" fill="none" stroke="#ff3b30" stroke-width="8" stroke-linecap="round"/></svg>
</div></section>

<section class="band" id="films"><div class="wrap">
<h2>Each film has to beat the last {mark('one.')}</h2>
<p class="lead">Newest first. The further down you scroll, the further back you go.</p>
<ul class="films">
{films}</ul>
<div class="early"><h3>Where it started</h3><p class="lead">The first films, from summer 2026. I make them differently now. They stay up so you can see how far it’s come.</p><ul>{early}</ul></div>
</div></section>

<section class="dam"><div class="pic"><img src="img/Bp-B8MwnBhs-l.webp" width="1280" height="720" loading="lazy" alt="Model of a tall white dam between two mountains, with a dark lake behind it"></div>
<div class="txt"><div class="wrap cols"><h2>The dam held. It’s still {mark('standing.')}</h2>
<div><p class="lead">On 9 October 1963 a mountain fell into the lake behind it, and the town below was gone four minutes later. A geologist had read the rock correctly in 1959. His father designed the dam.</p><p><a class="link" href="{Y}Bp-B8MwnBhs">Watch the film about Vajont</a></p></div></div></div></section>

<section class="band move"><div class="wrap"><h2>You haven’t been sitting still</h2>
<p class="far"><span id="k-you">0</span> km</p>
<p class="lead">That’s how far you’ve travelled since you opened this page. The Sun is carrying you through the oldest light in the universe at about 370 kilometres a second.</p>
<dl><div><dt>Your trip around the Sun</dt><dd><span id="k-earth">0</span> km</dd></div><div><dt>Light, in the same time</dt><dd><span id="k-light">0</span> km</dd></div></dl></div></section>

<section class="band first"><div class="wrap"><h2>Where to start</h2><ul>{fst}</ul></div></section>

<section class="band fix"><div class="wrap"><h2>When I get it wrong, I say so</h2>
<p class="lead">Sources have their own page, and corrections go in the description under the film. This one is from the multiverse film, at 17:10.</p>
<div class="say"><p><span>What I said</span>The limit is below about <s>six percent</s> of what was announced.</p><p><span>What’s right</span>It’s about a sixth. The signal still didn’t survive.</p></div>
<div class="acts"><a class="link" href="{SRC}">See sources and credits</a></div></div></section>

<section class="band name" id="name"><div class="wrap grid"><img src="img/mark.webp" width="800" height="800" loading="lazy" alt="The channel’s sign, a loop drawn by hand in white and blue lines">
<div><h2>What the name means</h2><dl><div><dt>Aletheia</dt><dd>The Greek word for truth. Taken apart, it says “not hidden”.</dd></div><div><dt>Axiom</dt><dd>A statement you accept without proof, because everything else is built on it.</dd></div></dl>
<p class="lead">The films look for the statement everyone accepted, and check it. The scenes are built in 3D, one film at a time.</p></div></div></section>

<section class="end"><div class="hold"><div class="in"><h2>The next film is about something else you’re {mark('sure of.')}</h2><div class="acts"><a class="btn" href="{SUB}">Subscribe on YouTube</a></div></div></div></section>
</main>
<footer><span>Aletheia Axiom</span><span><a href="{CH}">YouTube</a> &nbsp; <a href="{SRC}">Sources and credits</a> &nbsp; <a href="impressum.html">Impressum</a> &nbsp; <a href="datenschutz.html">Privacy (Datenschutz)</a></span><p class="cred">Galaxy photo: <a href="https://esahubble.org/images/heic0602a/">European Space Agency &amp; NASA</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, cropped, recoloured and turned into 3D. Project investigators for the original Hubble data: K.D. Kuntz (GSFC), F. Bresolin (University of Hawaii), J. Trauger (JPL), J. Mould (NOAO), and Y.-H. Chu (University of Illinois, Urbana). Image processing: Davide De Martin (ESA/Hubble). CFHT image: Canada-France-Hawaii Telescope/J.-C. Cuillandre/Coelum. NOAO image: George Jacoby, Bruce Bohannan, Mark Hanna/NOAO/AURA/NSF.</p></footer>
<script src="lib/gsap.min.js"></script><script src="lib/ScrollTrigger.min.js"></script><script src="lib/lenis.min.js"></script><script src="engine.js"></script><script src="sound.js"></script><script src="main.js"></script>
</body></html>'''
(ROOT/'site/index.html').write_text(page,encoding='utf-8')


# Impressum and privacy page. Address is the rented one, never a private address.
ADDR='Aletheia Axiom<br>Flavio Charilaos Werner<br>c/o Online-Impressum 14545<br>Europaring 90<br>53757 Sankt Augustin<br>Deutschland'
MAIL='<a href="mailto:contact@aletheiaaxiom.com">contact@aletheiaaxiom.com</a>'
HUB='https://mein.online-impressum.de/aletheia-axiom/'
def legal(name,title,body):
    (ROOT/'site'/name).write_text(f'''<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>{title} | Aletheia Axiom</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#050507">
<link rel="icon" href="img/icon.png"><link rel="stylesheet" href="style.css"></head><body>
<main class="legal"><p><a class="back" href="./">Back to Aletheia Axiom</a></p><h1>{title}</h1>{body}</main>
<footer><span>Aletheia Axiom</span><span><a href="impressum.html">Impressum</a> &nbsp; <a href="datenschutz.html">Privacy (Datenschutz)</a></span></footer>
</body></html>''',encoding='utf-8')

legal('impressum.html','Impressum',f'''
<p>{ADDR}</p>
<p>E-Mail: {MAIL}<br>Zweiter Kontaktweg: <a href="{HUB}#zweiterkontaktweg">Kontaktformular</a></p>
<h2>Geltungsbereich</h2><p>Dieses Impressum gilt für diese Website und für den YouTube-Kanal <a href="{CH}">Aletheia Axiom</a>.</p>
<h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2><p>Flavio Charilaos Werner, Anschrift wie oben</p>
<h2>Zuständige Aufsichtsbehörde</h2><p>Landesanstalt für Kommunikation Baden-Württemberg, <a href="https://www.lfk.de/">lfk.de</a><br>Sitzland: Deutschland</p>
<h2>Umsatzsteuer</h2><p>Kein Ausweis von Umsatzsteuer, da Kleinunternehmer nach § 19 UStG.</p>
<h2>Verbraucherstreitbeilegung</h2><p>Ich bin nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>''')

legal('datenschutz.html','Datenschutzerklärung',f'''
<p lang="en">In short: this site sets no cookies, has no analytics and loads nothing from YouTube until you click a link. The host, GitHub, logs your IP address for security.</p>
<h2>Verantwortlich</h2><p>{ADDR}<br>E-Mail: {MAIL}</p>
<h2>Aufruf der Website</h2><p>Die Website liegt bei GitHub Pages, einem Dienst der GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA. Beim Aufruf überträgt dein Browser technisch nötige Daten an GitHub, vor allem deine IP-Adresse, den Zeitpunkt, die aufgerufene Datei und Angaben zu Browser und Gerät. GitHub speichert die IP-Adresse nach eigenen Angaben zu Sicherheitszwecken. Ich selbst bekomme diese Protokolle nicht. Wie lange sie gespeichert werden, legt GitHub fest.</p>
<p>Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Mein berechtigtes Interesse ist, die Website sicher und zuverlässig bereitzustellen. Dabei werden Daten in die USA übertragen. Mehr dazu steht in der <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">Datenschutzerklärung von GitHub</a>.</p>
<h2>Keine Cookies, kein Tracking</h2><p>Diese Website setzt keine Cookies, speichert nichts in deinem Browser und nutzt keine Statistik- oder Werbedienste. Schriften, Bilder und Skripte kommen vom selben Hoster wie die Seite.</p>
<h2>Links zu YouTube und anderen Seiten</h2><p>Die Filme sind nur verlinkt und nicht eingebettet. Erst wenn du auf einen Link klickst, öffnet sich die fremde Seite, und deren Anbieter verarbeitet deine Daten. Bei YouTube ist das Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland. Es gilt die <a href="https://policies.google.com/privacy?hl=de">Datenschutzerklärung von Google</a>.</p>
<h2>Kontakt per E-Mail</h2><p>Wenn du mir schreibst, verarbeite ich deine Adresse und deine Nachricht, um zu antworten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO, bei Anfragen zu einem Vertrag Art. 6 Abs. 1 lit. b DSGVO. Das Postfach läuft über Microsoft 365. Ich lösche Nachrichten, wenn sie nicht mehr gebraucht werden und keine gesetzliche Aufbewahrungspflicht besteht.</p>
<p>Das <a href="{HUB}#zweiterkontaktweg">Kontaktformular</a> liegt auf der Seite von Online-Impressum.de. Dort gilt die <a href="https://online-impressum.de/datenschutzerklaerung/">Datenschutzerklärung dieses Anbieters</a>.</p>
<h2>Deine Rechte</h2><p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit. Eine Mail an {MAIL} genügt.</p>
<p><strong>Widerspruch: Du kannst einer Verarbeitung nach Art. 6 Abs. 1 lit. f DSGVO jederzeit aus Gründen widersprechen, die sich aus deiner besonderen Situation ergeben.</strong></p>
<p>Du kannst dich außerdem bei einer Datenschutzbehörde beschweren, zum Beispiel beim <a href="https://www.baden-wuerttemberg.datenschutz.de/">Landesbeauftragten für den Datenschutz und die Informationsfreiheit Baden-Württemberg</a>.</p>
<p>Stand: Dezember 2026</p>''')
