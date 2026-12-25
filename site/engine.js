/* One renderer for the whole trip: black hole, stars and galaxy share a camera and a picture.

   Black hole: light around it moves on a curve that depends only on how close it passes.
   All those curves are solved once at start (Schwarzschild metric) and stored in a table,
   so a pixel only looks up where its ray crosses the glowing disc.
   Galaxy: Hubble photo of M101 spread out as a thin 3D disc, with a sharper cut of its middle.
   Glow: the bright parts are blurred at six sizes and added back, as a camera lens does. */
window.spaceEngine = (cv, onReady) => {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_float_linear');
  const small = innerWidth < 760, TAU = Math.PI * 2;

  /* ---- the table of light paths ---- */
  const NP = 1024, NB = 512, PM = 3.7 * Math.PI, BC = 1.5 * Math.sqrt(3), BX = 16;
  const rowB = j => { const y = 2 * (j + .5) / NB - 1; return BC + Math.sign(y) * Math.pow(Math.abs(y), 3) * (y < 0 ? BC : BX - BC); };
  const path = new Float32Array(NP * NB * 4), endP = new Float32Array(NB);
  for (let j = 0; j < NB; j++) {
    const b = Math.max(.02, rowB(j)); let u = 0, v = 1 / b, dead = false, out = 99; const h = PM / (NP - 1) / 3, f = x => -x + 1.5 * x * x;
    for (let i = 0; i < NP; i++) {
      const k = (j * NP + i) * 4; path[k] = u; path[k + 1] = v;
      for (let s = 0; s < 3 && !dead; s++) {
        const a1 = f(u), b1 = v, a2 = f(u + h / 2 * b1), b2 = v + h / 2 * a1, a3 = f(u + h / 2 * b2), b3 = v + h / 2 * a2, a4 = f(u + h * b3), b4 = v + h * a3;
        const nu = u + h / 6 * (b1 + 2 * b2 + 2 * b3 + b4); v += h / 6 * (a1 + 2 * a2 + 2 * a3 + a4);
        if (nu <= 0 && u > 0 && out === 99) out = (i + (s + u / (u - nu)) / 3) * PM / (NP - 1);
        u = nu; if (u > 1.15 || u < -.4) dead = true;
      }
    }
    endP[j] = out;
  }
  const T = (w, h, int, fmt, type, data, filt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt === gl.NEAREST ? filt : gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
  const tPath = T(NP, NB, gl.RGBA32F, gl.RGBA, gl.FLOAT, path, gl.NEAREST), rows = new Float32Array(NB * 4), tRow = T(NB, 1, gl.RGBA32F, gl.RGBA, gl.FLOAT, rows, gl.NEAREST);
  const startAt = D => { const u0 = 1 / D;               // where on each curve the camera sits
    for (let j = 0; j < NB; j++) { let lo = 0, hi = NP - 1, base = j * NP * 4;
      // the rising part only: u grows until the turning point
      let a = 0, z = Math.min(NP - 1, (Math.PI * .75 / PM * NP) | 0); while (a < z) { const m = (a + z) >> 1; path[base + m * 4] < u0 && path[base + m * 4 + 1] > 0 ? a = m + 1 : z = m; }
      const i = Math.max(1, a), p = path[base + (i - 1) * 4], q = path[base + i * 4], k = q > p ? Math.min(1, Math.max(0, (u0 - p) / (q - p))) : 1;
      rows[j * 4] = (i - 1 + k) * PM / (NP - 1); rows[j * 4 + 1] = endP[j]; }
    gl.bindTexture(gl.TEXTURE_2D, tRow); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NB, 1, gl.RGBA, gl.FLOAT, rows); };

  /* ---- gas pattern, tiles in both directions ---- */
  const NS = 512, gas = new Uint8Array(NS * NS * 4); { let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sm = t => t * t * (3 - 2 * t);
    const layer = (fx, fy) => { const g = Array.from({ length: fx * fy }, rnd), o = new Float32Array(NS * NS); for (let y = 0; y < NS; y++) { const Y = y * fy / NS, y0 = Y | 0, ty = sm(Y - y0), y1 = (y0 + 1) % fy;
      for (let x = 0; x < NS; x++) { const X = x * fx / NS, x0 = X | 0, tx = sm(X - x0), x1 = (x0 + 1) % fx; const a = g[y0 * fx + x0], b = g[y0 * fx + x1], c = g[y1 * fx + x0], d = g[y1 * fx + x1]; o[y * NS + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty; } } return o; };
    const mix = (list) => { const o = new Float32Array(NS * NS); let W = 0; for (const [a, b, w] of list) { const l = layer(a, b); W += w; for (let i = 0; i < o.length; i++) o[i] += l[i] * w; } return o.map(v => v / W); };
    const A = mix([[4, 24, 1], [7, 52, .8], [12, 110, .6], [20, 220, .45], [40, 256, .3]]), B = mix([[6, 6, 1], [13, 13, .6], [27, 27, .4], [54, 54, .25]]), C = mix([[16, 90, 1], [40, 256, .8], [90, 256, .5]]);
    for (let i = 0; i < NS * NS; i++) { gas[i * 4] = Math.max(0, Math.min(255, (A[i] - .5) * 560 + 128)); gas[i * 4 + 1] = Math.max(0, Math.min(255, (B[i] - .5) * 420 + 128)); gas[i * 4 + 2] = Math.max(0, Math.min(255, (C[i] - .5) * 420 + 128)); gas[i * 4 + 3] = 255; } }
  const tGas = T(NS, NS, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gas, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT);

  /* ---- programs ---- */
  const FULL = `#version 300 es\nin vec2 p;out vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`, HEAD = '#version 300 es\nprecision highp float;precision highp sampler2D;';
  const progs = {}, par = gl.getExtension('KHR_parallel_shader_compile');
  const make = (name, vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'a'); gl.linkProgram(p); progs[name] = { p }; };
  const VIEW = `uniform vec2 res,off;uniform vec3 R,U,F;uniform float K,W;
vec3 ray(vec2 px,out float c){vec2 q=((px-.5*res)-off)/(2.*K);float l=length(q),th=l*exp(clamp(W,-12.,12.));float s;if(th>1e4){c=-1.;s=0.;}else{c=(1.-th*th)/(1.+th*th);s=2.*th/(1.+th*th);}vec2 e=q/max(l,1e-7);return normalize(R*e.x*s+U*e.y*s+F*c);}`;

  make('hole', FULL, HEAD + VIEW + `
in vec2 uv;out vec4 o;uniform sampler2D path,row,gas;uniform vec3 C;uniform float D,t,bg;
const float PM=${PM.toFixed(6)},BC=${BC.toFixed(6)},BX=${BX}.;
vec4 P(float y,float psi){float x=clamp(psi/PM,0.,1.)*${NP - 1}.,Y=clamp(y*${NB}.-.5,0.,${NB - 1}.001);ivec2 i=ivec2(int(x),int(Y));vec2 f=vec2(fract(x),fract(Y));ivec2 m=ivec2(${NP - 1},${NB - 1});
 if(Y>${NB / 2 - 1}.&&Y<${NB / 2}.)f.y=step(.5,f.y); // never blend a swallowed ray with one that gets away
 return mix(mix(texelFetch(path,i,0),texelFetch(path,min(i+ivec2(1,0),m),0),f.x),mix(texelFetch(path,min(i+ivec2(0,1),m),0),texelFetch(path,min(i+1,m),0),f.x),f.y);}
vec2 S(float y){float Y=clamp(y*${NB}.-.5,0.,${NB - 1}.001);int i=int(Y);float f=fract(Y);if(i==${NB / 2 - 1})f=step(.5,f);return mix(texelFetch(row,ivec2(i,0),0).xy,texelFetch(row,ivec2(min(i+1,${NB - 1}),0),0).xy,f);}
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 stars(vec3 d){vec3 c=vec3(0.);for(int l=0;l<2;l++){float s=l==0?62.:130.;vec3 q=d*s,i=floor(q);float h=h1(i+float(l)*31.);if(h>.984){vec3 w=vec3(h1(i+3.),h1(i+5.),h1(i+9.))*.6+.2;float g=length(q-i-w);c+=mix(vec3(1.,.72,.5),vec3(.6,.78,1.),h1(i+13.))*smoothstep(.22,0.,g)*(l==0?2.4*h1(i+7.):.6);}}
 float b=dot(d,normalize(vec3(-.45,.8,.38)));vec2 e=vec2(atan(d.x,d.z)*.32,d.y*.6);float m=texture(gas,e).g;c+=mix(vec3(.010,.014,.035),vec3(.06,.030,.014),m)*exp(-b*b*14.)*m*1.6;return c;}
vec3 heat(float k){return k<.5?mix(vec3(.16,.007,.0008),vec3(1.,.17,.016),k*2.):mix(vec3(1.,.17,.016),vec3(1.,.74,.47),k*2.-1.);}
void main(){float c0;vec3 v=ray(gl_FragCoord.xy,c0);
 float ca=clamp(dot(v,-C),-1.,1.);vec3 e2=v+C*ca;float sa=length(e2);e2/=max(sa,1e-6);float b=D*sa/sqrt(1.-1./D);
 vec3 col=vec3(0.);float tr=1.;vec3 out_=v;bool gone=false;
 if(ca>0.&&b<BX){float d=b-BC,y=.5+.5*sign(d)*pow(abs(d)/(d<0.?BC:BX-BC),1./3.);vec2 s=S(y);gone=d<0.;
  float first=atan(C.y,-e2.y);if(first<0.)first+=3.14159265;
  for(int k=0;k<3;k++){float dl=first+float(k)*3.14159265,ps=s.x+dl;if(ps>PM||(!gone&&ps>s.y))break;vec4 q=P(y,ps);if(q.x<=.02)continue;if(q.x>=.99)break;
   float r=1./q.x;if(r>2.6&&r<13.){
    vec3 er=cos(dl)*C+sin(dl)*e2,ed=-sin(dl)*C+cos(dl)*e2,x=er*r;vec3 dir=normalize(er*(-r*r*q.y)+ed*r);
    float fw=min(length(fwidth(x.xz)),3.),lod=log2(max(1.,fw*${NS}.*.16));
    float a=atan(x.z,x.x)/6.2831853,w=.9*pow(r/3.,-1.5)/6.2831853,Tm=14.,f1=fract(t/Tm),f2=fract(t/Tm+.5);
    float rr=log(r)*.62;vec3 n1=textureLod(gas,vec2(a*2.+w*(f1-.5)*Tm*2.,rr),lod).rgb,n2=textureLod(gas,vec2(a*2.+w*(f2-.5)*Tm*2.+.37,rr+.29),lod).rgb;
    vec3 n=mix(n1,n2,abs(f1*2.-1.));float n0=n.r*.62+n.g*.25+n.b*.25;
    float beta=sqrt(.5/(r-1.));vec3 ro=normalize(vec3(-x.z,0.,x.x));float g=sqrt(1.-1.5/r)/(1.+beta*dot(ro,dir));
    float edge=smoothstep(2.65,3.2,r)*(1.-smoothstep(5.4,12.5,r+n.g*2.4-1.2));
    float den=edge*smoothstep(.26,.84,n0+.14*edge);float fil=pow(n0,3.6)*2.5+.07;
    float k2=pow(2.9/r,1.05)*g;
    vec3 em=heat(clamp(k2*.92+.20*n0-.03,0.,1.))*den*fil*pow(g,2.6)*pow(3./r,1.5)*9.5;
    if(k==2)em*=.8;col+=tr*em;tr*=1.-min(.96,den*1.15);}}
  if(!gone){float de=s.y-s.x;out_=normalize(cos(de)*C+sin(de)*e2);}
  float ring=abs(b-BC)/max(fwidth(b),1e-4);col+=tr*vec3(1.,.56,.27)*.55*exp(-ring*ring*.5)*smoothstep(400.,30.,D);
 }else if(ca>0.)out_=normalize(v-C*(1./b+1.47/(b*b))*(1.+ca));
 float al=gone?1.:1.-tr*(1.-bg);if(!gone&&bg>0.)col+=tr*bg*stars(out_);
 o=vec4(col,al);}`);

  make('disc', FULL, HEAD + VIEW + `
in vec2 uv;out vec4 o;uniform sampler2D tex,det,gas;uniform vec3 cam;uniform float gain,core,near,haze,zoom;
void main(){float c;vec3 d=ray(gl_FragCoord.xy,c);float cw=.5*(exp(W)+exp(-W)),sw=.5*(exp(W)-exp(-W)),Dp=cw+sw*c;vec3 col=vec3(0.);
 if(gain>.002){float dy=abs(d.y)<.0008?.0008*(d.y<0.?-1.:1.):d.y;
 for(int i=0;i<9;i++){float u=(float(i)-4.)/4.,y=.020*u*abs(u);float s=(y-cam.y)/dy;vec3 x=cam+d*s;float r=length(x.xz);
  float h=.0035+.006*exp(-r*r*70.),w=exp(-abs(y)/h);vec2 q=x.xz*.5+.5;vec3 g=texture(tex,q).rgb;float m=near*smoothstep(.235,.15,r);
  vec3 g2=texture(det,x.xz*2.+.5).rgb;g=mix(g,pow(g2,vec3(1.75))*1.30,m);
  col+=pow(g,vec3(2.2))*w*(i==4?1.5:1.)/2.9*step(0.,s)*step(r,.995)*smoothstep(.0,.05,s);}
 col*=gain/max(abs(d.y),.55);}
 if(haze>.002){ // faint clouds around the middle: endless zoom through eight sizes of the same pattern
  float a=atan(dot(d,U),dot(d,R)),l=log2(max(1e-3,acos(clamp(c,-1.,1.))));vec3 z=vec3(0.);
  for(int i=0;i<2;i++){float n=textureLod(gas,vec2(a/6.2831853*(i==0?2.:3.)+float(i)*.31+l*.07,(l+zoom*3.32)*(i==0?.09:.16)),0.).g;float f=smoothstep(.42,.95,n);z+=mix(vec3(.050,.018,.007),vec3(.009,.016,.042),i==0?0.:1.)*f*f;}
  col+=z*haze*smoothstep(-6.,-1.5,l);}
 float b=Dp>1.?min(pow(Dp,.9),2.4):pow(Dp,2.2);col*=b*mix(vec3(1.),Dp>1.?vec3(.62,.88,1.7):vec3(1.5,.50,.22),clamp(abs(log(Dp))*.7,0.,1.));
 float rp=length(gl_FragCoord.xy-.5*res-off)/(max(res.x,res.y)/1366.);col+=core*b*vec3(1.,.86,.68)*(5./pow(1.+rp*rp*.5,2.));
 o=vec4(col,1.);}`);

  /* stars: each one is a line from where it was to where it is, plus a round head */
  make('star', `#version 300 es\nprecision highp float;in vec4 p;in vec3 a;uniform vec2 res,off,off0;uniform vec3 C1,R,U,F;uniform float K,W,W0,logD,logD0,fade,dpr,mode;out vec3 col;
vec3 heat(float t){t=clamp(t,1500.,40000.)/100.;float r=t<66.?1.:clamp(1.293*pow(t-60.,-.1332),0.,1.);float g=t<66.?clamp(.39*log(t)-.632,0.,1.):clamp(1.13*pow(t-60.,-.0755),0.,1.);float b=t>66.?1.:(t<19.?0.:clamp(.543*log(t-10.)-1.196,0.,1.));return pow(vec3(r,g,b),vec3(2.2));}
vec2 at(float lg,float w,vec2 of,out float n,out float z){vec3 e=p.xyz*pow(10.,clamp(p.w-lg,-6.,3.5))-C1;n=length(e);vec3 d=vec3(dot(e,R),dot(e,U),dot(e,F))/n;z=d.z;return d.xy/(1.+d.z+1e-4)*exp(-clamp(w,-9.,12.))*2.*K+of;}
void main(){float n,z,n0,z0;vec2 A=at(logD,W,off,n,z),B=at(logD0,W0,off0,n0,z0);float len=length(A-B);bool far=max(abs(A.x)/res.x,abs(A.y)/res.y)>4.;
 vec2 P=mode>.5?mix(A,B,a.z):A;gl_Position=vec4(P/(res*.5),0.,1.);if(far)gl_Position=vec4(3.,3.,0.,1.);
 float q=p.w-logD,D=.5*(exp(W)+exp(-W))+.5*(exp(W)-exp(-W))*z;
 float l=a.y*smoothstep(-1.7,-.5,q)*clamp(pow(D,W<0.?1.5:.8),W<0.?0.:.1,2.4)*mix(1.,.5,smoothstep(.6,2.6,abs(W)))*mix(1.,fade,step(p.w,13.));
 float nr=q<3.?clamp(.35/n,0.,4.):0.;l*=1.+nr;vec3 c=heat(a.x*clamp(D,.3,6.))*l;
 float px=len/dpr;if(mode>.5)col=c*(1.-a.z)*smoothstep(1.2,4.,px)*2.6/(1.+px*.035);else col=c*2.2/(1.+px*.06);
 gl_PointSize=max(1.4,1.2+min(a.y,1.6)*2.6+nr*1.4)*dpr;}`,
`${HEAD}in vec3 col;out vec4 o;uniform float mode;void main(){float f=1.;if(mode<.5){float r=length(gl_PointCoord-.5)*2.;f=exp(-r*r*3.4)*step(r,1.);}o=vec4(col*f,0.);}`);
  make('down', FULL, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D s;uniform vec2 px;uniform float first;vec3 g(vec2 d){vec3 c=min(texture(s,uv+d*px).rgb,vec3(40.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.25):c;}
void main(){o=vec4(g(vec2(0.))*.125+(g(vec2(-2,2))+g(vec2(2,2))+g(vec2(-2,-2))+g(vec2(2,-2)))*.03125+(g(vec2(0,2))+g(vec2(2,0))+g(vec2(0,-2))+g(vec2(-2,0)))*.0625+(g(vec2(-1,1))+g(vec2(1,1))+g(vec2(-1,-1))+g(vec2(1,-1)))*.125,1.);}`);
  make('up', FULL, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D s;uniform vec2 px;uniform float amt;void main(){vec3 c=texture(s,uv).rgb*4.;for(int i=0;i<4;i++){vec2 d=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);c+=texture(s,uv+d*px).rgb*2.;}c+=texture(s,uv+px).rgb+texture(s,uv-px).rgb+texture(s,uv+px*vec2(1,-1)).rgb+texture(s,uv+px*vec2(-1,1)).rgb;o=vec4(c/16.*amt,1.);}`);
  make('film', FULL, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D s,b;uniform float bloom,expo,t,speed,flood;uniform vec2 res,mid;uniform vec3 floodC;
vec3 tone(vec3 x){x*=.72;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=uv-mid;float k=speed*.012;vec3 c=k>.0004?vec3(texture(s,uv-d*k).r,texture(s,uv).g,texture(s,uv+d*k).b):texture(s,uv).rgb;c=mix(c,texture(b,uv).rgb,bloom);c*=expo;
 vec2 e=uv-.5;c*=1.-dot(e,e)*.55;c=pow(tone(c),vec3(1./2.2));
 float n=fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.018;
 if(flood>0.){float r=length(d*vec2(res.x/res.y,1.));float f=smoothstep(0.,1.,flood*2.6-r*1.25);c=mix(c+f*(1.-f)*1.2,floodC,f);}
 o=vec4(c,1.);}`);

  /* ---- star positions, in powers of ten of the horizon radius ---- */
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const N = small ? 16000 : 38000, data = new Float32Array(N * 14), TK = [3300, 4200, 5400, 6700, 9500, 15000];
  for (let i = 0; i < N; i++) { const z = rnd() * 2 - 1, a = rnd() * TAU, c = Math.sqrt(1 - z * z), kind = i % 20, big = Math.pow(rnd(), 9); let y = z, lr, l = .05 + .26 * rnd() * rnd() + big * 2.4;
    if (kind < 11) { lr = 3.4 + 5.9 * rnd(); y *= 1 - .8 * Math.max(0, (lr - 7.6) / 1.7); } else if (kind < 16) { lr = 9.2 + 1.35 * Math.sqrt(rnd()); y *= .05; l *= .8; } else { lr = 14; l = .02 + .10 * rnd() * rnd() + big * .6; }
    const h = Math.hypot(c, y), row = [c * Math.cos(a) / h, y / h, c * Math.sin(a) / h, lr, TK[rnd() * 6 | 0], l]; data.set([...row, 0, ...row, 1], i * 14); }
  const quad = gl.createVertexArray(), lines = gl.createVertexArray(), heads = gl.createVertexArray();
  gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (const [v, st] of [[lines, 28], [heads, 56]]) { gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, st, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, st, 16); }

  /* ---- photos ---- */
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const photo = src => { const t = T(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]), gl.LINEAR), im = new Image(); im.decoding = 'async';
    im.onload = () => (window.createImageBitmap ? createImageBitmap(im).catch(() => im) : Promise.resolve(im)).then(b => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); aniso && gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); onReady && onReady(); });
    im.src = src; return t; };
  const tGal = photo(small ? 'img/m101-s.webp' : 'img/m101.webp'), tCore = photo('img/m101-core.webp');

  /* ---- render targets ---- */
  let Wd = 0, H = 0, dpr = 1, q = 1, main = null, chain = [];
  const target = (w, h) => { const t = T(w, h, hdr ? gl.RGBA16F : gl.RGBA8, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null, gl.LINEAR), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const s = Math.min(Math.min(devicePixelRatio || 1, 2), Math.sqrt((small ? 1.1e6 : 2.6e6) / (w * h))) * q, a = Math.max(2, w * s | 0), b = Math.max(2, h * s | 0);
    if (a === Wd && b === H) return; Wd = cv.width = a; H = cv.height = b; dpr = s;
    for (const x of [main, ...chain]) if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
    main = target(Wd, H); chain = []; let x = Wd, y = H; for (let i = 0; i < 6; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); chain.push(target(x, y)); } };

  /* ---- readiness without freezing the page ---- */
  let state = 0; const ready = wait => { if (state) return state === 1;
    for (const k in progs) if (!wait && par && !gl.getProgramParameter(progs[k].p, par.COMPLETION_STATUS_KHR)) return false;
    for (const k in progs) { const o = progs[k]; if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { console.warn(k, gl.getProgramInfoLog(o.p), ...gl.getAttachedShaders(o.p).map(s => gl.getShaderInfoLog(s))); state = 2; return false; }
      o.u = {}; for (let i = 0, n = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const m = gl.getActiveUniform(o.p, i).name; o.u[m] = gl.getUniformLocation(o.p, m); } }
    size(); state = 1; return true; };
  const use = (name, set) => { const { p, u } = progs[name]; gl.useProgram(p); let unit = 0; for (const k in set) { const v = set[k]; if (!u[k]) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u[k], unit++); } else if (typeof v === 'number') gl.uniform1f(u[k], v); else v.length === 2 ? gl.uniform2fv(u[k], v) : gl.uniform3fv(u[k], v); } };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };

  let slow = 0, runs = 0, lastT = 0, lastD = 0;
  return { size, ready, info: () => ({ Wd, H, q, hdr }), draw(o, now) {
    // measure for a while, then settle: fewer pixels rather than fewer frames
    const gap = now - lastT; lastT = now; if (gap > 4 && gap < 200 && runs < 400) { runs++; slow += gap > 21 ? 1 : -1; if (slow < 0) slow = 0; if (slow > 18 && q > .5) { q *= .84; slow = 0; size(); } }
    const c0 = [Math.sin(o.spin) * Math.cos(o.inc), Math.sin(o.inc), Math.cos(o.spin) * Math.cos(o.inc)], F = c0.map(v => o.back ? v : -v), r0 = unit(cross(F, [0, 1, 0])), u0 = cross(r0, F), ct = Math.cos(o.tilt), sn = Math.sin(o.tilt);
    const view = { res: [Wd, H], off: [o.x * H, o.y * H], R: r0.map((v, i) => ct * v + sn * u0[i]), U: r0.map((v, i) => -sn * v + ct * u0[i]), F, K: o.K * H, W: o.W }, D = Math.pow(10, o.logD), t = now / 1000 % 3600 + 20;
    gl.bindFramebuffer(gl.FRAMEBUFFER, main.f); gl.viewport(0, 0, Wd, H); gl.bindVertexArray(quad); gl.disable(gl.BLEND);
    if (o.bg < 1) {
      use('disc', { ...view, tex: tGal, det: tCore, gas: tGas, cam: c0.map(v => v * o.side * Math.pow(10, o.logD - 10.57) / 1.22), gain: o.gain, core: o.core, near: o.near, haze: o.haze, zoom: o.logD }); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const s = { ...view, off0: [o.x0 * H, o.y0 * H], C1: c0.map(v => v * o.side), W0: o.W0, logD: o.logD, logD0: o.logD0, fade: o.stars, dpr };
      if (o.moving) { use('star', { ...s, mode: 1 }); gl.bindVertexArray(lines); gl.drawArrays(gl.LINES, 0, N * 2); }
      use('star', { ...s, mode: 0 }); gl.bindVertexArray(heads); gl.drawArrays(gl.POINTS, 0, N); gl.bindVertexArray(quad);
    }
    if (D < 2500 && o.hole > 0) {
      if (D !== lastD) { startAt(D); lastD = D; }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (o.bg >= 1) gl.disable(gl.BLEND);
      use('hole', { ...view, path: tPath, row: tRow, gas: tGas, C: c0, D, t, bg: o.bg }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    for (let i = 0, src = main; i < chain.length; i++) { const x = chain[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gl.viewport(0, 0, x.w, x.h); use('down', { s: src.t, px: [1 / src.w, 1 / src.h], first: i ? 0 : 1 }); gl.drawArrays(gl.TRIANGLES, 0, 3); src = x; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = chain.length - 2; i >= 0; i--) { const x = chain[i], s = chain[i + 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gl.viewport(0, 0, x.w, x.h); use('up', { s: s.t, px: [1 / s.w, 1 / s.h], amt: .82 }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, Wd, H);
    use('film', { s: main.t, b: chain[0].t, bloom: o.bloom, expo: o.expo, t, speed: o.speed, flood: o.flood, floodC: o.floodC, res: view.res, mid: [.5 + o.x * H / Wd, .5 + o.y] }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  } };
};
