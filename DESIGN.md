# Design: NRW Air

## Brief

Date: 2026-12-17 · Route: Award · Status: waiting for go

## Basics
| Field | Answer |
|---|---|
| What it is for | Tomorrow's NO2 and PM10 forecast for 8 NRW stations (own trained model), 3 years of NRW history, and a world view of 8 countries (CAMS model data via Open-Meteo). Portfolio piece for data jobs in Germany. |
| Who visits | 1. Recruiters for data jobs in Germany. 2. People living in NRW. |
| Main action | Pick a city and see tomorrow's air. For recruiters: a clear GitHub / contact button. |
| Pages | Home (3D globe + NRW map + forecast), History (NRW, 3 years), Ranking (animated "race" of cities, European AQI colours), Forecast check ("how good was yesterday?"), Tips, About & Research, Questions (FAQ), Credits. No advertising section. |
| Language | both: English first, DE/EN switch. Claude writes the German, Miril checks it; the About page states his German level honestly. |
| Stack | New Next.js site in `web/` inside this repo. The Python pipeline writes small JSON files that the site reads. |
| Goes live on | Vercel Hobby (free, non-commercial), address like `nrw-air.vercel.app`. Miril signs up and clicks Deploy himself. |
| Effort | full polish, over several sessions |
| Images | free stock photos for city headers; maps and charts made from the data |
| Project folder | `E:\PROJECTS\nrw-air-quality\web` |

## What he already has
- Logo: none
- Photos: none
- Text: real results (test MAE NO2 7.08, PM10 6.07; baselines 11.62 and 8.65), data quality and evaluation reports in `docs/`
- Placeholders (to replace before launch): logo, city header photos, contact links

## Data
- NRW: own model forecast (`src/forecast.py`) and measured history from UBA (2024-01-01 onwards). Weather: Open-Meteo (CC BY 4.0).
- Countries: India, Germany, Netherlands, France, Poland, Italy, UK, USA; 3-5 big cities each (Germany = the NRW stations). Forecast + ranking only, no history. Source: Open-Meteo Air Quality API (CAMS). Must say clearly: model values, not measurements. Credit both CAMS and Open-Meteo.
- Ranking colours follow the official European Air Quality Index bands.

## Inspiration (ideas only, no copied design or text)
- aqicn.org: map on the home page, "find another city", AQI colours (own style and shading)
- UBA Luftdaten: tips page, station pages
- CAMS: forecast plots, reference content

## Route choices
Award: 3D/WebGL = yes (one globe on the home page only) · Motion = bold on home and page transitions, calm on data pages · Concept = (picked inside awwwards)

## Open points
- Which UBA tips are useful for the Tips page (Claude reviews them before writing it)
- Exact city list per country
- GitHub Actions to refresh the JSON files daily (Day 12)

## Concept Card

```
Idea:        The whole site is the sky over the Ruhr, and its colour is tomorrow's forecast.
Metaphor:    weather and sky: clear, haze, smog, wind clearing it
Signature:   drag through tomorrow's 24 hours; a haze shader over the sky thickens and clears
             with the model's real values (webgl.md "Fullscreen scroll-driven shader", driven by
             the hour instead of scroll)
Emotion:     first 3 seconds: a wide calm sky, then you notice it is not quite clean
Motion verb: drift in like haze, clear like wind
Screenshot:  Dortmund at 22:00: the page fogged brown-grey, one huge number in the middle
```

Anchor: Willy Brandt's 1961 campaign line "Der Himmel über der Ruhr muss wieder blau
werden" ("The sky over the Ruhr must turn blue again"). The site answers, hour by hour,
whether it is.

Swap test: put another subject in the sentence ("the sky over a portfolio") and it breaks.
The concept needs air data and the Ruhr. Portability 2.

## Art direction system

### One driver
A single value `haze` (0 = clean, 1 = worst forecast hour of the day) drives everything that
carries the concept: sky colour, shader cloud density, display type width, the sun marker's
glow. It lives as a CSS variable `--haze` on `<html>` and a shader uniform, set only by the
driver module. Idle input: clouds drift slowly on the GSAP ticker, so the sky breathes at rest.

### Palette
| Role | Hex | Source |
|---|---|---|
| ground-clear | #2F6BBE | a clear Ruhr winter sky (white text 5.3:1) |
| ground-smog | #7A7062 | brown-grey industrial haze (white text 4.9:1) |
| ink | #FFFFFF | clouds, always on sky, AA in every haze state |
| muted | rgba(255,255,255,0.82) | secondary text, check AA in both end states |
| line | rgba(255,255,255,0.18) | hairlines |
| accent (sun) | #FFD25A | only the current-hour marker and focus ring |
| curtain (coal) | #161512 | page transitions: a cloud bank of coal dust passes over |

The ground is mixed in OKLab between clear and smog by `--haze`. No purple, no gradient blob:
the sky is near-flat colour plus a noise haze layer.

Data colours are not brand colours: rankings and maps use the official European Air Quality
Index bands (EEA). Exact hex values to be verified against the EEA source before use.

### Type
| Role | Family | Setting |
|---|---|---|
| display | Archivo (Google, variable width 62 to 125) 800 | width axis follows `--haze`: wide and open when clean, condensed when hazy. Tracking -0.04em, leading 0.88 |
| text and UI | Archivo 400 / 500, normal width | body 17 px, leading 1.5; UI 13 px |
| numbers | Archivo, `tabular-nums` | all values, hours, years |

