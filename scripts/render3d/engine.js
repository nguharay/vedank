/* A small path tracer for the game art. Runs in a headless browser's GPU
   (see render-items.mjs); items.js holds the models. Nothing here ships to players:
   only the finished WebP files in public/games/sprites do. */
const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes; uniform int uFrame; uniform sampler2D uPrev, uTxt; uniform float uCells;
uniform vec3 uRo,uTa; uniform float uFov,uAper,uFocus,uOrtho; uniform vec3 uSun,uSunCol; uniform float uSunR,uStep; uniform vec2 uShift;
out vec4 o;
#define PI 3.14159265
uvec4 S;
vec4 rnd(){ S=S*1664525u+1013904223u; S.x+=S.y*S.w; S.y+=S.z*S.x; S.z+=S.x*S.y; S.w+=S.y*S.z; S^=S>>16u; S.x+=S.y*S.w; S.y+=S.z*S.x; S.z+=S.x*S.y; S.w+=S.y*S.z; return vec4(S)/4294967295.; }
mat2 R(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float h1(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 h3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.03+7.1; a*=.5; } return s; }
vec2 vor(vec3 x){ vec3 n=floor(x),f=fract(x); float a=9.,b=9.; for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec3 g=vec3(i,j,k); vec3 r=g+h3(n+g)-f; float d=dot(r,r); if(d<a){b=a;a=d;}else if(d<b)b=d; } return sqrt(vec2(a,b)); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float bx(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cy(vec3 p,float h,float r,float e){ vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e; return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,c=b-a; return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.))-r; }
float el(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0<.001?-min(r.x,min(r.y,r.z)):k0*(k0-1.)/k1; }
float tor(vec3 p,float R,float r){ return length(vec2(length(p.xz)-R,p.y))-r; }
float rc(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 q=p-a,c=b-a; float t=clamp(dot(q,c)/dot(c,c),0.,1.); return (length(q-c*t)-mix(r1,r2,t))*.9; }
float txt(int i,vec2 uv){ if(max(abs(uv.x),abs(uv.y))>.5) return 0.; return texture(uTxt,vec2((float(i)+uv.x+.5)/uCells,.5-uv.y)).r; }
vec3 wood(vec3 p,vec3 a,vec3 b){ float g=fbm(vec3(p.x*1.2,p.y*9.,p.z*9.)); float l=fbm(vec3(p.x*4.,p.y*60.,p.z*60.)); return mix(a,b,smoothstep(.25,.75,g))*(.78+.4*l); }
struct M{ vec3 a; float r; float m; vec3 e; float c; };
vec2 mn(vec2 a,vec2 b){ return b.x<a.x?b:a; }
#define A(D,I) m=mn(m,vec2(D,I))
`;
const TAIL = `
vec3 nrm(vec3 p,float e){ vec3 n=vec3(0); for(int i=0;i<4;i++){ vec3 k=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.); n+=k*map(p+k*e).x; } return normalize(n); }
vec2 march(vec3 ro,vec3 rd,float mx){ float t=.002; for(int i=0;i<260;i++){ vec2 h=map(ro+rd*t); if(h.x<.0006*(1.+t*.4)) return vec2(t,h.y); t+=h.x*uStep; if(t>mx) break; } return vec2(-1.); }
vec3 cosd(vec3 n,vec2 u){ float z=1.-2.*u.x,a=2.*PI*u.y,r=sqrt(max(0.,1.-z*z)); return normalize(n+vec3(r*cos(a),r*sin(a),z)*.999); }
vec3 sph(vec4 u){ float z=1.-2.*u.x,a=2.*PI*u.y,r=sqrt(max(0.,1.-z*z)); return vec3(r*cos(a),r*sin(a),z)*pow(u.z,.333); }
void main(){
 vec2 fc=gl_FragCoord.xy; S=uvec4(uvec2(fc),uint(uFrame),uint(fc.x*7.+fc.y*13.)+uint(uFrame)*9781u); rnd(); 
 vec4 j=rnd(); vec2 uv=(2.*(fc+j.xy-.5)-uRes)/uRes.y+uShift;
 vec3 w=normalize(uTa-uRo),u=normalize(cross(w,vec3(0,1,0))),v=cross(u,w);
 vec3 ro=uRo,rd;
 if(uOrtho>0.){ ro+=(uv.x*u+uv.y*v)*uOrtho; rd=w; }
 else{ rd=normalize(uv.x*u+uv.y*v+uFov*w); vec3 fp=ro+rd*(uFocus/dot(rd,w)); float a=j.z*2.*PI,r=sqrt(j.w)*uAper; ro+=(u*cos(a)+v*sin(a))*r; rd=normalize(fp-ro); }
 vec3 L=vec3(0),T=vec3(1); float al=0.; bool spec=true; vec3 sd=normalize(uSun);
 for(int b=0;b<5;b++){
  vec2 h=march(ro,rd,90.);
  if(h.x<0.){ vec3 e=b==0?bg(rd):env(rd); if(b>0&&spec) e+=uSunCol*.5*pow(max(dot(rd,sd),0.),260.); L+=T*min(e,vec3(12)); break; }
  if(b==0) al=1.;
  vec3 p=ro+rd*h.x; vec3 n=nrm(p,.0012*(1.+h.x*.15)); M k=M(vec3(.8),.5,0.,vec3(0),1.); mat(h.y,p,n,k);
  if(dot(n,rd)>0.) n=normalize(n-1.02*dot(n,rd)*rd);
  L+=T*k.e; vec4 q=rnd(); vec4 q2=rnd();
  float f=.04+.96*pow(1.-max(dot(n,-rd),0.),5.); f*=k.c*(1.-k.r*.6);
  ro=p+n*.003*(1.+h.x*.2);
  if(q.x<max(k.m,f)){ if(k.m>0.) T*=mix(vec3(1),k.a,k.m); vec3 r=reflect(rd,n); rd=normalize(r+sph(q2)*k.r*k.r); if(dot(rd,n)<0.) rd=reflect(rd,n); spec=true; }
  else{ T*=k.a; vec3 s=normalize(sd+sph(q2)*uSunR); float nl=dot(n,s); if(nl>0.&&march(ro,s,40.).x<0.) L+=T*uSunCol*nl; rd=cosd(n,q.yz); spec=false; }
  if(b>1){ float pr=max(T.x,max(T.y,T.z)); if(q.w>pr) break; T/=max(pr,.05); }
 }
 if(any(isnan(L))||any(isinf(L))) L=vec3(0);
 vec4 c=vec4(min(L,vec3(14)),al); o=uFrame==0?c:texelFetch(uPrev,ivec2(fc),0)+c;
}`;
const ENV = `vec3 env(vec3 d){ vec3 c=mix(vec3(.34,.3,.29),vec3(.5,.58,.75),smoothstep(-.3,.8,d.y)); 
 c+=5.*smoothstep(.12,.0,max(abs(d.x+.45)-.22,abs(d.z-.35)-.3))*step(.2,d.y); c+=2.2*smoothstep(.1,0.,max(abs(d.y-.35)-.3,abs(d.z+.1)-.22))*step(.3,d.x); return c; }
