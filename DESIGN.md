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
| Language | both: English first, DE/EN switch. German is drafted with help, Miril checks it; the About page states his German level honestly. |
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
- Which UBA tips are useful for the Tips page (review them before writing it)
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
s, xs as in typography.md. Page titles (h1) use --t-title: 36 px phone to 64 px desktop. Section headings use --t-l (max 48 px),
so a chapter is never bigger than its page title. Only the hero number and the pipeline layers stay huge.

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
- Primary hovers: a sun-coloured line draws in under the label from the left and leaves to the right; fills rise from the bottom. Nothing slides sideways (judged old on 2026-12-23).
- Page transition: tomorrow as a bar chart. 24 bars, one per hour, coloured by the NRW mean NO2 forecast (clear to smog, darkened), rise
  from the ground one after the other and lift away upward. The coal curtain colour is now only mixed into the bars.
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
- 2026-12-23: Session 4. EEA limits in bands.ts now match two search summaries (the EEA page was still 503); the
  colours stay our own, and the Ranking legend says so ("our own colours"). Home: globe section after the station
  list (components/Globe.tsx, data/globe.ts). One fragment shader draws the sphere; 8 countries glow in their band
  colour for the chosen hour (Germany = own model, 7 others = mean of their CAMS cities). Turns on the GSAP ticker
  (one turn per minute), pauses off screen. No WebGL / reduced motion / Save-Data: still SVG globe. The text list
  next to it always shows country, value and band. QA: phone 59-60 fps, LCP 1.2-1.5 s, axe 0 serious, no overflow.
  Bug found: OGL 1.0.11 silently skips array uniforms passed as typed arrays; use plain arrays.
  Coastlines (same day, after Miril's OK): Natural Earth 110m land (public domain, 138 KB GeoJSON, downloaded once
  to the scratchpad, not kept in the repo) -> web/public/land-mask.png (1024x512, 44 KB, made with Pillow). The shader
  samples it by lat/lon. Phone 58 fps, LCP 1.7 s, axe 0 serious. The still SVG fallback has no continents.
  Check page ("How good was the forecast?"): src/export_check.py -> web/src/data/check.json (31 KB, last 7 days with
  measurements, 2026-12-10 to 2026-12-16, all after the training period). Backtest = the same model and features as
  the real forecast, using only measured values from before the day; weather is the recorded weather, not a forecast,
  so it is a little kind (the page says so). 7-day mean miss about 4.5 NO2 and 3.9 PM10 against the test-period 7.08
  and 6.07: quiet winter days are easier (the page says so too). components/CheckChart.tsx: day, station, pollutant,
  hour slider; white line = measured, dashed sun line = forecast, band = the miss; stats and a verdict line. Nav now
  has 5 items; below 480 px the header font is 13 px so it fits 390 px. QA: phone 60 fps, LCP 1.0-1.6 s, axe 0.
  Bug found: a table inside .sr-only ignores the 1 px width and made the page 621 px wide on a 390 px phone (the
  QA script's overflow check missed it because the layout viewport grew). Wrap tables in a div.sr-only. Measured
  scrollWidth = clientWidth = 390 on /en, /de, history, ranking, check afterwards.
  Checker notes: "skipLinkFirst false" on /de is a false alarm (it looks for the English word "skip"); "stuck: true"
  on home is three inputs with the same label, not a keyboard trap. Home phone fps in --crawl was 36 (load noise);
  solo runs: 60 fps, LCP 1.4-1.7 s.

- 2026-12-23: Session 5. UBA tips page read in full (updated 2 Dec 2026) and re-worded into 7 tips; Tips, About &
  Research, Questions (FAQ, details elements + FAQPage JSON-LD), Credits (Natural Earth, Open-Meteo, CAMS, UBA, EEA,
  Archivo, tools). All copy in web/src/data/pages.ts. Designed 404 = app/global-not-found.tsx (experimental flag
  `globalNotFound` in next.config.ts), has html lang="en" and a German line. OG image = app/[lang]/opengraph-image.tsx
  (sky gradient, Brandt line, sun). Nav has About; footer links Tips, About, Questions, Credits. QA (Edge, 390 and 1440):
  axe 0 findings on 11 pages, no horizontal overflow, 404 has lang. Bugs found: data-split on a <p> adds aria-label
  (axe serious) so the home answer paragraph now uses data-reveal; two landmarks with the same name (section
  aria-label equal to the h1); 404 headline at mega size overflowed a phone; six nav items wrapped "NRW Air" on 390 px.
  Playwright's own Chromium is not installed here: the QA script uses channel 'msedge'.

- 2026-12-23: Session 5 follow-ups after Miril's review of the live site. About copy: working student or internship,
  anywhere in Germany, hybrid or remote; the "tell me if you find a mistake" line is gone; new professional footer line.
  Scroll bug: scroll is switched off during a page transition and only came back when the new page mounted; a slow or
  failed fetch left it frozen with links ignored. Now enter() restores scroll in a finally block and a 5 s watchdog
  uncovers the old page. Not reproducible locally (wheel to the end on 6 routes, back button, fast clicks all fine).
  Home hero opens on tomorrow's highest NO2 reading (that is why Dortmund); city chips and a remembered choice
  (localStorage, this device only) now sit under the number, with a line that says why.
  Stale data: forecast.json on the live site still says Friday 18 December. Needs the daily refresh (Day 12).

- 2026-12-23: Session 6, recruiter focus. References looked at: Dribbble (stacked index tabs), Awwwards data visualisation
  list. Home: components/Pipeline.tsx = five full-width layers of air, smog to clear, that stick and stack (CSS sticky);
  hire section with LinkedIn, code and method buttons; byline with "open to" link in the hero; hero re-laid so the hour
  slider is on the first screen at 1440x900, 1366x680 and 390x844. Header steps aside on scroll down, returns on scroll up.
  Bugs found: a #hash jump fires popstate, and the engine tore the page down without rebuilding it (hidden text, dead
  links; also hit the skip link): now ignored when the path is unchanged. One haze tween per layer cost the throttled
  phone its frame rate (16 fps): the sky now changes once, behind the layers (46 fps, same as the rest of the page).
  QA: axe 0 serious on 14 pages x 2 sizes, no overflow, no clipped headings at 390 and 320 px.

