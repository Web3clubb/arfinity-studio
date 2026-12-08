// GLSL for the Arfinity engine. Three.js ShaderMaterial adds the version/precision prefix.

export const CARD_VERT = /* glsl */ `
attribute float aSeed;
varying vec2 vUv;
varying float vSeed;
varying float vDepth;
void main() {
  vUv = uv;
  vSeed = aSeed;
  vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    p = instanceMatrix * p;
  #endif
  vec4 mv = modelViewMatrix * p;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

// One shader draws three "content frames": 0 = vertical short, 1 = YouTube long-form, 2 = Meta ad.
export const CARD_FRAG = /* glsl */ `
uniform float uTime;
uniform float uKind;
uniform float uAspect;
uniform float uFocus;
uniform float uGlow;
uniform vec3 uOrange;
uniform vec3 uAmber;
uniform vec3 uTeal;
uniform vec3 uBone;
varying vec2 vUv;
varying float vSeed;
varying float vDepth;

float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float fill(float d, float w){ return smoothstep(w, -w, d); }

float person(vec2 q){
  float head = length(q - vec2(0.0, 0.13)) - 0.115;
  float body = (length((q - vec2(0.0, -0.27)) / vec2(0.34, 0.27)) - 1.0) * 0.27;
  return max(fill(head, 0.01), fill(body, 0.01));
}

void main(){
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  vec2 hb = vec2(uAspect * 0.5, 0.5);
  float d = sdBox(p, hb, 0.07);
  if (d > 0.0) discard;

  float seed = vSeed;
  float t = uTime;
  float pk = fract(seed * 13.7);
  vec3 c1; vec3 c2;
  if (pk < 0.34) { c1 = uOrange; c2 = uAmber; }
  else if (pk < 0.67) { c1 = uTeal; c2 = uOrange; }
  else { c1 = uAmber; c2 = uTeal; }

  // backdrop: graded sky + light source + slow sheen
  vec3 col = mix(c2 * 0.08, c1 * 0.58, pow(vUv.y, 1.6));
  vec2 sunP = vec2((fract(seed * 5.3) - 0.5) * hb.x * 1.2, 0.12 + 0.18 * fract(seed * 2.9));
  col += c1 * 0.5 * exp(-length((p - sunP) * vec2(1.0, 1.6)) * 4.5);
  col += c1 * 0.05 * smoothstep(0.0, 0.9, sin((p.x * 1.6 + p.y * 1.1) * 3.0 + t * 0.7 + seed * 30.0));

  // subject: a person on camera (shorts + long-form) or a product (ads)
  if (uKind < 1.5) {
    vec2 sp = p - vec2(uKind < 0.5 ? 0.0 : -hb.x * 0.42, -0.08);
    sp.x += 0.012 * sin(t * 1.1 + seed * 20.0);
    float sc = uKind < 0.5 ? 1.0 : 1.15;
    float s = person(sp / sc);
    float rim = clamp(s - person((sp + vec2(0.02, 0.014)) / sc), 0.0, 1.0);
    col = mix(col, vec3(0.012, 0.012, 0.016), s);
    col += rim * c1 * 1.6;
  } else {
    vec2 pp = p - vec2(0.0, 0.17 + 0.01 * sin(t * 1.3 + seed * 9.0));
    float s = fill(sdBox(pp, vec2(0.16, 0.22), 0.07), 0.008);
    float rim = clamp(s - fill(sdBox(pp + vec2(0.02, 0.014), vec2(0.16, 0.22), 0.07), 0.008), 0.0, 1.0);
    vec3 prod = mix(vec3(0.07, 0.065, 0.06), c1 * 0.5, 0.35 + 0.65 * (pp.x + 0.16) * 2.0);
    col = mix(col, prod, s);
    col += rim * c1 * 1.4;
    col += s * smoothstep(0.02, 0.0, abs(pp.x + 0.07)) * 0.25;
  }

  // platform UI overlays
  if (uKind < 0.5) {
    // vertical short: story progress, side actions, caption
    float prog = fract(t * 0.12 + seed);
    float track = fill(sdBox(p - vec2(0.0, hb.y - 0.06), vec2(hb.x - 0.08, 0.006), 0.006), 0.004);
    float played = track * step(p.x, mix(-hb.x + 0.08, hb.x - 0.08, prog));
    col = mix(col, uBone, track * 0.25 + played * 0.7);
    for (int i = 0; i < 3; i++) {
      float c = fill(length(p - vec2(hb.x - 0.1, 0.02 - float(i) * 0.12)) - 0.035, 0.006);
      col = mix(col, uBone, c * 0.75);
    }
    float l1 = fill(sdBox(p - vec2(-hb.x + 0.3, -0.37), vec2(0.21, 0.012), 0.012), 0.004);
    float l2 = fill(sdBox(p - vec2(-hb.x + 0.22, -0.415), vec2(0.13, 0.012), 0.012), 0.004);
    col = mix(col, uBone, l1 * 0.85 + l2 * 0.5);
  } else if (uKind < 1.5) {
    // long-form: timeline with cut markers + play button
    float x0 = -hb.x + 0.07; float x1 = hb.x - 0.07;
    float prog = fract(t * 0.05 + seed);
    float track = fill(sdBox(p - vec2(0.0, -0.41), vec2(hb.x - 0.07, 0.008), 0.008), 0.004);
    float played = track * step(p.x, mix(x0, x1, prog));
    col = mix(col, uBone, track * 0.3);
    col = mix(col, uOrange * 1.4, played);
    for (int i = 0; i < 6; i++) {
      float cx = mix(x0, x1, hash21(vec2(float(i), seed * 10.0)));
      float tick = fill(sdBox(p - vec2(cx, -0.41), vec2(0.004, 0.028), 0.002), 0.003);
      col = mix(col, uBone, tick * 0.8);
    }
    float head = fill(length(p - vec2(mix(x0, x1, prog), -0.41)) - 0.022, 0.005);
    col = mix(col, uBone * 1.2, head);
    vec2 pb = p - vec2(hb.x * 0.38, 0.04);
    float ring = fill(abs(length(pb) - 0.105) - 0.007, 0.004);
    float tri = min((0.05 - pb.x) * 0.62 - abs(pb.y), pb.x + 0.035);
    col = mix(col, uBone, ring * 0.9 + smoothstep(-0.004, 0.004, tri) * 0.95);
  } else {
    // Meta ad: account row, performance bars, CTA button
    float av = fill(length(p - vec2(-hb.x + 0.1, 0.43)) - 0.04, 0.005);
    float n1 = fill(sdBox(p - vec2(-hb.x + 0.26, 0.445), vec2(0.09, 0.011), 0.011), 0.004);
    float n2 = fill(sdBox(p - vec2(-hb.x + 0.22, 0.415), vec2(0.05, 0.008), 0.008), 0.004);
    col = mix(col, c1 * 1.3, av);
    col = mix(col, uBone, n1 * 0.85 + n2 * 0.45);
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      float h = (0.035 + 0.032 * fi) * (0.82 + 0.18 * sin(t * 1.6 + fi * 0.9 + seed * 7.0));
      float bx = -0.2 + fi * 0.1;
      float bar = fill(sdBox(p - vec2(bx, -0.3 + h * 0.5), vec2(0.028, h * 0.5), 0.008), 0.004);
      col = mix(col, mix(uBone * 0.85, uTeal * 1.5, step(3.5, fi)), bar * 0.92);
    }
    float cta = fill(sdBox(p - vec2(0.0, -0.405), vec2(hb.x - 0.09, 0.048), 0.048), 0.005);
    col = mix(col, uOrange * 1.15, cta);
    float lbl = fill(sdBox(p - vec2(0.0, -0.405), vec2(0.12, 0.011), 0.011), 0.004);
    col = mix(col, vec3(0.03), lbl * cta);
  }

  // film grain
  col += (hash21(vUv * vec2(320.0, 540.0) + fract(t * 0.71) * 17.0) - 0.5) * 0.045;

  // focus (dims frames of services the visitor is not looking at)
  col *= mix(0.13, 1.0, uFocus);

  // frame edge + inner glow (feeds the bloom)
  float edge = smoothstep(0.012, 0.0, abs(d + 0.006));
  float inner = exp(-max(-d, 0.0) * 55.0);
  vec3 bc = mix(uBone, c1, 0.55);
  vec3 border = bc * (edge * 1.8 + inner * 0.3) * (0.28 + 0.72 * uFocus) * (0.65 + uGlow);

  if (!gl_FrontFacing) col = vec3(0.018, 0.018, 0.022);
  col += border;

  col *= mix(0.32, 1.0, smoothstep(58.0, 16.0, vDepth));
  gl_FragColor = vec4(col, 1.0);
}
`;

export const RAIL_VERT = /* glsl */ `
uniform float uPortrait;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec3 p = mix(position, position.yxz, uPortrait);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

