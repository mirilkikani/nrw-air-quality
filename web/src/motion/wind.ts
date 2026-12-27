// Page change "wind": gusty white smoke blows in from the west, lifts a copy of the old page
// up and down and carries it off; the new page waits underneath. Near the end the top and
// bottom winds join into one.
import { gsap } from 'gsap';
import { program } from './heroGl';
import type { Transition } from '@/engine/transition';

const DUR = 1.6; // seconds
const NS = 'http://www.w3.org/2000/svg';

const SMOKE = `precision mediump float;
uniform vec2 res; uniform float t;
float hash(vec2 p){ p=fract(p*vec2(.1031,.1137)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ p/=512.; return .5*vn(mod(p*5.,64.))+.27*vn(p*10.+7.)+.15*vn(p*21.+3.)+.08*vn(p*43.); }
void main(){
  vec2 uv=vec2(gl_FragCoord.x/res.x, 1.-gl_FragCoord.y/res.y);
  vec2 q=uv*vec2(426.,240.);
  float wx=fbm(vec2(q.x*.9-t*330., q.y*1.1+t*60.)+vec2(91.,13.))-.5;
  float wy=fbm(vec2(q.x*.9-t*260.+200., q.y*1.1-t*90.)+vec2(37.,211.))-.5;
  vec2 s=q+vec2(wx,wy)*230.;
  float n=fbm(vec2(s.x*.75-t*560., s.y*1.5));
  float fine=fbm(vec2(s.x*2.2-t*900., s.y*3.4+wx*90.)+vec2(151.,77.));
  float u=uv.x+wx*.4;
  float gust=clamp((.15+t*2.3-u)*3.,0.,1.)*clamp((u-(-1.15+t*2.15))*2.2,0.,1.);
  float k=smoothstep(0.,1.,clamp((uv.x+wx*.12-.3+(t-.62)*1.3)/.55,0.,1.))*clamp((t-.3)/.25,0.,1.);
  float sep=.4*(1.-k);
  float wave=.5-.15*sin((uv.x*.8+t)*5.03)*(1.-.5*k)+wy*.3;
  float wid=.15+.08*k;
  float a1=(uv.y-wave+sep)/wid, a2=(uv.y-wave-sep)/wid;
  float spread=max(exp(-a1*a1), exp(-a2*a2));
  float dens=clamp((n*.72+fine*.28-(.43-.07*k))*3.4,0.,1.);
  float a=clamp(dens*gust*spread*min(1.,sin(t*3.14159)*3.)*1.2,0.,.92);
  gl_FragColor=vec4(vec3(.941,.941,.957)*a, a);
}`;

export function wind(): Transition {
  // A wave that runs across the carried page, so it flutters like cloth.
  const map = document.createElement('canvas');
  map.width = 256; map.height = 4;
  const g = map.getContext('2d')!;
  for (let x = 0; x < map.width; x++) {
    g.fillStyle = `rgb(128,${Math.round(128 + 100 * Math.sin((x / map.width) * Math.PI * 5))},0)`;
    g.fillRect(x, 0, 1, 4);
  }
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.innerHTML = `<filter id="wind" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feImage preserveAspectRatio="none" result="wave" href="${map.toDataURL()}"/>
    <feDisplacementMap in="SourceGraphic" in2="wave" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>`;

  const sky = document.createElement('canvas');
  sky.className = 'wind-smoke';
  sky.setAttribute('aria-hidden', 'true');
  document.body.append(svg, sky);
  const smoke = program(sky, SMOKE, ['res', 't']);

  const filter = svg.querySelector('filter')!;
  const image = svg.querySelector('feImage')!;
  const push = svg.querySelector('feDisplacementMap')!;

  let ghost: HTMLElement | null = null;
  let flight: gsap.core.Animation | null = null;
  let guard = 0;

  const clear = () => {
    clearTimeout(guard);
    flight?.kill();
    flight = null;
    ghost?.remove();
    ghost = null;
    sky.style.visibility = 'hidden';
  };
  addEventListener('popstate', clear);

  // A still copy of what is on screen now, laid exactly over the page.
  const copy = () => {
    const main = document.getElementById('main')!;
    const box = document.createElement('div');
    box.className = 'wind-ghost';
    box.setAttribute('aria-hidden', 'true');
    box.inert = true;
    const dark = getComputedStyle(document.body).backgroundColor;
    if (dark !== 'rgba(0, 0, 0, 0)' && dark !== 'transparent') box.style.backgroundColor = dark;
    const page = main.cloneNode(true) as HTMLElement;
    page.style.paddingTop = `${main.getBoundingClientRect().top + scrollY}px`;
    const from = main.querySelectorAll('canvas');
    page.querySelectorAll('canvas').forEach((c, i) => {
      const src = from[i];
      if (src.width && src.height) c.getContext('2d')?.drawImage(src, 0, 0);
    });
    const picks = main.querySelectorAll('select');
    page.querySelectorAll('select').forEach((s, i) => { s.selectedIndex = picks[i].selectedIndex; });
    page.querySelectorAll('.herosky__night').forEach((n) => n.remove());
    box.append(page);
    document.body.append(box);
    box.scrollTop = scrollY;
    return box;
  };

  const fly = (box: HTMLElement) => {
    const w = innerWidth, h = innerHeight;
    for (const [key, value] of Object.entries({ x: 0, y: -100, width: w, height: h + 200 })) {
      filter.setAttribute(key, String(value));
      image.setAttribute(key, String(value));
    }
    const top = box.scrollTop;
    image.setAttribute('y', String(top - 100));
    filter.setAttribute('y', String(top - 100));
    sky.width = Math.round(w * 0.5);
    sky.height = Math.round(h * 0.5);
    smoke?.gl.viewport(0, 0, sky.width, sky.height);
    sky.style.visibility = 'visible';

    const state = { t: 0 };
    const draw = () => {
      const q = Math.min(1, state.t * 1.26); // the page is gone before the wind is
      const lift = Math.sin(q * Math.PI * 2);
      gsap.set(box, {
        x: Math.pow(q, 2.2) * w * 1.2,
        y: -lift * h * 0.26,
        rotation: -lift * 6,
        skewY: Math.sin(q * Math.PI * 3) * 4,
        scale: 1 - 0.2 * Math.sin((q * Math.PI) / 2),
      });
      push.setAttribute('scale', (Math.min(1, q * 3) * Math.min(h * 0.14, w * 0.09)).toFixed(0));
      box.style.filter = q > 0 && q < 1 ? 'url(#wind)' : 'none';
      box.style.visibility = q < 1 ? 'visible' : 'hidden';
      if (smoke) {
        smoke.gl.uniform2f(smoke.u.res, sky.width, sky.height);
        smoke.gl.uniform1f(smoke.u.t, state.t);
        smoke.gl.drawArrays(smoke.gl.TRIANGLES, 0, 3);
      }
    };
    draw();
    return gsap.to(state, { t: 1, duration: DUR, ease: 'none', onUpdate: draw, onComplete: clear });
  };

  return {
    // Copy the page inside a frame, after the sky has drawn, so its picture is not empty.
    leave: () => new Promise<void>((done) => {
      clear();
      requestAnimationFrame(() => {
        ghost = copy();
        guard = window.setTimeout(clear, 8000); // never leave the copy on screen
        done();
      });
    }),
    enter: () => {
      if (!ghost) return Promise.resolve();
      clearTimeout(guard);
      flight = fly(ghost);
      return Promise.resolve();
    },
  };
}