- 2026-12-23: Daily refresh. .github/workflows/daily-refresh.yml runs the pipeline twice each morning and force-pushes
  main + the 4 data JSON files to the branch "live" (Vercel production branch). It never touches main. A push to main
  only republishes with the newest data from live. src/check_web_data.py is the gate: wrong day, missing stations,
  empty hours, wrong units, missing cities or old measurements stop the job and the site keeps its last data.
  Site text no longer has fixed end dates (history lead, partial year, year list); the hero says Tomorrow, Today or
  Last forecast from the visitor's clock. Exports handle 23 and 25 hour days. "15 tests" was wrong: dbt runs 11 tests
  (15 counts the 4 models). Vercel Hobby blocks commits by other authors on private repos, so the repo must be public.

- 2026-12-23: Type and transition, after Miril's review. Page titles were 10vw (up to 176 px) and the hire heading up to 120 px:
  now --t-title and --t-l. Chapter headings on History went down too, or they would be bigger than the title. Page heads are
  shorter (46svh), so the data shows on the first screen. New 24-bar page transition (see Motion language). Real address in
  site.ts: nrw-air-quality.vercel.app; the old placeholder was a 404 and sat in every canonical link. Header menu was cut off
  at 320 px, it now wraps. QA: 8 pages x 2 languages x 3 widths, axe 0 serious, transitions, language switch, back, reduced motion.

- 2026-12-24: Session 8, three playable ideas approved by Miril and built. One object carries them: the dot.
  A) Hero: components/AirDots.tsx, one dark dot per 0.1 µg in a cubic metre of air (more per dot on very dirty days), the pointer
  blows them away, "Play the day" runs the hours. Dark, so white text only gains contrast.
  B) How it works: components/HowItWorks.tsx replaces Pipeline.tsx (five layers) and sits right after the quote. 640 real
  station-hours (src/export_story.py -> story.json, run by hand, not daily) go from stations to table to wind pattern to
  forecast to check. Scroll position alone sets every dot, so it also runs backwards. The technical facts are the small line per
  step. The day in steps 4 and 5 comes from check.json (biggest swing of the last 7 days), so it changes daily.
  C) Check page: components/BeatModel.tsx, draw a forecast and compare with the model. Mouse, finger or keyboard.
  Reduced motion: dots stand still, the story jumps from picture to picture. Without JavaScript the five steps are a plain list.
  QA: home and check, EN/DE, 1440, 390 and 320 px: axe 0 serious, no overflow. Simulated phone (4x slower CPU): hero 60 fps,
  story 43 to 52 fps (33 before the dot colours were computed once), LCP 1.3 to 1.8 s, layout shift 0.

- 2026-12-25: Session 9, design polish. Look only: no data, number, text or logic changed (visible text of all 16 pages compared
  before and after). Spacing is a 4 px scale with fixed steps (--u, --gutter, --sec in tokens.css), no fluid values. Weight 800 only
  for the city and the big number, 600 for the rest. Page titles all start at the same height. Hover 0.2 s, one curve.
  Hero: softer dots (none hidden, each one is a real 0.1 µg), play button in line with the hour track, slider visible at 1366x680.
  Station list: the invisible colour swatch is now a bar of the same value (0 = clean, full = tomorrow's worst hour).
  Ranking: thinner bars, full station names on phones. Globe: sharp dots, small halo. Game box uses --c-night like How it works.
  QA: 8 pages x 2 languages x 1440 and 390, plus 320, 820 and 1366 for key pages: axe 0 serious, no overflow, no cut-off names.

## Open points (next sessions)
- Known lint error: set-state-in-effect in RankingRace.tsx:50 (older code, works).
- Miril reads the new German copy: Tips, About, FAQ, Credits, 404 (pages.ts), plus Globe, Check, band names.
- Still SVG globe (no WebGL / reduced motion) has no continents; could draw the land mask outline once in SVG.
- History mobile scroll is 46 fps (home 60): the --haze tween restyles the page on every chapter change. Try fewer animated properties.
- German copy on History is unchecked by Miril.
- German band names ("Mäßig", "Befriedigend") and the new Check/Globe German copy are unchecked by Miril.
- EEA colours in web/src/data/bands.ts are UNVERIFIED (limits match two summaries; the EEA page itself was 503 on 2026-12-17 and 2026-12-22). Read the page when it is back, swap in its colours.