`;
const SKY = `vec3 env(vec3 d){ float y=max(d.y,0.); vec3 c=mix(vec3(.62,.8,1.05),vec3(.07,.27,.85),pow(y,.5)); 
 vec2 q=d.xz/(y+.12); float f=smoothstep(.5,.82,fbm(vec3(q*1.1+CLOUD,1.3))); c=mix(c,vec3(1.25,1.22,1.2)*(.75+.5*fbm(vec3(q*2.4,4.))),f*smoothstep(.0,.16,d.y)*.95); return c*1.15; }
`;
const POST = `#version 300 es
precision highp float; uniform sampler2D t; uniform float n,ex,sat; out vec4 o;
void main(){ vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0)/n; float a=c.a; vec3 x=c.rgb*ex; 
 x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); float l=dot(x,vec3(.3,.59,.11)); x=mix(vec3(l),x,sat); x=pow(clamp(x,0.,1.),vec3(1./2.2));
 KEY o=vec4(x*a2,a2); }`;

window.renderScene = async (name, W, H, spp) => {
  const s = window.SCENES[name]; const ALPHA = !!s.alpha;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  gl.getExtension("EXT_color_buffer_float");
  const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(name + ": " + gl.getShaderInfoLog(x)); return x; };
  const prog = (f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0,1); }`)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ": " + gl.getProgramInfoLog(p)); return p; };
  const envSrc = s.env ?? (s.sky != null ? SKY.replace("CLOUD", Number(s.sky).toFixed(2)) : ENV);
  const P = prog(HEAD + envSrc + (s.bg ?? "vec3 bg(vec3 d){ return env(d); }\n") + s.glsl + TAIL);
  const Q = prog(POST.replace("KEY", ALPHA ? "float a2=a;" : "float a2=1.;"));
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, H, 0, gl.RGBA, gl.FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f }; };
  let a = tex(), b = tex();
  /* lettering: one square cell per string */
  const tx = s.text ?? [" "]; const c2 = document.createElement("canvas"); c2.width = 256 * tx.length; c2.height = 256; const g = c2.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, c2.width, 256); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  tx.forEach((q, i) => { let z = 190; do { g.font = `${s.weight ?? 800} ${z}px ${s.font ?? '"Avenir Next","Helvetica Neue",sans-serif'}`; z -= 6; } while (g.measureText(q).width > 226);
    g.fillText(q, 256 * i + 128, 136); });
  const tt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.useProgram(P); const U = (n) => gl.getUniformLocation(P, n);
  const dist = Math.hypot(...s.ro.map((v, i) => v - s.ta[i]));
  gl.uniform2f(U("uRes"), W, H); gl.uniform1i(U("uPrev"), 0); gl.uniform1i(U("uTxt"), 1); gl.uniform1f(U("uCells"), tx.length);
  gl.uniform3f(U("uRo"), ...s.ro); gl.uniform3f(U("uTa"), ...s.ta); gl.uniform1f(U("uFov"), s.fov ?? 2.6); gl.uniform1f(U("uAper"), s.aper ?? 0.05);
  gl.uniform1f(U("uFocus"), s.focus ?? dist); gl.uniform1f(U("uOrtho"), s.ortho ?? 0); gl.uniform3f(U("uSun"), ...(s.sun ?? [-0.55, 0.9, 0.5]));
  gl.uniform3f(U("uSunCol"), ...(s.sunCol ?? [2.6, 2.4, 2.1])); gl.uniform1f(U("uSunR"), s.sunR ?? 0.12); gl.uniform1f(U("uStep"), s.step ?? 0.85); gl.uniform2f(U("uShift"), ...(s.shift ?? [0, 0]));
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tt); gl.enable(gl.SCISSOR_TEST);
  const TL = 256;
  for (let i = 0; i < spp; i++) {
    gl.uniform1i(U("uFrame"), i); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, W, H);
    for (let y = 0; y < H; y += TL) for (let x = 0; x < W; x += TL) { gl.scissor(x, y, TL, TL); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    [a, b] = [b, a];
    if (i % 4 === 3) { gl.finish(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); await new Promise((r) => setTimeout(r)); }
  }
  gl.disable(gl.SCISSOR_TEST); gl.useProgram(Q); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, a.t);
  gl.uniform1f(gl.getUniformLocation(Q, "n"), spp); gl.uniform1f(gl.getUniformLocation(Q, "ex"), s.ex ?? 0.4); gl.uniform1f(gl.getUniformLocation(Q, "sat"), s.sat ?? 1.22);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); const e = gl.getError(); if (e) throw new Error("gl " + e);
  return cv.toDataURL("image/png");
};
