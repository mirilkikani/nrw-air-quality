'use client';
// The globe: a sphere drawn in one fragment shader. Eight countries glow in the colour of their air quality
// band for the chosen hour. It turns slowly on the shared GSAP clock (the idle breath) and pauses off screen.
// Without WebGL, with reduced motion or Save-Data, a still SVG globe is shown instead; the text list below is
// always there, so nothing depends on the canvas.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { Renderer, Program, Mesh, Triangle, Texture } from 'ogl';
import { glSupported } from '@/engine';
import { BAND_COLORS, BAND_LIMITS, bandOf, type Pollutant } from '@/data/bands';
import type { GlobeCountry } from '@/data/globe';
import { setHaze } from '@/motion/sky';

type Labels = {
  heading: string; lead: string; alt: string; pollutant: string; hour: string; unit: string; noData: string; all: string;
};
type Named = GlobeCountry & { name: string };

const N = 8;
const rad = (d: number) => (d * Math.PI) / 180;
const unit = (lat: number, lon: number) => [Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat)), Math.cos(rad(lat)) * Math.cos(rad(lon))];
const rgb = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const fmt = (v: number, lang: string) => v.toFixed(1).replace('.', lang === 'de' ? ',' : '.');
const ok = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v);

const frag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime, uRot;
uniform vec3 uC[${N}];
uniform vec3 uCol[${N}];
uniform float uS[${N}];
uniform sampler2D uLand; // white = land (Natural Earth 110m, public domain), equirectangular
void main() {
  // the sphere fills 80% of the square, so its halo can fade out before the canvas edge
  vec2 p = (vUv * 2.0 - 1.0) * 1.25;
  float r2 = dot(p, p);
  if (r2 > 1.0) {
    float rim = exp(-(sqrt(r2) - 1.0) * 12.0) * 0.4;
    gl_FragColor = vec4(vec3(0.5, 0.68, 1.0) * rim, rim);
    return;
  }
  vec3 n = vec3(p, sqrt(1.0 - r2));
  // undo the view: first the tilt (x axis), then the spin (y axis), to get the point on the globe itself
  float a = 0.7;
  vec3 t = vec3(n.x, n.y * cos(a) + n.z * sin(a), -n.y * sin(a) + n.z * cos(a));
  vec3 q = vec3(t.x * cos(uRot) - t.z * sin(uRot), t.y, t.x * sin(uRot) + t.z * cos(uRot));
  float light = dot(n, normalize(vec3(-0.45, 0.5, 0.75)));
  vec3 col = mix(vec3(0.03, 0.05, 0.10), vec3(0.10, 0.17, 0.30), clamp(light * 0.8 + 0.25, 0.0, 1.0));
  // a faint grid every 15 degrees, so the turning can be seen
  float lat = asin(clamp(q.y, -1.0, 1.0));
  float lon = atan(q.x, q.z);
  float gl = 1.0 - smoothstep(0.0, 0.035, abs(fract(lat / 0.261799 + 0.5) - 0.5));
  float gn = (1.0 - smoothstep(0.0, 0.035, abs(fract(lon / 0.261799 + 0.5) - 0.5))) * cos(lat);
  col += vec3(0.35, 0.5, 0.75) * max(gl, gn) * 0.06;
  // land: a lighter, desaturated blue, so the glows sit on real continents
  float land = texture2D(uLand, vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5)).r;
  col = mix(col, vec3(0.20, 0.30, 0.45) * (0.55 + 0.6 * clamp(light, 0.0, 1.0)), land * 0.75);
  // each country: a sharp dot with a small halo, so the coastlines stay visible
  for (int i = 0; i < ${N}; i++) {
    float d = acos(clamp(dot(q, uC[i]), -1.0, 1.0));
    float g = (1.0 - smoothstep(0.036, 0.046, d)) * 1.2 + exp(-d * d * 90.0) * 0.4;
    g *= uS[i] * (0.9 + 0.1 * sin(uTime * 1.3 + float(i) * 1.7));
    // mix toward the band colour (not add), so the colour stays readable and never burns out to white
    col = mix(col, uCol[i], clamp(g, 0.0, 0.95));
  }
  col += pow(1.0 - n.z, 3.0) * vec3(0.4, 0.6, 1.0) * 0.45;
  gl_FragColor = vec4(col, 1.0);
}`;

// Band index -> glow strength (worse air glows stronger); no value -> dark.
const strength = (band: number) => 0.55 + 0.09 * band;

export function Globe({ countries, labels, bands, lang }: { countries: Named[]; labels: Labels; bands: readonly string[]; lang: string }) {
  const id = useId();
  const [pollutant, setPollutant] = useState<Pollutant>('no2');
  const [hour, setHour] = useState(() => peakHour(countries));
  const [gl, setGl] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const api = useRef<{ show: (cols: number[], str: number[]) => void } | null>(null);

  // What every country shows at this hour.
  const rows = useMemo(
    () => countries.map((c) => {
      const v = c[pollutant][hour];
      const band = ok(v) ? bandOf(pollutant, v) : -1;
      return { c, v: ok(v) ? v : null, band };
    }),
    [countries, pollutant, hour],
  );

  // Build the WebGL scene once.
  useEffect(() => {
    const host = stage.current;
    if (!host || !glSupported()) return;
    const renderer = new Renderer({ dpr: Math.min(devicePixelRatio, 1.5), alpha: true, antialias: false, premultipliedAlpha: true });
    const ctx = renderer.gl;
    ctx.canvas.className = 'globe__canvas';
    ctx.canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(ctx.canvas);

    // Plain arrays on purpose: OGL 1.0.11 skips array uniforms given as typed arrays.
    const centres = countries.flatMap((c) => unit(c.lat, c.lon));
    const cols: number[] = new Array(N * 3).fill(0);
    const str: number[] = new Array(N).fill(0);
    const land = new Texture(ctx, { generateMipmaps: false, minFilter: ctx.LINEAR, magFilter: ctx.LINEAR });
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { land.image = img; };
    img.src = '/land-mask.png';
    const program = new Program(ctx, {
      vertex: `attribute vec2 uv; attribute vec2 position; varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }`,
      fragment: frag,
      uniforms: { uTime: { value: 0 }, uRot: { value: -rad(10) }, uC: { value: centres }, uCol: { value: cols }, uS: { value: str }, uLand: { value: land } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new Mesh(ctx, { geometry: new Triangle(ctx), program });
    const size = () => { renderer.setSize(host.clientWidth, host.clientHeight); };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(host);

    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(host);

    let time = 0;
    const tick = (_: number, dt: number) => {
      if (!visible) return;
      time += dt / 1000;
      program.uniforms.uTime.value = time;
      program.uniforms.uRot.value = -rad(10) + time * 0.1; // one turn in about a minute
      renderer.render({ scene: mesh });
    };
    gsap.ticker.add(tick);

    // Colours and strengths drift to the new hour instead of cutting.
    const from = { cols: new Float32Array(N * 3), str: new Float32Array(N) };
    const to = { cols: new Float32Array(N * 3), str: new Float32Array(N) };
    const k = { v: 1 };
    api.current = {
      show(nextCols, nextStr) {
        from.cols.set(cols); from.str.set(str);
        to.cols.set(nextCols); to.str.set(nextStr);
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        k.v = 0;
        gsap.to(k, {
          v: 1, duration: reduced ? 0 : 0.7, ease: 'power2.out', overwrite: true,
          onUpdate: () => {
            for (let i = 0; i < cols.length; i++) cols[i] = from.cols[i] + (to.cols[i] - from.cols[i]) * k.v;
            for (let i = 0; i < str.length; i++) str[i] = from.str[i] + (to.str[i] - from.str[i]) * k.v;
          },
        });
      },
    };
    setGl(true);

    return () => {
      gsap.ticker.remove(tick);
      gsap.killTweensOf(k);
      io.disconnect();
      ro.disconnect();
      api.current = null;
      ctx.canvas.remove();
      ctx.getExtension('WEBGL_lose_context')?.loseContext();
      setGl(false);
    };
  }, [countries]);

  // Send the chosen hour to the shader.
  useEffect(() => {
    const nextCols: number[] = [];
    const nextStr: number[] = [];
    rows.forEach((r) => {
      nextCols.push(...(r.band < 0 ? [0, 0, 0] : rgb(BAND_COLORS[r.band])));
      nextStr.push(r.band < 0 ? 0 : strength(r.band));
    });
    api.current?.show(nextCols, nextStr);
  }, [rows, gl]);

  // The sky behind follows the average country, like the Ranking page.
  useEffect(() => {
    const vals = rows.map((r) => r.v).filter((v): v is number => v !== null);
    const mean = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
    setHaze(Math.min(1, mean / BAND_LIMITS[pollutant][2]));
  }, [rows, pollutant]);

  const hh = String(hour).padStart(2, '0');
  return (
    <div className="globe">
      <div className={`globe__stage${gl ? ' is-gl' : ''}`} ref={stage} role="img" aria-label={labels.alt}>
        <StillGlobe rows={rows} />
      </div>

      <div className="globe__panel">
        <div className="globe__controls">
          <fieldset className="field field--toggle">
            <legend className="field__label">{labels.pollutant}</legend>
            {(['no2', 'pm10'] as const).map((p) => (
              <label key={p} className={pollutant === p ? 'is-on' : undefined}>
                <input type="radio" name={`${id}-p`} value={p} checked={pollutant === p} onChange={() => setPollutant(p)} />
                {p === 'no2' ? 'NO2' : 'PM10'}
              </label>
            ))}
          </fieldset>
          <div className="hours globe__hours">
            <label htmlFor={`${id}-hour`} className="field__label">
              {labels.hour} <output htmlFor={`${id}-hour`} className="hours__now">{hh}:00</output>
            </label>
            <input
              id={`${id}-hour`} className="hours__range" type="range" min={0} max={23} step={1} value={hour}
              onChange={(e) => setHour(Number(e.target.value))}
              style={{ '--p': hour / 23 } as React.CSSProperties}
            />
          </div>
        </div>

        <ul className="globe__list">
          {rows.map(({ c, v, band }) => (
            <li key={c.code}>
              <i style={{ background: band < 0 ? 'transparent' : BAND_COLORS[band] }} />
              <span className="globe__country">{c.name}</span>
              <span className="globe__val">
                {v === null ? labels.noData : <>{fmt(v, lang)} <small>{labels.unit}</small></>}
              </span>
              <span className="globe__band">{band < 0 ? '' : bands[band]}</span>
            </li>
          ))}
        </ul>

        <Link className="globe__all roll" href={`/${lang}/ranking`} data-text={labels.all}>
          <span>{labels.all}</span>
        </Link>
      </div>
    </div>
  );
}

// The still globe: orthographic projection of the 8 glows, centred on Europe. Shown until WebGL starts,
// and for good under reduced motion, without WebGL or with Save-Data.
function StillGlobe({ rows }: { rows: { c: Named; band: number }[] }) {
  const lat0 = rad(40);
  const lon0 = rad(10);
  const dots = rows.flatMap(({ c, band }) => {
    if (band < 0) return [];
    const la = rad(c.lat), lo = rad(c.lon) - lon0;
    const x = Math.cos(la) * Math.sin(lo);
    const y = Math.cos(lat0) * Math.sin(la) - Math.sin(lat0) * Math.cos(la) * Math.cos(lo);
    const z = Math.sin(lat0) * Math.sin(la) + Math.cos(lat0) * Math.cos(la) * Math.cos(lo);
    return z > 0.05 ? [{ code: c.code, x: x * 46, y: -y * 46, color: BAND_COLORS[band] }] : [];
  });
  return (
    <svg className="globe__still" viewBox="-50 -50 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="g-sea" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stopColor="#1b2d4d" /><stop offset="1" stopColor="#070d1a" /></radialGradient>
        {dots.map((d) => (
          <radialGradient key={d.code} id={`g-${d.code}`}>
            <stop offset="0" stopColor={d.color} stopOpacity="0.5" /><stop offset="1" stopColor={d.color} stopOpacity="0" />
          </radialGradient>
        ))}
      </defs>
      <circle r="40" fill="url(#g-sea)" />
      {dots.map((d) => <circle key={d.code} cx={d.x * 0.87} cy={d.y * 0.87} r="4" fill={`url(#g-${d.code})`} />)}
      {dots.map((d) => <circle key={d.code} cx={d.x * 0.87} cy={d.y * 0.87} r="1.5" fill={d.color} />)}
      <circle r="40" fill="none" stroke="rgb(140 170 220 / 0.35)" strokeWidth="0.6" />
    </svg>
  );
}

// First frame = strongest: open at the hour where the average NO2 is highest.
function peakHour(countries: Named[]) {
  let best = { h: 0, v: -1 };
  for (let h = 0; h < 24; h++) {
    const vals = countries.map((c) => c.no2[h]).filter(ok);
    const m = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
    if (m > best.v) best = { h, v: m };
  }
  return best.h;
}