export const RAIL_FRAG = /* glsl */ `
uniform float uTime;
uniform float uDraw;
uniform float uPulse;
uniform vec3 uColor;
varying vec2 vUv;
void main(){
  if (vUv.x > uDraw) discard;
  float dash = 0.5 + 0.5 * sin(vUv.x * 260.0 - uTime * 5.0);
  float head = smoothstep(0.05, 0.0, uDraw - vUv.x) * step(uDraw, 0.999);
  float a = 0.25 + 0.3 * dash + head * 2.5 + uPulse;
  gl_FragColor = vec4(uColor * a, 1.0);
}
`;

export const DUST_VERT = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uPR;
uniform float uTravel;
varying float vA;
varying float vTint;
void main(){
  vec3 p = position;
  p.x += sin(uTime * 0.15 + aSeed * 40.0) * 0.6;
  p.y += cos(uTime * 0.12 + aSeed * 31.0) * 0.6;
  p.z = mod(p.z + uTravel + 34.0, 68.0) - 34.0;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 0.5);
  gl_PointSize = max(1.0, (1.4 + 3.4 * aSeed * aSeed) * uPR * (30.0 / dist));
  vA = (0.55 + 0.45 * sin(uTime * (0.8 + aSeed * 2.0) + aSeed * 50.0)) * (0.25 + 0.75 * aSeed) * smoothstep(70.0, 8.0, dist) * smoothstep(0.5, 3.0, dist);
  vTint = fract(aSeed * 91.7);
}
`;

export const DUST_FRAG = /* glsl */ `
uniform float uAlpha;
uniform vec3 uWarm;
uniform vec3 uCool;
varying float vA;
varying float vTint;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  vec3 c = vec3(1.0, 0.93, 0.85);
  if (vTint > 0.86) c = uWarm; else if (vTint > 0.78) c = uCool;
  gl_FragColor = vec4(c * a * vA * uAlpha, 1.0);
}
`;

export const GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAberr: { value: 0 },
    uVig: { value: 1 },
    uGrain: { value: 0.035 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAberr;
    uniform float uVig;
    uniform float uGrain;
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5;
      float r = dot(c, c);
      vec2 off = c * uAberr * (0.006 + r * 0.03);
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;
      col *= 1.0 - uVig * r * 1.15;
      col += (h(vUv * 1000.0 + fract(uTime) * 61.0) - 0.5) * uGrain;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};
