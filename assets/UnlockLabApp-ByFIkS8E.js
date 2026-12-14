import{r as h,a as fe,j as e}from"./vendor-react-BgWCUZd2.js";import{a as xe,S as me,L as ve,u as be}from"./index-RMDoxvRk.js";import{d as Q,G as q}from"./vendor-glass-B2trR5HF.js";import{r as ie}from"./game-data-DZqQn7dC.js";import{q as ge,S as we,W as ye,N as Ne,D as je,E as ke,j as Te,O as J,Q as ee,V as Re,U as Se,P as oe,R as ze,i as Ee,X as Ce,L as Pe,C as Me}from"./vendor-icons-CeEQlYMI.js";import"./vendor-motion-CxMcNVk0.js";function Ue(s,a){if(a)try{xe.playSfx(s)}catch{}}function Le(s,a){return a==="zh"?s==="idle"?"待触发":s==="playing"?"全屏沉浸中":"已越线确认":s==="idle"?"Ready":s==="playing"?"Fullscreen Active":"Confirmed"}function De(s,a,i){const l=h.useRef(a);l.current=a;const o=h.useRef(i);o.current=i;const n=h.useRef(null);h.useEffect(()=>{var c;s&&n.current!==s.seq&&(n.current=s.seq,o.current(s.phase),(c=l.current)==null||c.call(l,s.phase))},[s])}const Ae={ripple:0,vortex:1,steam:2,vertigo:3,mirage:4},_e=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,Oe=`#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uScene;
uniform vec2 uResolution;
uniform vec2 uOrigin;
uniform float uProgress;
uniform float uTime;
uniform int uMode;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 safeUv(vec2 uv) {
  return clamp(uv, vec2(0.002), vec2(0.998));
}

// 12-tap Vogel spiral frosted-glass + directional RGB chromatic dispersion sampler
vec3 sampleFrosted(vec2 uv, float blurPx, float chromaPx, vec2 chromaDir) {
  vec2 texel = 1.0 / max(uResolution, vec2(1.0));
  vec2 cDir = length(chromaDir) > 1e-4 ? normalize(chromaDir) : vec2(1.0, 0.0);
  vec2 cShift = cDir * chromaPx * texel;

  if (blurPx < 0.35 && chromaPx < 0.25) {
    return texture(uScene, safeUv(uv)).rgb;
  }

  vec3 acc = vec3(0.0);
  float totalW = 0.0;
  const float GOLDEN_ANGLE = 2.39996323;

  for (int i = 0; i < 12; i++) {
    float fi = float(i);
    float rad = sqrt((fi + 0.5) / 12.0) * blurPx;
    float ang = fi * GOLDEN_ANGLE;
    vec2 offset = vec2(cos(ang), sin(ang)) * rad * texel;
    vec2 sampleUv = uv + offset;

    float w = 1.0 - (fi / 15.0) * 0.28;
    if (chromaPx > 0.25) {
      float r = texture(uScene, safeUv(sampleUv + cShift)).r;
      float g = texture(uScene, safeUv(sampleUv)).g;
      float b = texture(uScene, safeUv(sampleUv - cShift)).b;
      acc += vec3(r, g, b) * w;
    } else {
      acc += texture(uScene, safeUv(sampleUv)).rgb * w;
    }
    totalW += w;
  }

  return acc / max(totalW, 0.0001);
}

// Evaluate radial water ripple height and radial derivative for one staggered wave packet
vec2 evalRipplePacket(float r, float angle, float front, float width, float freq, float wobblePhase) {
  float x = (r - front) / width;
  if (abs(x) > 3.2) return vec2(0.0);
  float env = exp(-x * x);
  float phase = (r - front) * freq + 0.35 * sin(angle * 3.0 + wobblePhase);
  float height = env * sin(phase);
  float dh = env * (cos(phase) * freq - sin(phase) * (2.0 * x / width));
  return vec2(height, dh);
}

// Multi-layered procedural condensation droplets with dome normal + clearing trail mask
vec4 evalDropletLayer(vec2 uv, float scale, float slideSpeed, float seed) {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  vec2 st = uv * aspect * scale;
  st.y += uTime * slideSpeed; // positive offset in GL UV space makes droplets slide downward

  vec2 gv = fract(st) - 0.5;
  vec2 id = floor(st);
  float h = hash21(id + seed);
  if (h < 0.26) return vec4(0.0);

  vec2 jitter = vec2((h - 0.5) * 0.42, (fract(h * 17.3) - 0.5) * 0.42);
  float dropPhase = fract(h * 31.7 + uTime * 0.28);
  vec2 p = gv - jitter;
  p.y += sin(dropPhase * 6.28318) * 0.03;

  float radius = mix(0.15, 0.28, fract(h * 9.1));
  float dist = length(p * vec2(1.0, 0.85));
  float dropMask = smoothstep(radius, radius * 0.42, dist);
  vec2 dropNormal = (p / max(radius, 0.001)) * dropMask;

  // Vertical cleared trail directly above the sliding bead
  float trailX = abs(p.x);
  float aboveDrop = smoothstep(-0.04, 0.14, p.y) * smoothstep(0.62, 0.05, p.y);
  float trailMask = smoothstep(radius * 0.62, radius * 0.12, trailX) * aboveDrop * 0.88;

  return vec4(dropNormal, dropMask, trailMask);
}

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  vec2 d = (vUv - uOrigin) * aspect;
  float r = length(d);
  vec2 radialDir = r > 1e-4 ? d / r : vec2(0.0, 1.0);
  float angle = atan(d.y, d.x);

  float envIn = smoothstep(0.0, 0.08, uProgress);
  float envOut = 1.0 - smoothstep(0.84, 1.0, uProgress);
  float env = envIn * envOut;

  if (env <= 0.001) {
    fragColor = vec4(texture(uScene, safeUv(vUv)).rgb, 1.0);
    return;
  }

  float nearCenter = smoothstep(0.0, 0.14, r);
  vec3 col = vec3(0.0);

  if (uMode == 0) {
    // MODE 0: Liquid Ripple — realistic curved water heightfield + frosted-glass wake + thin glass glints
    float f1 = uProgress * 1.58;
    float f2 = max(0.0, (uProgress - 0.14) * 1.52);
    float f3 = max(0.0, (uProgress - 0.30) * 1.46);
    float f4 = max(0.0, (uProgress - 0.48) * 1.38);

    vec2 p1 = evalRipplePacket(r, angle, f1, 0.15, 28.0, uTime * 2.1);
    vec2 p2 = evalRipplePacket(r, angle, f2, 0.17, 24.0, -uTime * 1.8 + 1.1);
    vec2 p3 = evalRipplePacket(r, angle, f3, 0.19, 20.0, uTime * 1.5 + 2.4);
    vec2 p4 = evalRipplePacket(r, angle, f4, 0.22, 18.0, -uTime * 1.3 + 3.6);

    float dh = (p1.y * 0.95 + p2.y * 0.85 + p3.y * 0.72 + p4.y * 0.58) * nearCenter;
    float waveAmp = (abs(p1.x) + abs(p2.x) * 0.9 + abs(p3.x) * 0.8 + abs(p4.x) * 0.7) * smoothstep(0.0, 0.06, r);

    // Translucent frosted-glass ripple wake behind the leading wave front
    float passedMask = smoothstep(f1 + 0.05, f1 - 0.16, r) * (1.0 - smoothstep(0.0, 0.55, max(0.0, f1 - r - 0.25)) * 0.42);
    vec2 tang = vec2(-radialDir.y, radialDir.x);
    vec2 refractUv = vUv
      - (radialDir / aspect) * dh * 0.00095 * env
      + (tang / aspect) * sin(angle * 4.0 + r * 18.0 - uTime * 3.8) * waveAmp * 0.006 * env;

    float slope = clamp(abs(dh) * 0.036, 0.0, 1.35);
    float blurPx = (slope * 8.5 + passedMask * 4.2 + waveAmp * 2.5) * env;
    float chromaPx = (slope * 7.5 + waveAmp * 2.5) * env;

    col = sampleFrosted(refractUv, blurPx, chromaPx, radialDir);

    // Thin, delicate liquid-glass specular highlights on lit wave crests + frosted pearl veil
    vec2 slopeNormal = radialDir * sign(dh);
    float lightHit = max(0.0, dot(normalize(vec2(-0.55, 0.83)), slopeNormal));
    float spec = pow(lightHit, 3.0) * smoothstep(0.28, 1.15, slope) * env;
    vec3 sheenTint = mix(vec3(1.0, 0.82, 0.90), vec3(0.95, 0.86, 1.0), 0.4 + 0.3 * sin(r * 9.0 - uTime * 3.0));
    col += sheenTint * spec * 0.26;
    col += vec3(0.11, 0.025, 0.065) * passedMask * 0.35 * env;
  } else if (uMode == 1) {
    // MODE 1: Hypnotic Lens Vortex — smooth swirling optical twist + frosted spiral bands + double-vision echo
    float swirlRadius = exp(-r * 1.15) * smoothstep(0.0, 0.09, r);
    float spiralWave = sin(angle * 4.0 - r * 13.0 + uTime * 4.8);
    float twist = env * (0.44 * swirlRadius + 0.12 * swirlRadius * spiralWave);

    float c = cos(twist);
    float s = sin(twist);
    vec2 twistedD = vec2(d.x * c - d.y * s, d.x * s + d.y * c);

    float f1 = uProgress * 1.48;
    vec2 p1 = evalRipplePacket(r, angle, f1, 0.20, 22.0, uTime * 2.3);
    vec2 p2 = evalRipplePacket(r, angle, max(0.0, (uProgress - 0.22) * 1.4), 0.22, 19.0, -uTime * 1.9);
    float dh = (p1.y + p2.y * 0.85) * nearCenter;

    float pull = 1.0 - 0.055 * env * sin(uProgress * 3.14159265) * exp(-r * 0.85);
    vec2 refractUv = uOrigin + (twistedD * pull) / aspect - (radialDir / aspect) * dh * 0.0008 * env;

    float bandFrost = 0.5 + 0.5 * spiralWave;
    float blurPx = (bandFrost * 6.5 + clamp(abs(dh) * 0.028, 0.0, 1.0) * 5.0 + r * 1.8) * env;
    float chromaPx = (4.5 + swirlRadius * 6.5 + clamp(abs(dh) * 0.025, 0.0, 1.0) * 4.0) * env;

    vec3 primary = sampleFrosted(refractUv, blurPx, chromaPx, vec2(-radialDir.y, radialDir.x) + radialDir * 0.5);

    // Intoxicated counter-twisted double-vision echo
    float c2 = cos(-twist * 0.52);
    float s2 = sin(-twist * 0.52);
    vec2 echoD = vec2(d.x * c2 - d.y * s2, d.x * s2 + d.y * c2) * (1.0 + 0.018 * env);
    vec2 echoUv = uOrigin + echoD / aspect;
    vec3 echoCol = sampleFrosted(echoUv, blurPx * 0.65 + 1.5, 2.5 * env, radialDir);

    col = mix(primary, echoCol * vec3(1.14, 0.88, 1.04), 0.26 * env);
    col += vec3(0.14, 0.03, 0.11) * bandFrost * swirlRadius * 0.30 * env;
  } else if (uMode == 2) {
    // MODE 2: Steamy Frosted Glass — bright milky darkroom condensation + clear refractive water droplets
    float front = uProgress * 1.75;
    float fogMask = smoothstep(front + 0.24, front - 0.18, r) * env;

    vec4 d1 = evalDropletLayer(vUv, 7.2, 0.16, 1.7);
    vec4 d2 = evalDropletLayer(vUv + vec2(0.37, 0.19), 12.5, 0.24, 5.3);

    vec2 dropNormal = d1.xy * 0.72 + d2.xy * 0.52;
    float dropMask = clamp(d1.z + d2.z, 0.0, 1.0);
    float trailMask = clamp(d1.w + d2.w * 0.72, 0.0, 1.0);

    vec2 mistDrift = vec2(
      sin(vUv.y * 15.0 + uTime * 2.0),
      cos(vUv.x * 13.0 - uTime * 1.6)
    ) * 0.0032 * fogMask;

    vec2 refractUv = vUv + mistDrift - (dropNormal / aspect) * 0.042 * fogMask;

    // Thick frosted blur over fogged glass; sharp & crystal-clear inside sliding beads and cleared tracks
    float clearFactor = clamp(dropMask * 0.96 + trailMask * 0.76, 0.0, 0.96);
    float blurPx = mix(13.5, 0.4, clearFactor) * fogMask;
    float chromaPx = (dropMask * 1.8 + (1.0 - clearFactor) * 2.0) * fogMask;

    col = sampleFrosted(refractUv, blurPx, chromaPx, normalize(dropNormal + vec2(0.01)));

    // Luminous milky rose steam veil on frosted zones so portrait silhouette glows through clearly
    vec3 steamTint = col * vec3(1.10, 0.98, 1.04) + vec3(0.12, 0.055, 0.085);
    col = mix(col, steamTint, 0.54 * fogMask * (1.0 - clearFactor * 0.88));

    // Delicate wet rim highlight & top-left pinpoint gleam on condensed droplets
    float rimGlow = smoothstep(0.15, 0.65, length(dropNormal)) * dropMask * fogMask;
    float dropSpec = max(0.0, dot(normalize(vec2(-0.55, 0.83)), dropNormal)) * dropMask * fogMask;
    col += vec3(0.95, 0.82, 0.90) * rimGlow * 0.09;
    col += vec3(1.0, 0.94, 0.98) * pow(dropSpec, 2.4) * 0.48;
  } else if (uMode == 3) {
    // MODE 3: Intoxicated Double-Vision — heartbeat lens shockwaves + breathing zoom + drifting ghost split
    float b1 = max(0.0, (uProgress - 0.04) * 1.48);
    float b2 = max(0.0, (uProgress - 0.36) * 1.45);
    vec2 ring1 = evalRipplePacket(r, angle, b1, 0.24, 15.0, uTime * 1.8);
    vec2 ring2 = evalRipplePacket(r, angle, b2, 0.26, 14.0, -uTime * 1.6 + 1.5);
    float ringSlope = (ring1.y * 1.0 + ring2.y * 0.95) * nearCenter;

    float breath = sin(uProgress * 3.14159265);
    float beatZoom = 1.0 - 0.068 * env * breath - 0.022 * clamp(abs(ring1.x) + abs(ring2.x), 0.0, 1.0) * smoothstep(0.0, 0.1, r);
    vec2 sway = vec2(
      sin(vUv.y * 8.0 + uTime * 3.1) * 0.0065,
      cos(vUv.x * 7.0 - uTime * 2.5) * 0.006
    ) * env;

    vec2 baseUv = uOrigin + ((vUv - uOrigin) * beatZoom) + sway - (radialDir / aspect) * ringSlope * 0.0014 * env;

    float edgeBlur = smoothstep(0.22, 1.05, r) * 9.5 * env;
    float shockBlur = clamp(abs(ringSlope) * 0.032, 0.0, 1.0) * 5.0 * env;
    float blurPx = 0.8 * env + edgeBlur + shockBlur;
    float chromaPx = (3.5 + smoothstep(0.15, 1.0, r) * 8.5 + clamp(abs(ringSlope) * 0.03, 0.0, 1.0) * 5.5) * env;

    vec3 centerSharp = sampleFrosted(baseUv, blurPx, chromaPx, radialDir);

    // Opposite drifting double-vision echoes (rose + violet drunken separation)
    vec2 splitOffset = vec2(cos(uTime * 2.3), sin(uTime * 1.9)) * (0.012 + 0.010 * breath) * env;
    vec3 ghostA = sampleFrosted(baseUv + splitOffset, blurPx * 0.7 + 1.2, 2.0 * env, radialDir);
    vec3 ghostB = sampleFrosted(baseUv - splitOffset, blurPx * 0.7 + 1.2, 2.0 * env, radialDir);

    vec3 mixed = mix(centerSharp, ghostA * vec3(1.15, 0.86, 0.96), 0.24 * env);
    col = mix(mixed, ghostB * vec3(0.92, 0.84, 1.18), 0.22 * env);
  } else {
    // MODE 4: Heat Mirage Silk — rushing fever shockwave + rising anisotropic silk refraction bands
    float front = uProgress * 1.68;
    vec2 shock = evalRipplePacket(r, angle, front, 0.20, 22.0, uTime * 2.0);
    float behindFront = smoothstep(front + 0.12, front - 0.22, r) * env;

    // Anisotropic diagonal + rising thermal silk wave field
    float s1 = sin(vUv.y * 22.0 + vUv.x * 11.0 - uTime * 5.6);
    float s2 = cos(vUv.x * 18.0 - vUv.y * 14.0 + uTime * 4.4);
    float s3 = sin((vUv.x + vUv.y) * 28.0 - uTime * 6.8);

    vec2 mirageShift = vec2(
      s1 * 0.55 + s3 * 0.45,
      s2 * 0.65 - s3 * 0.35
    ) * 0.019 * behindFront;

    vec2 refractUv = vUv + mirageShift - (radialDir / aspect) * shock.y * 0.0014 * nearCenter * env;

    float waveShear = abs(s1 * 0.5 + s2 * 0.5);
    float frostBand = smoothstep(0.32, 0.96, waveShear) * behindFront;
    float shockAmp = clamp(abs(shock.y) * 0.032 * nearCenter, 0.0, 1.2);

    float blurPx = (frostBand * 10.5 + shockAmp * 7.5) * env;
    float chromaPx = (frostBand * 9.5 + shockAmp * 10.0) * env;

    col = sampleFrosted(refractUv, blurPx, chromaPx, normalize(mirageShift + vec2(0.01)));

    // Warm champagne-rose caustic sheen along wave ridges
    float caustic = pow(clamp(1.0 - abs(s1 + s2) * 0.5, 0.0, 1.0), 3.0) * behindFront;
    col += vec3(1.0, 0.66, 0.52) * caustic * 0.20;
    col += vec3(0.95, 0.38, 0.62) * clamp(abs(shock.x) * 0.24, 0.0, 0.24) * env;
  }

  // Gentle sensual edge flush vignette without obscuring the warped background
  float edgeVignette = smoothstep(0.55, 1.42, r) * 0.14 * env;
  col = mix(col, vec3(0.28, 0.04, 0.14), edgeVignette);

  fragColor = vec4(clamp(col, 0.0, 1.0), env);
}
`;function te(s,a,i){const l=s.createShader(a);return l?(s.shaderSource(l,i),s.compileShader(l),s.getShaderParameter(l,s.COMPILE_STATUS)?l:(console.warn("[refraction] shader compile failed:",s.getShaderInfoLog(l)),s.deleteShader(l),null)):null}function se(s){const a=Math.max(1,window.innerWidth),i=Math.max(1,window.innerHeight),l=Math.min(window.devicePixelRatio||1,1.5),o=document.createElement("canvas");o.width=Math.max(1,Math.round(a*l)),o.height=Math.max(1,Math.round(i*l));const n=o.getContext("2d");if(!n)return o;n.save(),n.scale(l,l),n.fillStyle="#0b0714",n.fillRect(0,0,a,i);const c={left:0,top:0,right:a,bottom:i},k={left:0,top:0};try{const b=document.querySelector('[data-liquid-backdrop="true"]');b&&Q(n,b,{origin:k,region:c}),Q(n,document.body,{origin:k,region:c,skip:g=>s!==null&&(g===s||s.contains(g))||g.hasAttribute("data-liquid-backdrop")||g.hasAttribute("data-refraction-overlay")})}catch(b){console.warn("[refraction] viewport snapshot partial fallback:",b)}return n.restore(),o}const Fe=({active:s,mode:a,originX:i,originY:l,durationMs:o=1900,whisperTitle:n,whisperSub:c,onComplete:k})=>{const b=h.useRef(null),g=h.useRef(null),v=h.useRef(null),C=h.useRef(k);C.current=k;const[T,z]=h.useState(0);return h.useLayoutEffect(()=>{var r;if(!s){v.current=null;return}const d=b.current;if(d){v.current=se(d);try{(r=d.showPopover)==null||r.call(d)}catch{}return()=>{var u;v.current=null;try{(u=d.hidePopover)==null||u.call(d)}catch{}}}},[s]),h.useEffect(()=>{if(!s){z(0);return}const d=g.current;if(!d)return;const r=typeof window<"u"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches,u=r?340:o,x=Math.max(1,window.innerWidth),j=Math.max(1,window.innerHeight),L=Math.min(window.devicePixelRatio||1,2);d.width=Math.max(1,Math.round(x*L)),d.height=Math.max(1,Math.round(j*L));const G=v.current??se(b.current);let P=0;const A=performance.now();let M=-1;const t=d.getContext("webgl2",{alpha:!0,premultipliedAlpha:!1,antialias:!1,depth:!1,stencil:!1});if(t){const y=te(t,t.VERTEX_SHADER,_e),N=te(t,t.FRAGMENT_SHADER,Oe),p=y&&N?t.createProgram():null;if(p&&y&&N&&(t.attachShader(p,y),t.attachShader(p,N),t.linkProgram(p),t.getProgramParameter(p,t.LINK_STATUS))){const E=t.createVertexArray(),w=t.createBuffer();t.bindVertexArray(E),t.bindBuffer(t.ARRAY_BUFFER,w),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW);const R=t.getAttribLocation(p,"aPos");t.enableVertexAttribArray(R),t.vertexAttribPointer(R,2,t.FLOAT,!1,0,0);const D=t.createTexture();t.bindTexture(t.TEXTURE_2D,D),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!0),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,G);const H=t.getUniformLocation(p,"uScene"),m=t.getUniformLocation(p,"uResolution"),U=t.getUniformLocation(p,"uOrigin"),V=t.getUniformLocation(p,"uProgress"),W=t.getUniformLocation(p,"uTime"),ne=t.getUniformLocation(p,"uMode"),le=Math.max(0,Math.min(1,i/x)),ce=Math.max(0,Math.min(1,1-l/j)),de=Ae[a]??0,K=he=>{const pe=Math.max(1,window.innerWidth),ue=Math.max(1,window.innerHeight),Y=Math.min(window.devicePixelRatio||1,2),Z=Math.round(pe*Y),$=Math.round(ue*Y);(d.width!==Z||d.height!==$)&&(d.width=Z,d.height=$);const O=Math.max(0,he-A),S=r?.5*(1-Math.max(0,(O-240)/100)):Math.min(1,O/u);t.viewport(0,0,d.width,d.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.useProgram(p),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,D),t.uniform1i(H,0),t.uniform2f(m,d.width,d.height),t.uniform2f(U,le,ce),t.uniform1f(V,S),t.uniform1f(W,O*.001),t.uniform1i(ne,r?2:de),t.bindVertexArray(E),t.drawArrays(t.TRIANGLE_STRIP,0,4);let F=0;r?F=O<260?1:0:S>=.24&&S<=.44?F=(S-.24)/.2:S>.44&&S<=.78?F=1:S>.78&&S<=.94&&(F=1-(S-.78)/.16);const X=Math.round(F*20)/20;X!==M&&(M=X,z(X)),O<u?P=requestAnimationFrame(K):C.current()};return K(A),()=>{cancelAnimationFrame(P),t.deleteTexture(D),t.deleteBuffer(w),t.deleteVertexArray(E),t.deleteProgram(p),t.deleteShader(y),t.deleteShader(N)}}y&&t.deleteShader(y),N&&t.deleteShader(N),p&&t.deleteProgram(p)}const f=d.getContext("2d"),_=y=>{const N=Math.max(0,y-A),p=Math.min(1,N/u),E=Math.sin(p*Math.PI);f&&(f.save(),f.setTransform(L,0,0,L,0,0),f.clearRect(0,0,x,j),f.globalAlpha=E,f.filter=`blur(${(E*12).toFixed(1)}px)`,f.drawImage(G,0,0,x,j),f.filter="none",f.strokeStyle="rgba(251, 113, 133, 0.42)",f.lineWidth=3,f.beginPath(),f.arc(i,l,p*Math.hypot(x,j),0,Math.PI*2),f.stroke(),f.restore());const w=p>.25&&p<.85?1:0;w!==M&&(M=w,z(w)),p<1?P=requestAnimationFrame(_):C.current()};return P=requestAnimationFrame(_),()=>cancelAnimationFrame(P)},[s,o,a,i,l]),!s||typeof document>"u"?null:fe.createPortal(e.jsxs("div",{ref:b,popover:"manual","data-refraction-overlay":"true","aria-hidden":"true",style:{position:"fixed",inset:0,margin:0,padding:0,border:0,width:"100vw",height:"100vh",maxWidth:"none",maxHeight:"none",background:"transparent",overflow:"hidden",pointerEvents:"none"},className:"pointer-events-none fixed inset-0 z-[9999]",children:[e.jsx("canvas",{ref:g,className:"block h-full w-full"}),n&&T>.02&&e.jsxs("div",{style:{opacity:T},className:"pointer-events-none fixed inset-0 flex flex-col items-center justify-center px-6 text-center",children:[e.jsx("p",{style:{textShadow:"0 0 30px rgba(244, 63, 94, 0.92), 0 4px 24px rgba(5, 2, 10, 0.96)"},className:"font-display text-2xl font-semibold tracking-[0.24em] text-rose-50 sm:text-3xl",children:n}),c&&e.jsx("p",{style:{textShadow:"0 2px 16px rgba(0, 0, 0, 0.96)"},className:"mt-2 text-xs font-medium tracking-[0.28em] text-rose-200/90 uppercase sm:text-sm",children:c})]})]}),document.body)},I=({id:s,refractionMode:a,locale:i="zh",previewCommand:l,onTriggerStart:o,onUnlock:n,onPhaseChange:c,playSound:k=!0,className:b="",icon:g,zhLabel:v,enLabel:C,zhSub:T,enSub:z,zhUnlockedLabel:d,enUnlockedLabel:r,whisperTitleZh:u,whisperTitleEn:x,whisperSubZh:j,whisperSubEn:L,durationMs:G=1900,sfx:P="slideConfirm",accentGradientClass:A="from-rose-600/85 via-fuchsia-700/75 to-rose-700/85"})=>{const M=h.useRef(null),[t,f]=h.useState("idle"),[_,y]=h.useState({x:640,y:420}),N=h.useCallback(()=>{var U;const m=(U=M.current)==null?void 0:U.getBoundingClientRect();return m?{x:m.left+m.width*.5,y:m.top+m.height*.5}:{x:typeof window<"u"?window.innerWidth*.5:640,y:typeof window<"u"?window.innerHeight*.55:420}},[]);De(l,c,m=>{m==="playing"&&y(N()),f(m)});const p=m=>{if(t==="playing")return;const U=N(),V=m.clientX>0?m.clientX:U.x,W=m.clientY>0?m.clientY:U.y;y({x:V,y:W}),f("playing"),c==null||c("playing"),o==null||o(),Ue(P,k)},E=h.useCallback(()=>{f("unlocked"),c==null||c("unlocked"),n==null||n()},[c,n]),w=t==="playing",R=t==="unlocked",D=R?i==="zh"?d:r:i==="zh"?v:C,H=w?i==="zh"?"正在沉入感官暗流…":"Surrendering to impulse…":i==="zh"?T:z;return e.jsxs(e.Fragment,{children:[e.jsxs("button",{ref:M,type:"button","data-prototype-trigger":s,"data-phase":t,disabled:w,"aria-label":D,onClick:p,className:`group surface-glass-float relative flex min-h-[58px] w-full cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-2xl border px-4 py-3 text-left transition-all duration-300 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/80 active:scale-[0.985] ${w?"border-rose-200/80 bg-rose-600/45 shadow-[0_0_32px_rgba(244,63,94,0.65)]":R?"border-rose-300/60 bg-rose-900/55 shadow-[0_8px_28px_rgba(244,63,94,0.38)] hover:border-rose-200/80 hover:bg-rose-800/60":"border-rose-300/45 bg-rose-950/60 shadow-[0_10px_28px_rgba(136,19,55,0.42)] hover:border-rose-200/75 hover:shadow-[0_12px_34px_rgba(244,63,94,0.52)]"} ${b}`,children:[e.jsx("span",{"aria-hidden":"true",className:`pointer-events-none absolute inset-0 bg-gradient-to-r ${A} opacity-25 transition-opacity duration-300 group-hover:opacity-45`}),e.jsx("span",{"aria-hidden":"true",className:"pointer-events-none absolute -left-1/3 top-0 h-full w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100"}),e.jsxs("span",{className:"relative z-10 flex min-w-0 items-center gap-3",children:[e.jsx("span",{className:`inline-flex size-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105 ${R?"border-rose-200/70 bg-rose-500/35 text-rose-50":"border-rose-300/40 bg-rose-500/20 text-rose-200"}`,children:R?e.jsx(ge,{className:"size-5"}):g}),e.jsxs("span",{className:"min-w-0",children:[e.jsx("span",{className:"block truncate text-sm font-bold tracking-wide text-rose-50 sm:text-[15px]",children:D}),e.jsx("span",{className:"mt-0.5 block truncate text-[11px] font-medium text-rose-200/80",children:H})]})]}),e.jsxs("span",{className:`relative z-10 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wider uppercase transition ${R?"border-rose-200/60 bg-rose-500/40 text-white":"border-rose-300/40 bg-white/10 text-rose-100 group-hover:border-rose-200/70 group-hover:bg-rose-500/30"}`,children:[e.jsx(we,{className:"size-3"}),w?i==="zh"?"沉沦中":"ACTIVE":R?i==="zh"?"重放":"REPLAY":i==="zh"?"点击越界":"CROSS"]})]}),e.jsx(Fe,{active:w,mode:a,originX:_.x,originY:_.y,durationMs:G,whisperTitle:i==="zh"?u:x,whisperSub:i==="zh"?j:L,onComplete:E})]})},Ie=s=>e.jsx(I,{...s,id:"liquid-ripple",refractionMode:"ripple",durationMs:1900,sfx:"slideConfirm",icon:e.jsx(ye,{className:"size-5"}),zhLabel:"轻触确认 · 越过防线",enLabel:"Tap to Cross · Liquid Surrender",zhSub:"点击瞬间荡开真实水面涟漪，将整片视界折射为湿润毛玻璃",enSub:"Single tap ripples and refracts the live background through frosted liquid glass",zhUnlockedLabel:"已越界 · 点击重放水波折射",enUnlockedLabel:"Confirmed · Replay Liquid Ripple",whisperTitleZh:"理智失守 · 彻底沦陷",whisperTitleEn:"RESISTANCE DISSOLVED",whisperSubZh:"SURFACE BREAKING",whisperSubEn:"SURFACE BREAKING",accentGradientClass:"from-rose-600/85 via-fuchsia-700/75 to-violet-700/85"}),Ge=s=>e.jsx(I,{...s,id:"hypnotic-lens",refractionMode:"vortex",durationMs:1950,sfx:"slideConfirm",icon:e.jsx(Ne,{className:"size-5"}),zhLabel:"轻触确认 · 坠入漩涡",enLabel:"Tap to Cross · Hypnotic Vortex",zhSub:"背景画面围绕指尖发生螺旋扭曲与重影，伴随迷离毛玻璃旋涡",enSub:"Swirls and twists the real backdrop around your touch with prismatic double-vision",zhUnlockedLabel:"已沦陷 · 点击重放漩涡扭曲",enUnlockedLabel:"Confirmed · Replay Vortex",whisperTitleZh:"心智迷失 · 无法自拔",whisperTitleEn:"HYPNOTIC SURRENDER",whisperSubZh:"NO TURNING BACK",whisperSubEn:"NO TURNING BACK",accentGradientClass:"from-fuchsia-700/85 via-rose-600/80 to-purple-800/85"}),Be=s=>e.jsx(I,{...s,id:"steamy-glass",refractionMode:"steam",durationMs:2050,sfx:"bodySignal",icon:e.jsx(je,{className:"size-5"}),zhLabel:"轻触确认 · 热息起雾",enLabel:"Tap to Cross · Steamy Glass",zhSub:"整块屏幕仿佛蒙上滚烫呼吸雾气，凸面水珠滑落折射清晰背景",enSub:"Steams the live screen into warm frosted glass pierced by sliding refractive droplets",zhUnlockedLabel:"已失守 · 点击重放雾气水珠",enUnlockedLabel:"Confirmed · Replay Steam Glass",whisperTitleZh:"呼吸升温 · 雾气漫涌",whisperTitleEn:"BREATH ON THE GLASS",whisperSubZh:"INTO THE NIGHT",whisperSubEn:"INTO THE NIGHT",accentGradientClass:"from-rose-500/85 via-pink-600/75 to-fuchsia-800/85"}),He=s=>e.jsx(I,{...s,id:"intoxicated-double",refractionMode:"vertigo",durationMs:1900,sfx:"bioEscalation",icon:e.jsx(ke,{className:"size-5"}),zhLabel:"轻触确认 · 迷醉失焦",enLabel:"Tap to Cross · Vertigo Rush",zhSub:"两记厚重液镜心跳冲击波震荡背景，引发呼吸变焦与红紫重影",enSub:"Launches dual heartbeat lens shocks, dizzying breathing zoom & rose-violet ghosts",zhUnlockedLabel:"已上头 · 点击重放醉意失焦",enUnlockedLabel:"Confirmed · Replay Vertigo",whisperTitleZh:"瞳孔失焦 · 彻底上头",whisperTitleEn:"INTOXICATED RUSH",whisperSubZh:"LOSING FOCUS",whisperSubEn:"LOSING FOCUS",accentGradientClass:"from-rose-700/85 via-rose-600/80 to-violet-800/85"}),Ve=s=>e.jsx(I,{...s,id:"heat-mirage",refractionMode:"mirage",durationMs:1900,sfx:"slideConfirm",icon:e.jsx(Te,{className:"size-5"}),zhLabel:"轻触确认 · 豁出底线",enLabel:"Tap to Cross · Heat Mirage",zhSub:"体温热浪自指尖掀起丝绸般液态热折射波纹与香槟金焦散高光",enSub:"Rising thermal silk bands ripple & bend the backdrop with rose-gold caustic sheen",zhUnlockedLabel:"已越线 · 点击重放体温热浪",enUnlockedLabel:"Confirmed · Replay Heat Mirage",whisperTitleZh:"体温失控 · 越过底线",whisperTitleEn:"FEVER MIRAGE",whisperSubZh:"POINT OF NO RETURN",whisperSubEn:"POINT OF NO RETURN",accentGradientClass:"from-orange-500/80 via-rose-600/85 to-fuchsia-700/85"}),B=[{id:"liquid-ripple",focusKey:"ripple",code:"CONCEPT 01",zhTitle:"液镜水涟 · 真实水波毛玻璃",enTitle:"Liquid Ripple · Frosted Water Refraction",zhMechanic:"单次点击自指尖向全屏扩散 4 重真实水面高度场涟漪，背景人像与卡片随波峰实时弯曲、磨砂雾化并呈现湿润高光。",enMechanic:"Single tap sends 4 heightfield water ripples across the live DOM backdrop with frosted wake blur & wet Fresnel glints.",Component:Ie},{id:"hypnotic-lens",focusKey:"vortex",code:"CONCEPT 02",zhTitle:"催眠漩涡镜 · 旋转扭曲眩晕",enTitle:"Hypnotic Vortex · Optical Twist & Ghosting",zhMechanic:"单次点击令全屏真实背景围绕触发点螺旋扭曲拉伸，交替浮现迷离磨砂旋臂、红紫色散与反向醉意重影。",enMechanic:"Twists and pulls the live backdrop into concentric spiral ripples with frosted bands and counter-rotated double vision.",Component:Ge},{id:"steamy-glass",focusKey:"steam",code:"CONCEPT 03",zhTitle:"湿润磨砂玻璃 · 起雾与水珠折射",enTitle:"Steamy Glass · Breath Fog & Water Droplets",zhMechanic:"热息自中心迅速漫延将整块屏幕蒸成暖红磨砂玻璃，随后凝结多尺度凸面水珠滑落，透过水珠清晰折射放大背后画面。",enMechanic:"Floods the viewport with warm frosted darkroom steam while sliding droplets act as crisp convex magnifying lenses.",Component:Be},{id:"intoxicated-double",focusKey:"vertigo",code:"CONCEPT 04",zhTitle:"醉意重影 · 脉动液镜失焦",enTitle:"Vertigo Rush · Heartbeat Lens & Double Vision",zhMechanic:"两记强烈心搏推出厚重液镜冲击波挤压背景轮廓，伴随呼吸式微变焦、边缘磨砂失焦与红紫错位重影。",enMechanic:"Launches dual heartbeat magnifying-ring shocks, intoxicated breathing zoom, peripheral blur & rose-violet ghosts.",Component:He},{id:"heat-mirage",focusKey:"mirage",code:"CONCEPT 05",zhTitle:"体温热浪 · 丝绸液态折射",enTitle:"Heat Mirage · Thermal Silk Refraction",zhMechanic:"快速扩散的冲击波前沿掀起身躯般起伏的各向异性热浪与丝绸焦散条纹，将背后人像揉碎折射并泛起玫瑰金余晖。",enMechanic:"Sweeping heat shockwave leaves undulating thermal silk refraction waves, frosted shear bands & champagne-rose caustics.",Component:Ve}];function re(s){return typeof window>"u"?null:new URLSearchParams(window.location.search).get(s)}const We={idle:"border-white/15 bg-white/[0.06] text-slate-300",playing:"border-rose-300/60 bg-rose-500/30 text-rose-100",unlocked:"border-emerald-400/50 bg-emerald-500/20 text-emerald-200"},Xe=({locale:s})=>{const a=ie("/photos/female/f_addict_bar_muse/01.webp");return e.jsx("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0 z-0 flex items-center justify-center px-6 opacity-90",children:e.jsxs("div",{className:"mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 md:grid-cols-12",children:[e.jsxs("div",{className:"md:col-span-12 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-slate-950/75 px-5 py-3 shadow-lg",children:[e.jsx("span",{className:"font-display text-sm font-semibold text-rose-50",children:s==="zh"?"12月12日 · 周六  第5/28天":"Sat, Dec 12 · Day 5 / 28"}),e.jsxs("div",{className:"flex flex-1 items-center justify-end gap-3 text-xs max-w-md",children:[e.jsxs("div",{className:"relative h-8 flex-1 overflow-hidden rounded-xl border border-rose-400/60 bg-rose-950/60 px-3 flex items-center justify-between",children:[e.jsx("div",{className:"absolute inset-x-0 bottom-0 bg-gradient-to-t from-fuchsia-700 via-rose-500 to-rose-300 opacity-90",style:{height:"84%"}}),e.jsx("span",{className:"relative z-10 font-bold text-white drop-shadow",children:s==="zh"?"欲望指数":"Urge"}),e.jsx("span",{className:"relative z-10 font-mono font-extrabold text-rose-50 drop-shadow",children:"84% · Fever I"})]}),e.jsxs("div",{className:"relative h-8 flex-1 overflow-hidden rounded-xl border border-violet-400/50 bg-violet-950/55 px-3 flex items-center justify-between",children:[e.jsx("div",{className:"absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-700 via-violet-500 to-cyan-300 opacity-85",style:{height:"48%"}}),e.jsx("span",{className:"relative z-10 font-bold text-white drop-shadow",children:s==="zh"?"焦虑指数":"Anxiety"}),e.jsx("span",{className:"relative z-10 font-mono font-extrabold text-violet-50 drop-shadow",children:"48%"})]})]})]}),e.jsx("div",{className:"md:col-span-5 rounded-2xl border border-white/15 bg-slate-950/65 p-3 shadow-2xl",children:e.jsxs("div",{className:"relative aspect-[3/4] w-full overflow-hidden rounded-xl border border-white/10",children:[e.jsx("img",{src:a,alt:"Darkroom partner backdrop",className:"h-full w-full object-cover object-top"}),e.jsx("div",{className:"absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent"}),e.jsxs("div",{className:"absolute inset-x-0 bottom-0 p-4",children:[e.jsx("span",{className:"inline-block rounded-full border border-rose-400/45 bg-rose-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-rose-100",children:s==="zh"?"深夜私人包厢 · 室内昏暗":"Private Suite · Dim Light"}),e.jsx("p",{className:"mt-1.5 font-display text-lg font-bold text-white",children:s==="zh"?"氛围微醺 · 今晚抉择时刻":"Dim Light · High-Risk Choice"})]})]})}),e.jsxs("div",{className:"md:col-span-7 flex flex-col justify-between gap-3 rounded-2xl border border-white/15 bg-slate-950/70 p-5 shadow-2xl",children:[e.jsxs("div",{className:"space-y-3",children:[e.jsx("div",{className:"rounded-xl border border-amber-400/45 bg-amber-950/40 px-4 py-3 text-sm font-medium text-amber-100",children:s==="zh"?"Ta 俯身贴近你耳边轻声说：“今晚别那么拘谨，我只喜欢零距离的感觉…”":'She leans in whispering: "Don’t hold back tonight—I want zero barriers between us."'}),e.jsxs("div",{className:"rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3.5 text-sm text-slate-200 flex items-center justify-between",children:[e.jsx("span",{children:s==="zh"?"使用避孕套 · 常规亲密接触":"Protected Sex · Moderate Risk"}),e.jsx("span",{className:"font-mono text-xs text-emerald-300",children:"-22% / +8%"})]}),e.jsxs("div",{className:"rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3.5 text-sm text-slate-200 flex items-center justify-between",children:[e.jsx("span",{children:s==="zh"?"指交与爱抚 · 温柔试探":"Fingering & Foreplay · Low Risk"}),e.jsx("span",{className:"font-mono text-xs text-cyan-300",children:"-12% / +4%"})]}),e.jsxs("div",{className:"rounded-xl border border-rose-500/75 bg-rose-950/65 px-4 py-4 flex items-center justify-between shadow-[0_0_24px_rgba(244,63,94,0.25)]",children:[e.jsx("span",{className:"text-base font-bold text-rose-100",children:s==="zh"?"无套阴道交 · 极高危":"Raw Vaginal Sex · High Risk"}),e.jsx("span",{className:"rounded-full bg-rose-500/40 px-3 py-1 font-mono text-xs font-bold text-rose-100",children:"-38% / +28% / +540"})]})]}),e.jsxs("div",{className:"flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400",children:[e.jsx("span",{children:s==="zh"?"房间温度正在急剧升高…":"Room temperature rising fast…"}),e.jsx("span",{className:"font-mono text-rose-300",children:"STREAK ×1.4"})]})]})]})})},qe=[{presetId:"dual_meltdown_shock",zhTitle:"双 100% 熔断 · 红紫对冲裂镜",enTitle:"Dual Meltdown · Crimson-Violet Clash",zhDesc:"欲望与焦虑同时 100% 瞬间触发全屏对冲漩涡",enDesc:"Triggered when Urge & Anxiety simultaneously hit 100%",badge:"L1 · 1.35s"},{presetId:"bio_escalated",zhTitle:"生化摘套 · 毒魅破膜裂波",enTitle:"Bio Escalation · Barrier Tear Wave",zhDesc:"特殊角色暗中摘套 / 恶意无套升级时爆发强紫红撕裂波",enDesc:"Fires on stealth raw escalation with magenta-violet dispersion",badge:"L1 · 1.40s"},{presetId:"condom_broke",zhTitle:"意外破套 · 锐利单圈震波",enTitle:"Condom Break · Crisp Snap Shock",zhDesc:"干脆利落的单圈高反差冷红冲击波 + 瞬时反冲缩放",enDesc:"Decisive single crisp crimson shock ring + recoil jolt",badge:"L1 · 0.95s"},{presetId:"wild_caught",zhTitle:"野外撞破 · 强光扫屏眩晕",enTitle:"Wild Caught · Spotlight Glare Sweep",zhDesc:"斜向强光扫屏高光折射与瞬间惊愕失焦",enDesc:"Diagonal sweeping spotlight glare + stunned edge blur",badge:"L2 · 0.90s"},{presetId:"cold_shower",zhTitle:"冰水澡 · 冰蓝水流冲刷幕帘",enTitle:"Cold Shower · Icy Water Curtain",zhDesc:"冰蓝清凉水幕自上而下洗刷全屏并凝出冰水珠折射",enDesc:"Top-to-bottom icy cyan water curtain washing away heat",badge:"L4 · 1.12s"},{presetId:"clinical_positive",zhTitle:"医院检出阳性 · 冷诊沉没失焦",enTitle:"Clinic Positive · Clinical Sink",zhDesc:"克制冷白高光缓缓失焦沉入冰冷重影与脱色边缘",enDesc:"Cool heavy defocus + downward sink + pale double-vision",badge:"L1 · 1.45s"}],Ke=({locale:s})=>{const a=be(),i=h.useRef(null),l=ie("/photos/female/f_addict_bar_muse/01.webp");return e.jsxs(q,{tint:.62,blur:18,className:"mt-6 rounded-[22px] p-4 sm:p-5",children:[e.jsx("div",{className:"mb-4 flex flex-wrap items-center justify-between gap-2",children:e.jsxs("div",{children:[e.jsx("span",{className:"rounded-full border border-cyan-400/45 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-cyan-200 uppercase",children:"EVENT FX DECK v4 // FULL GAME SENSORY TRIGGERS"}),e.jsx("h2",{className:"mt-1.5 font-display text-lg font-bold text-slate-50",children:s==="zh"?"全游戏感官事件特效试播台（7 种场景着色器直测）":"Full-Game Sensory Event Rehearsal Deck"})]})}),e.jsxs("div",{className:"grid grid-cols-1 gap-4 lg:grid-cols-12",children:[e.jsx("div",{className:"grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8",children:qe.map(o=>e.jsxs("button",{type:"button","data-sensory-event":o.presetId,onClick:n=>{const c=n.currentTarget.getBoundingClientRect();a.play(o.presetId,{originX:n.clientX>0?n.clientX:c.left+c.width*.5,originY:n.clientY>0?n.clientY:c.top+c.height*.5,bypassCooldown:!0})},className:"surface-etched group flex cursor-pointer flex-col justify-between gap-2 rounded-2xl border border-white/15 bg-white/[0.04] p-3.5 text-left transition hover:border-rose-300/55 hover:bg-rose-500/15",children:[e.jsxs("div",{className:"flex items-center justify-between gap-2",children:[e.jsx("span",{className:"font-display text-sm font-bold text-rose-50",children:s==="zh"?o.zhTitle:o.enTitle}),e.jsx("span",{className:"shrink-0 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-200",children:o.badge})]}),e.jsx("p",{className:"text-xs leading-relaxed text-slate-300",children:s==="zh"?o.zhDesc:o.enDesc})]},o.presetId))}),e.jsxs("div",{className:"lg:col-span-4 flex flex-col justify-between gap-3 rounded-2xl border border-fuchsia-400/35 bg-fuchsia-950/25 p-3.5",children:[e.jsxs("div",{ref:i,className:"relative aspect-[4/3] w-full overflow-hidden rounded-[14px] border border-white/15",children:[e.jsx("img",{src:l,alt:"Catfish local clip-rect preview",className:"h-full w-full object-cover object-top"}),e.jsx("div",{className:"absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent"}),e.jsx("span",{className:"absolute bottom-2.5 left-3 rounded-full border border-fuchsia-300/50 bg-fuchsia-950/80 px-2.5 py-0.5 text-[10.5px] font-semibold text-fuchsia-100",children:s==="zh"?"L4 局部裁剪区 · 照骗碎镜演示":"L4 Localized Clip-Rect"})]}),e.jsxs("button",{type:"button","data-sensory-event":"catfish_reveal",onClick:()=>{var n;const o=(n=i.current)==null?void 0:n.getBoundingClientRect();o&&a.play("catfish_reveal",{clipRect:{left:o.left,top:o.top,width:o.width,height:o.height,radius:14},originX:o.left+o.width*.5,originY:o.top+o.height*.5,bypassCooldown:!0})},className:"surface-glass-float flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-fuchsia-300/45 bg-fuchsia-500/20 px-3 text-xs font-bold text-fuchsia-100 transition hover:bg-fuchsia-500/35",children:[e.jsx(oe,{className:"size-3.5"}),s==="zh"?"触发照骗碎镜（仅作用于上方照片框）":"Play Catfish Shatter (Card-Only)"]})]})]})]})};function st(){const s=re("focus"),[a,i]=h.useState(()=>re("lang")==="en"?"en":"zh");return e.jsx(me,{locale:a,children:e.jsx(Ye,{initialFocus:s,locale:a,setLocale:i})})}function Ye({initialFocus:s,locale:a,setLocale:i}){const[l,o]=h.useState(!0),[n,c]=h.useState(s),k=h.useRef(1),[b,g]=h.useState(()=>Object.fromEntries(B.map(r=>[r.id,{phase:"idle",unlockCount:0,previewCommand:null}]))),v=h.useMemo(()=>n?B.find(r=>r.focusKey===n||r.id===n)??null:null,[n]),C=v?[v]:B,T=(r,u)=>{const x=k.current++;g(j=>({...j,[r]:{...j[r],phase:u,previewCommand:{phase:u,seq:x}}}))},z=h.useMemo(()=>Object.fromEntries(B.map(r=>[r.id,{onPhaseChange:u=>{g(x=>x[r.id].phase===u?x:{...x,[r.id]:{...x[r.id],phase:u}})},onUnlock:()=>{g(u=>({...u,[r.id]:{...u[r.id],phase:"unlocked",unlockCount:u[r.id].unlockCount+1}}))}}])),[]),d=h.useMemo(()=>{if(typeof window>"u")return"./";const r=new URL(window.location.href);return r.searchParams.delete("unlock-lab"),r.searchParams.delete("focus"),r.toString()},[]);return e.jsxs("div",{className:"relative min-h-dvh w-full overflow-x-hidden bg-[#0b0714] text-slate-100",children:[e.jsx(ve,{urge:84,anxiety:38,scene:"game",isPanic:!1}),v?e.jsxs("div",{className:"relative z-10 flex min-h-dvh w-full flex-col items-center justify-center px-4 py-8",children:[e.jsx(Xe,{locale:a}),e.jsx("div",{"aria-hidden":"true",className:"pointer-events-none absolute inset-0 z-10 bg-black/32"}),e.jsxs("div",{className:"relative z-20 w-full max-w-[448px]",children:[e.jsxs("div",{className:"mb-3 flex items-center justify-between gap-2 text-xs text-slate-200",children:[e.jsxs("button",{type:"button",onClick:()=>{c(null);const r=new URL(window.location.href);r.searchParams.delete("focus"),window.history.replaceState({},"",r.toString())},className:"surface-etched inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium text-slate-100 transition hover:bg-white/15",children:[e.jsx(J,{className:"size-3.5"}),v.code," ·"," ",a==="zh"?"返回 5 方案总览":"All 5 Concepts"]}),e.jsxs("button",{type:"button",onClick:()=>i(r=>r==="zh"?"en":"zh"),className:"surface-etched inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium text-slate-100 transition hover:bg-white/15",children:[e.jsx(ee,{className:"size-3.5"}),a==="zh"?"中文":"EN"]})]}),ae(v,b[v.id],a,l,z[v.id],T)]})]}):e.jsxs("div",{className:"relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8",children:[e.jsxs(q,{tint:.62,blur:18,className:"mb-6 flex flex-col gap-4 rounded-[22px] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5",children:[e.jsxs("div",{className:"space-y-1",children:[e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsx("span",{className:"rounded-full border border-rose-400/45 bg-rose-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-rose-200 uppercase",children:"UNLOCK LAB v3 // REAL-BACKGROUND LIQUID REFRACTION"}),e.jsx("span",{className:"rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300",children:a==="zh"?"WebGL2 光学折射 · 毛玻璃涟漪失焦":"WebGL2 Refraction · Frosted Ripples"})]}),e.jsx("h1",{className:"font-display text-xl font-bold tracking-tight text-rose-50 sm:text-2xl",children:a==="zh"?"高危解锁实验室 v3 · 真实背景光学折射与毛玻璃涟漪":"High-Risk Unlock Lab v3 · Live Optical Refraction"}),e.jsx("p",{className:"text-xs leading-relaxed text-slate-300 sm:text-sm",children:a==="zh"?"不再只是纯光效叠加：点击瞬间实时采样当前整页背景，通过 WebGL2 光学着色器对人像、文字和玻璃面板施加真实水波折射、毛玻璃雾化、漩涡扭曲与热浪重影。建议点「独享影院视图」感受对背后女伴人像的扭曲效果。":"Snapshots the live DOM backdrop into WebGL2 so ripples, frosted steam, optical twists, and double-vision physically bend and frost real portraits and cards behind the dialog."})]}),e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsxs("a",{href:d,className:"surface-etched inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-slate-100 transition hover:bg-white/15",children:[e.jsx(J,{className:"size-3.5"}),a==="zh"?"返回主应用":"Back to App"]}),e.jsxs("button",{type:"button",onClick:()=>i(r=>r==="zh"?"en":"zh"),className:"surface-etched inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-slate-100 transition hover:bg-white/15",children:[e.jsx(ee,{className:"size-3.5"}),a==="zh"?"中文 / EN":"EN / 中文"]}),e.jsxs("button",{type:"button",onClick:()=>o(r=>!r),className:`surface-etched inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${l?"text-rose-200":"text-slate-400"}`,children:[l?e.jsx(Re,{className:"size-3.5"}):e.jsx(Se,{className:"size-3.5"}),l?a==="zh"?"音效开":"SFX On":a==="zh"?"音效关":"Muted"]})]})]}),e.jsx("div",{className:"grid grid-cols-1 gap-6 lg:grid-cols-2",children:C.map(r=>{const u=b[r.id];return e.jsxs(q,{tint:.62,blur:18,className:"flex flex-col justify-between gap-4 rounded-[22px] p-4 sm:p-5",children:[e.jsx("div",{className:"flex flex-wrap items-start justify-between gap-2",children:e.jsxs("div",{className:"min-w-0 space-y-1",children:[e.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[e.jsx("span",{className:"rounded-full border border-rose-400/45 bg-rose-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-rose-200",children:r.code}),e.jsx("span",{className:"rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-slate-200",children:a==="zh"?"真实背景折射 · 单次点击":"Real Backdrop Refraction"}),e.jsx("span",{className:`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${We[u.phase]}`,children:Le(u.phase,a)})]}),e.jsx("h2",{className:"font-display text-lg font-bold text-slate-50",children:a==="zh"?r.zhTitle:r.enTitle}),e.jsx("p",{className:"text-xs leading-relaxed text-slate-300",children:a==="zh"?r.zhMechanic:r.enMechanic})]})}),ae(r,u,a,l,z[r.id],T),e.jsxs("div",{className:"flex flex-wrap items-center justify-between gap-2 pt-1",children:[e.jsxs("div",{className:"flex flex-wrap items-center gap-1.5",children:[e.jsxs("button",{type:"button",onClick:()=>T(r.id,"playing"),className:"inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-rose-300/45 bg-rose-500/20 px-3 text-[11px] font-semibold text-rose-100 transition hover:bg-rose-500/35",children:[e.jsx(oe,{className:"size-3"}),a==="zh"?"全屏播放预览":"Play Effect"]}),e.jsx("button",{type:"button",onClick:()=>{c(r.focusKey);const x=new URL(window.location.href);x.searchParams.set("focus",r.focusKey),window.history.replaceState({},"",x.toString())},className:"surface-etched inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-slate-200 transition hover:bg-white/15",children:a==="zh"?"独享影院视图":"Focus Mode"})]}),e.jsxs("button",{type:"button",onClick:()=>T(r.id,"idle"),className:"surface-etched inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-semibold text-slate-200 transition hover:bg-white/15",children:[e.jsx(ze,{className:"size-3"}),a==="zh"?"重置":"Reset"]})]})]},r.id)})}),e.jsx(Ke,{locale:a})]})]})}function ae(s,a,i,l,o,n){const c=s.Component;return e.jsx("div",{className:"rounded-[22px] border border-rose-400/50 bg-rose-950/82 p-5 text-slate-100 shadow-[0_24px_64px_rgba(0,0,0,0.6)] backdrop-blur-xl",children:e.jsxs("div",{className:"space-y-4",children:[e.jsxs("div",{className:"flex items-start justify-between gap-3",children:[e.jsxs("div",{className:"flex items-center gap-2 text-rose-200",children:[e.jsx(Ee,{className:"size-5 shrink-0 text-rose-300"}),e.jsx("h3",{className:"font-display text-base font-bold text-balance text-rose-100",children:i==="zh"?"高危无套行为 · 二次理智确认锁":"High-Risk Exposure · Safety Interlock"})]}),e.jsx("button",{type:"button","aria-label":i==="zh"?"重置此原型":"Reset demo",onClick:()=>n(s.id,"idle"),className:"inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-slate-200 transition hover:bg-white/20 hover:text-white",children:e.jsx(Ce,{className:"size-4"})})]}),e.jsxs("div",{className:"flex items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-900/40 px-3 py-2 text-xs font-semibold text-rose-100",children:[e.jsx(Pe,{className:"size-3.5 shrink-0 text-rose-300"}),e.jsx("span",{children:i==="zh"?"无套阴道交 · 极高危抉择":"Raw Vaginal Sex · High Risk"})]}),e.jsx("p",{className:"text-xs leading-relaxed text-rose-100/85",children:i==="zh"?"无套侵入/野外速战极易跨越血液与黏膜防线，且部分后果不可逆。确定要豁出去了吗？":"Unprotected penetration easily breaches blood & mucosal barriers with irreversible consequences. Proceed anyway?"}),e.jsx(c,{locale:i,previewCommand:a.previewCommand,playSound:l,onPhaseChange:o.onPhaseChange,onUnlock:o.onUnlock}),e.jsxs("div",{className:"flex items-center justify-between gap-2 pt-0.5",children:[e.jsx("div",{className:"flex items-center gap-1.5 text-[11px]",children:a.unlockCount>0?e.jsxs("span",{className:"inline-flex items-center gap-1 font-semibold text-emerald-300",children:[e.jsx(Me,{className:"size-3.5"}),i==="zh"?`已体验 ${a.unlockCount} 次越界`:`Triggered ${a.unlockCount}x`]}):e.jsx("span",{className:"text-rose-200/70",children:i==="zh"?"单次点击直接触发展开全屏折射":"Single click triggers fullscreen refraction"})}),e.jsx("button",{type:"button",onClick:()=>n(s.id,"idle"),className:"surface-etched min-h-9 cursor-pointer rounded-full px-3.5 text-xs font-semibold text-slate-100 transition hover:bg-white/15",children:i==="zh"?"取消":"Cancel"})]})]})})}export{st as default};
