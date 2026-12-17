// The driver: ONE value, haze (0 clean, 1 worst hour), mapped to everything that carries the concept.
// CSS reads --haze on <html> (sky colour, display width); the shader reads uHaze (cloud density).
// No DOM at import time: setupSky() runs inside setupMotion on the client.
import { gsap } from 'gsap';
import type { Program } from 'ogl';
import { setBackground } from '@/engine';

const frag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime, uHaze;
uniform vec2 uResolution, uMouse;
uniform vec3 uClear, uSmog;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = uv * vec2(aspect, 1.0) * 1.7;
  // wind from the west: clouds drift east, slowly, all the time (the idle breath)
  p.x -= uTime * 0.12;
  p += (uMouse - 0.5) * 0.06;
  float clouds = fbm(p + fbm(p * 0.6 + uTime * 0.06));
  vec3 sky = mix(uClear, uSmog, uHaze);
  // thin white wisps on clean air, thick brown bands on hazy air
  float wisps = smoothstep(0.5, 0.68, clouds) * (1.0 - uHaze * 0.6) * 0.14;
  float smog = smoothstep(0.3, 0.6, clouds) * uHaze * 0.5;
  vec3 col = sky + wisps;
  col = mix(col, uSmog * 0.55, smog * 1.3);
  // the ground haze thickens near the horizon
  col = mix(col, uSmog * 0.92, (1.0 - uv.y) * uHaze * 0.35);
  col += (hash(uv * uResolution + fract(uTime)) - 0.5) * 0.02;
  gl_FragColor = vec4(col, 1.0);
}`;

const rgb = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

let program: Program | null = null;
const state = { haze: 0.35 };

export function setupSky() {
  program = setBackground(frag, {
    uHaze: { value: state.haze },
    uClear: { value: rgb('#285fae') },
    uSmog: { value: rgb('#6f665a') },
  });
  apply();
}

function apply() {
  document.documentElement.style.setProperty('--haze', state.haze.toFixed(3));
  if (program) program.uniforms.uHaze.value = state.haze;
}

/** Move the sky to a new haze level: drift, never cut. */
export function setHaze(value: number, immediate = false) {
  const v = Math.min(1, Math.max(0, value));
  const still = immediate || matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.to(state, { haze: v, duration: still ? 0 : 1.1, ease: 'sine.inOut', overwrite: true, onUpdate: apply });
}