One family, two personalities. Covers German umlauts and every city name in the brief.

Scale (tokens): mega clamp(4rem, 1.2rem + 14vw, 16rem) for the hero number; xl, l, m, body,
s, xs as in typography.md.

### Grid & rhythm
- 12 columns, gutter = outer margin = clamp(16px, 2vw, 32px). Phone: 4 columns.
- Everything hangs from three lines: column 1, column 5, column 9.
- Four-corner frame: NRW Air (top left), nav (top right), current city + hour (bottom left),
  DE/EN switch (bottom right).
- Section spacing moods: tight, normal, airy, full viewport. No two sections in a row share one.

### Shape
Radius 0 everywhere. The only round thing is the sun (current-hour marker).

### Motion language
- Ease: one family, `expo.out` for entries, `sine.inOut` for drift. Big things 0.9 to 1.2 s,
  small things 0.35 to 0.5 s, stagger 40 ms.
- Drift in like haze: elements enter from opacity 0 with a small upward drift and a clip that
  opens like clearing cloud. No blur filters (too slow on phones).
- Primary hovers: the label slides out sideways like cloud pushed by wind and returns from the
  other side (inner span moves). Utility links only change colour.
- Page transition: the coal curtain drifts across from the west (the prevailing wind in NRW),
  the new page clears behind it.
- Reduced motion: no shader, no drift, no smooth scroll. The sky is a flat colour set for the
  current hour; all content visible.

## Composition plan

```
HOME
1 Poster (full viewport, the signature)
  NRW Air                                   Forecast  History  Ranking  More
                    D O R T M U N D
                        43.9  µg/m³ NO2
  [00 ─────────── ☀ ─────────────── 23]  drag the hour
  Dortmund-Eving · tomorrow 22:00                                      DE / EN

2 Data / facts (airy)   1961 quote, left on col 1  |  three real NRW numbers on col 9

3 Full-bleed scene      3D globe = the same sky from space; 8 countries glow by AQI band

4 Index list (normal)   tomorrow's cities, cleanest first; row hover = sky preview colour

5 Footer finale         "Is the sky blue tomorrow?" answer in one huge word + GitHub, contact

HISTORY   Sticky narrative: a 3-year sky diary (one thin vertical stripe per day, coloured by
          that day's haze) pinned on the left; chapters (winters, New Year, the worst days) on
          the right.
RANKING   Race: city bars move to their place as the hour advances, EEA band colours.
CHECK     Asymmetric pair: yesterday's forecast vs measured, chart on cols 1-8, verdict on 9-12.
TIPS      Statement + short list (content from the UBA tips review).
ABOUT & RESEARCH  Statement (why I built it, honest German level) + method in plain words.
FAQ       Index list of questions, answers open in place.
CREDITS   Small print, two columns: data sources, fonts, tools.
404       A perfectly clear sky with nothing in it: "Nothing here. At least the air is clean."
```

## Genericness test
A generic model given "air quality dashboard" lands on: dark background, rounded cards with
AQI gauges, Inter, a blue-purple gradient, a Leaflet map. Changed:
- no cards and no gauges: the page background itself is the data
- Archivo's width axis carries haze, so the type is part of the measurement
- the 1961 Brandt line gives a German, local story instead of a generic hero sentence
- colours sampled from sky and industrial haze, not a brand blue; no purple anywhere
- the globe is the same sky seen from space, not a decorative spinning earth

## Build log
- 2026-12-17: Session 1. Next.js 16 in web/, engine + GL sky shader + haze driver, home page
  (hero with hour slider, Brandt quote, station list, model facts, footer), EN/DE routes.
  Loader removed: it pushed mobile LCP to 6.5 s; the sky is the intro instead. Mobile LCP now
  1.1 s, desktop 0.8 s, CLS 0, no axe serious issues, no overflow.
- Changed palette for AA contrast: clear #285fae, smog #6f665a.

- 2026-12-17: Session 2. Home: sun-path curve fills the right half, stronger cloud drift (idleMotion now true),
  radio and slider focus rings fixed. New page History: sticky sky diary (one canvas, 155 weeks, NO2 left and
  PM10 right), 5 chapters that light their weeks and move the sky (winters, Sundays, New Year, worst days,
  trend). Data: src/export_history.py -> web/src/data/history.json. Mobile LCP 0.9 s, axe 0, idle motion true.
  Diary was 310 DOM cells at first: 33 fps on the throttled phone. Canvas: 46 fps, worst frame 100 ms.
- 2026-12-17: Session 3. Countries export (src/export_countries.py -> web/src/data/countries.json, 23 cities,
  CAMS via Open-Meteo). Ranking page: race of 31 places (8 NRW stations from the own model + 23 CAMS cities),
  rows move to rank per hour, play button, NO2/PM10 toggle, sqrt bar scale. Phone header got a solid strip.
  QA: mobile LCP 1.9 s, 60 fps, axe 0, idle true.

## Open points (next sessions)
- History mobile scroll is 46 fps (home 60): the --haze tween restyles the page on every chapter change. Try fewer animated properties.
- 404 has no lang attribute (axe html-has-lang): needs a designed root not-found.
- OG image missing (audit WARN), Phase 5.
- German copy on History is unchecked by Miril.
- Pages still to build: Check, Tips, About & Research, FAQ, Credits, 404, globe.
- EEA band thresholds and colours in web/src/data/bands.ts are UNVERIFIED (EEA site was down 2026-12-17). Verify, then remove the TODO.
