// Copy for Tips, About, FAQ, Credits and the 404, English and German.
// Numbers come from docs/results_model.md and docs/results_evaluation.md. German text is drafted
// with help; Miril still has to read it (the About page says so honestly).
import type { Lang } from './site';

export const links = {
  uba: 'https://www.umweltbundesamt.de/umwelttipps-fuer-den-alltag/luftqualitaet-feinstaub-so-verhalten-sie-sich-bei',
  ubaApp: 'https://www.umweltbundesamt.de/themen/luft/luftqualitaet/app-luftqualitaet',
  eea: 'https://airindex.eea.europa.eu',
  openMeteo: 'https://open-meteo.com',
  openMeteoTerms: 'https://open-meteo.com/en/terms',
  cc: 'https://creativecommons.org/licenses/by/4.0/',
  cams: 'https://atmosphere.copernicus.eu',
  naturalEarth: 'https://www.naturalearthdata.com',
  uba_data: 'https://luftdaten.umweltbundesamt.de',
  fonts: 'https://fonts.google.com/',
};

type Item = { h: string; b: string };
type Faq = { q: string; a: string };

const en = {
  tips: {
    title: 'Tips',
    description: 'What to do when the air is bad: short tips from the German Environment Agency, in plain words.',
    h1: 'When the sky is hazy',
    lead: 'Seven things you can do on a day with poor air. They come from the German Environment Agency (UBA). There is no reason to panic and no general advice to stay indoors.',
    items: [
      { h: 'Look before you plan', b: 'Check the forecast here, the UBA app “Luftqualität” or the UBA air data portal. Turn on push messages for your home place, so the app warns you for you.' },
      { h: 'Walk instead of jog', b: 'When you breathe hard you take in more air, and more pollutants with it. On a bad day swap the run for a walk, in a park or a forest, away from main roads.' },
      { h: 'Air your rooms, but not in rush hour', b: 'Keep airing even when values are high. Open the windows wide for a few minutes, at a time of day with less traffic outside.' },
      { h: 'Leave the stove off', b: 'In still winter weather, smoke from wood stoves and fireplaces stays in the streets where people live. When the air is already poor, do not light them.' },
      { h: 'Skip the short car trip', b: 'Cold, windless days trap exhaust close to the ground. A short trip by car adds to it, a short trip on foot or by bike does not.' },
      { h: 'Be careful earlier if you are sensitive', b: 'Children, pregnant women, older people and people with asthma or heart problems should take it easier outdoors from the middle level (“moderate”). See a doctor if a cough or short breath does not go away.' },
      { h: 'A HEPA filter can help indoors', b: 'For very sensitive people, or in a flat with heavily polluted air, a HEPA air filter may be worth a look.' },
    ] as Item[],
    sourceHead: 'Where this comes from',
    source: 'Re-worded from the UBA page “Luftqualität und Feinstaub: So verhalten Sie sich bei hoher Belastung” (updated 2 December 2026). Medical advice it is not. The colours on this site follow the European Air Quality Index, not the German LQI that UBA names, so match the advice to the words (“moderate”, “very poor”), not to a colour.',
    sourceLink: 'Read the UBA page (German)',
  },
  about: {
    title: 'About and research',
    description: 'Why NRW Air exists, how the forecast works, how good it is, and what went wrong on the way.',
    h1: 'About this project',
    lead: 'I am Miril Kikani. I built NRW Air to show I can take data from the raw download to a forecast people can read.',
    why: {
      h: 'Why I built it',
      body: [
        'I wanted a data project that answers one real question: what will the air be like tomorrow in the Ruhr area? Everything on this site comes from that question.',
        'I am looking for a working student position or internship in data, anywhere in Germany, hybrid or remote. The code is open on GitHub, so you can check every number you read here.',
      ],
    },
    german: {
      h: 'About my German',
      body: 'My German is at A2 level and I am working towards B1. The German pages of this site were drafted with help, and I am still going through them. The English pages are the reference.',
    },
    method: {
      h: 'How the forecast works',
      steps: [
        { h: '1. Download', b: 'Hourly NO2 and PM10 from 8 stations of the Umweltbundesamt, and hourly weather from Open-Meteo. From 1 January 2024.' },
        { h: '2. Clean and check', b: 'The data goes into a DuckDB database. dbt builds the clean tables and runs 11 tests on them. A quality report lists gaps and odd values.' },
        { h: '3. Train', b: 'A gradient boosting model (scikit-learn) learns from past pollution, weather and the calendar, one model per pollutant.' },
        { h: '4. Forecast', b: 'Every day it forecasts the 24 hours of tomorrow. It only uses measurements that are at least 48 hours old, because that is all that is really known when you forecast tomorrow.' },
      ] as Item[],
    },
    result: {
      h: 'How good is it?',
      body: 'Tested on every hour from 1 December 2025, which the model never saw in training. The model misses NO2 by 7.08 µg/m³ on average and PM10 by 6.07. The simple rule “same as two days earlier” misses by 11.62 and 8.65. That is 39% and 30% better.',
      weak: 'It is weakest on sudden PM10 peaks, such as around New Year. There it forecasts about half of what was measured. The weather in the test is the recorded weather, not a real forecast, so real life will be a bit worse.',
    },
    wrong: {
      h: 'What went wrong',
      items: [
        { h: 'A leak of the future', b: 'My first model used values from 24 hours before. At forecast time those are not known yet. With a 48 hour rule the miss grew from 6.95 to 7.08 for NO2 and from 5.68 to 6.07 for PM10. The honest numbers are the ones on this site.' },
        { h: 'A weather source that was down', b: 'My first choice, the Bright Sky API, returned an error, so the weather comes from Open-Meteo.' },
        { h: 'A loading screen', b: 'I built one. On a throttled phone the page then took 6.5 seconds, so I removed it. The sky is the intro now.' },
      ] as Item[],
    },
    contact: { h: 'Contact', body: 'Write to me on LinkedIn, or look at the code first.', link: 'Open the repository' },
  },
  faq: {
    title: 'Questions',
    description: 'Short answers: where the numbers come from, how far to trust them, and what NO2 and PM10 are.',
    h1: 'Questions',
    lead: 'Press a question to open the answer.',
    items: [
      { q: 'What are NO2 and PM10?', a: 'NO2 is nitrogen dioxide, mostly from traffic and engines. PM10 is fine dust: particles smaller than 10 micrometres, from traffic, heating, industry and the soil. Both are measured in micrograms per cubic metre (µg/m³).' },
      { q: 'Are these measurements?', a: 'For NRW, tomorrow is the model’s forecast and the history is measured by the stations. For the other countries, the numbers are model values from CAMS, not measurements. The pages say which is which.' },
      { q: 'Where does the data come from?', a: 'Air data: Umweltbundesamt, with data from the German state and federal networks. Weather and the world view: Open-Meteo. See the Credits page.' },
      { q: 'How far can I trust the forecast?', a: 'It is a statistical model, not a promise. On average it misses NO2 by 7.08 µg/m³ and PM10 by 6.07. It is weak on sudden PM10 peaks. Use it as a guide, not for health decisions.' },
      { q: 'Why does it only use values 48 hours old?', a: 'When you forecast tomorrow today, yesterday’s late values are not in yet. Using them would be cheating. The model sticks to what is really known.' },
      { q: 'Why is the sky brown?', a: 'The page colour is the data. Deep blue is clean air, warm red-brown is the worst hour of that day for the pollutant you picked. The colour compares an hour with the worst hour of tomorrow, not with a legal limit.' },
      { q: 'Are the colours the official air quality index?', a: 'The limits follow the European Air Quality Index. The exact colours are my own. I could not read the index page itself when I built this, so I matched the limits from summaries.' },
      { q: 'Why only eight stations?', a: 'These are the stations in Dortmund, Essen, Düsseldorf and Köln that this project downloads. The same code could take more.' },
      { q: 'Does the site track me?', a: 'No cookies, no analytics and no adverts. The site only loads its own files.' },
    ] as Faq[],
  },
  credits: {
    title: 'Credits',
    description: 'Data sources, fonts and tools behind NRW Air, with their licences.',
    h1: 'Credits',
    lead: 'This site stands on other people’s work. Thank you.',
    data: 'Data',
    tools: 'Fonts and tools',
    data_items: [
      { name: 'Umweltbundesamt', text: 'Umweltbundesamt mit Daten der Messnetze der Länder und des Bundes. Hourly NO2 and PM10 of the NRW stations. Current-year values are preliminary.', href: links.uba_data },
      { name: 'Open-Meteo', text: 'Weather data by Open-Meteo.com, licence CC BY 4.0. Free for non-commercial use, which this project is.', href: links.openMeteo },
      { name: 'CAMS', text: 'Air quality model values of the other countries: Copernicus Atmosphere Monitoring Service, served through the Open-Meteo Air Quality API. Model values, not measurements.', href: links.cams },
      { name: 'Natural Earth', text: 'The coastlines on the globe come from the Natural Earth 110m land data. Public domain. Credit is not required, but deserved.', href: links.naturalEarth },
      { name: 'European Air Quality Index', text: 'The limits of the bands follow the index of the European Environment Agency. The colours are our own.', href: links.eea },
    ],
    tools_items: [
      { name: 'Google Fonts', text: 'Playfair Display for headlines, Inter for text, DM Mono for menu and buttons, Archivo for numbers. SIL Open Font License, via Google Fonts.', href: links.fonts },
      { name: 'Next.js and React', text: 'The site.' },
      { name: 'GSAP and Lenis', text: 'Motion and smooth scrolling.' },
      { name: 'OGL', text: 'WebGL for the sky and the globe.' },
      { name: 'Python, DuckDB, dbt, scikit-learn', text: 'The pipeline and the model behind the numbers.' },
    ],
    note: 'The quote on the home page is from Willy Brandt’s 1961 election campaign.',
  },
  home: {
    how: {
      h: 'How it works',
      labels: { dirty: 'dirty air ↑', calm: 'calm', windy: 'windy →' },
      steps: [
        { h: 'We measure', b: '8 stations measure the air every hour. Each dot is one real hour at one station. Follow the dots.', tech: 'Python · data from the Umweltbundesamt and Open-Meteo, since January 2024' },
        { h: 'We sort and clean', b: 'The dots line up in a table. Sometimes a station has no value. Those empty dots fall out: {empty} of these {all}.', tech: 'DuckDB · dbt with 11 tests' },
        { h: 'The computer looks for patterns', b: 'Left is calm, right is windy, up is dirty. See it? Wind cleans the air. Calm hours average {calm} µg/m³ of NO2, windy hours {windy}. The model learns many patterns like this one.', tech: 'scikit-learn, gradient boosting · calm: under 5 km/h, windy: 20 km/h or more' },
        { h: 'It forecasts a day', b: 'With the weather, the calendar and older measurements, the model builds 24 columns, one for each hour. Higher means dirtier air.', tech: 'Only measurements that are at least 48 hours old' },
        { h: 'Then we check it', b: 'The white line is what the station really measured. On this day the model was off by {miss} µg/m³ on average. Over the whole test it is {test}.', tech: 'NO2: 39% better than “same as two days earlier” · PM10: 30% better' },
      ],
    },
    hire: {
      h: 'Looking for a working student role or internship in data',
      lead: 'I am Miril Kikani. I like the whole path: finding the data, cleaning it, modelling it, and showing it so people understand it. Anywhere in Germany, hybrid or remote.',
      proof: [
        { h: 'Data engineering', b: 'Python, SQL, DuckDB, dbt with 11 tests.' },
        { h: 'Modelling', b: 'scikit-learn, tested on more than 62,000 hours the model never saw.' },
        { h: 'Honesty', b: 'I found a data leak in my own model, fixed it, and published the worse, true numbers.' },
      ],
      code: 'See the code',
      linkedin: 'Write to me on LinkedIn',
      about: 'How it works',
    },
  },
  notFound: {
    title: 'Nothing here',
    h1: 'Nothing here',
    sub: 'At least the air is clean.',
    home: 'Back to the forecast',
  },
};

const de: typeof en = {
  tips: {
    title: 'Tipps',
    description: 'Was tun, wenn die Luft schlecht ist: kurze Tipps des Umweltbundesamts in einfachen Worten.',
    h1: 'Wenn der Himmel dunstig ist',
    lead: 'Sieben Dinge, die Sie an einem Tag mit schlechter Luft tun können. Sie kommen vom Umweltbundesamt (UBA). Es gibt keinen Grund zur Panik und keinen allgemeinen Rat, drinnen zu bleiben.',
    items: [
      { h: 'Erst schauen, dann planen', b: 'Sehen Sie hier nach, in der UBA-App „Luftqualität“ oder im Luftdatenportal des UBA. Schalten Sie die Push-Meldungen für Ihren Wohnort ein, dann warnt die App Sie selbst.' },
      { h: 'Spazieren statt joggen', b: 'Wer schwer atmet, nimmt mehr Luft und damit mehr Schadstoffe auf. Tauschen Sie an einem schlechten Tag die Laufrunde gegen einen Spaziergang, im Park oder im Wald, weg von großen Straßen.' },
      { h: 'Lüften ja, aber nicht in der Rushhour', b: 'Lüften Sie auch bei hohen Werten weiter. Öffnen Sie die Fenster ein paar Minuten weit, zu einer Zeit mit weniger Verkehr draußen.' },
      { h: 'Den Ofen aus lassen', b: 'Bei windstillem Winterwetter bleibt der Rauch von Kaminöfen in den Wohnstraßen. Ist die Luft schon schlecht, zünden Sie ihn nicht an.' },
      { h: 'Die kurze Autofahrt weglassen', b: 'An kalten, windstillen Tagen bleiben Abgase nah am Boden. Eine kurze Fahrt mit dem Auto macht es schlimmer, zu Fuß oder mit dem Rad nicht.' },
      { h: 'Empfindliche Menschen sind früher vorsichtig', b: 'Kinder, Schwangere, ältere Menschen und Menschen mit Asthma oder Herzproblemen gehen draußen ab der mittleren Stufe („mäßig“) ruhiger vor. Gehen Sie zum Arzt, wenn Husten oder Atemnot bleiben.' },
      { h: 'Ein HEPA-Filter kann drinnen helfen', b: 'Für sehr empfindliche Menschen oder in einer Wohnung mit stark belasteter Luft kann sich ein HEPA-Luftfilter lohnen.' },
    ],
    sourceHead: 'Woher das kommt',
    source: 'Mit eigenen Worten nach der UBA-Seite „Luftqualität und Feinstaub: So verhalten Sie sich bei hoher Belastung“ (Stand 2. Dezember 2026). Ein ärztlicher Rat ist es nicht. Die Farben dieser Seite folgen dem Europäischen Luftqualitätsindex, nicht dem deutschen LQI, den das UBA nennt. Richten Sie sich deshalb nach dem Wort („mäßig“, „sehr schlecht“), nicht nach der Farbe.',
    sourceLink: 'UBA-Seite lesen',
  },
  about: {
    title: 'Über das Projekt und Forschung',
    description: 'Warum es NRW Air gibt, wie die Vorhersage funktioniert, wie gut sie ist und was schiefging.',
    h1: 'Über dieses Projekt',
    lead: 'Ich bin Miril Kikani. Ich habe NRW Air gebaut, um zu zeigen, dass ich Daten vom rohen Download bis zu einer lesbaren Vorhersage bringen kann.',
    why: {
      h: 'Warum ich es gebaut habe',
      body: [
        'Ich wollte ein Datenprojekt, das eine echte Frage beantwortet: Wie wird morgen die Luft im Ruhrgebiet? Alles auf dieser Seite kommt aus dieser Frage.',
        'Ich suche eine Werkstudentenstelle oder ein Praktikum im Bereich Daten, deutschlandweit, hybrid oder remote. Der Code ist auf GitHub offen, Sie können also jede Zahl hier prüfen.',
      ],
    },
    german: {
      h: 'Zu meinem Deutsch',
      body: 'Mein Deutsch ist auf A2-Niveau, ich lerne gerade B1. Die deutschen Seiten wurden mit Hilfe entworfen, und ich gehe sie noch durch. Die englischen Seiten sind die Vorlage.',
    },
    method: {
      h: 'Wie die Vorhersage funktioniert',
      steps: [
        { h: '1. Herunterladen', b: 'Stündliches NO2 und PM10 von 8 Stationen des Umweltbundesamts und stündliches Wetter von Open-Meteo. Ab dem 1. Januar 2024.' },
        { h: '2. Säubern und prüfen', b: 'Die Daten kommen in eine DuckDB-Datenbank. dbt baut die sauberen Tabellen und lässt 11 Tests darüber laufen. Ein Qualitätsbericht listet Lücken und seltsame Werte.' },
        { h: '3. Trainieren', b: 'Ein Gradient-Boosting-Modell (scikit-learn) lernt aus früherer Belastung, Wetter und Kalender, ein Modell pro Schadstoff.' },
        { h: '4. Vorhersagen', b: 'Jeden Tag sagt es die 24 Stunden von morgen voraus. Es nutzt nur Messwerte, die mindestens 48 Stunden alt sind, weil nur das beim Vorhersagen von morgen wirklich bekannt ist.' },
      ],
    },
    result: {
      h: 'Wie gut ist es?',
      body: 'Getestet an jeder Stunde ab dem 1. Dezember 2025, die das Modell im Training nie gesehen hat. Das Modell liegt bei NO2 im Mittel 7,08 µg/m³ daneben, bei PM10 6,07. Die einfache Regel „wie vor zwei Tagen“ liegt 11,62 und 8,65 daneben. Das ist 39 % und 30 % besser.',
      weak: 'Am schwächsten ist es bei plötzlichen PM10-Spitzen, etwa rund um Silvester. Dort sagt es etwa die Hälfte des gemessenen Werts voraus. Im Test ist das Wetter das gemessene Wetter, keine echte Vorhersage, in der Wirklichkeit wird es also etwas schlechter sein.',
    },
    wrong: {
      h: 'Was schiefging',
      items: [
        { h: 'Ein Blick in die Zukunft', b: 'Mein erstes Modell nutzte Werte von vor 24 Stunden. Beim Vorhersagen sind sie noch nicht bekannt. Mit der 48-Stunden-Regel stieg der Fehler bei NO2 von 6,95 auf 7,08 und bei PM10 von 5,68 auf 6,07. Die ehrlichen Zahlen sind die auf dieser Seite.' },
        { h: 'Eine Wetterquelle fiel aus', b: 'Meine erste Wahl, die Bright-Sky-API, gab einen Fehler zurück. Das Wetter kommt deshalb von Open-Meteo.' },
        { h: 'Ein Ladebildschirm', b: 'Ich habe einen gebaut. Auf einem gedrosselten Handy dauerte die Seite dann 6,5 Sekunden, also habe ich ihn entfernt. Jetzt ist der Himmel das Intro.' },
      ],
    },
    contact: { h: 'Kontakt', body: 'Schreiben Sie mir auf LinkedIn, oder sehen Sie sich zuerst den Code an.', link: 'Repository öffnen' },
  },
  faq: {
    title: 'Fragen',
    description: 'Kurze Antworten: woher die Zahlen kommen, wie weit man ihnen trauen kann und was NO2 und PM10 sind.',
    h1: 'Fragen',
    lead: 'Drücken Sie auf eine Frage, dann öffnet sich die Antwort.',
    items: [
      { q: 'Was sind NO2 und PM10?', a: 'NO2 ist Stickstoffdioxid, vor allem aus Verkehr und Motoren. PM10 ist Feinstaub: Teilchen kleiner als 10 Mikrometer, aus Verkehr, Heizungen, Industrie und Boden. Beide werden in Mikrogramm pro Kubikmeter (µg/m³) gemessen.' },
      { q: 'Sind das Messwerte?', a: 'Für NRW ist morgen die Vorhersage des Modells, und der Verlauf wurde von den Stationen gemessen. Bei den anderen Ländern sind es Modellwerte von CAMS, keine Messwerte. Die Seiten sagen jeweils, was was ist.' },
      { q: 'Woher kommen die Daten?', a: 'Luftdaten: Umweltbundesamt, mit Daten der Messnetze der Länder und des Bundes. Wetter und Weltansicht: Open-Meteo. Siehe die Seite Quellen.' },
      { q: 'Wie weit kann ich der Vorhersage trauen?', a: 'Sie ist ein statistisches Modell, kein Versprechen. Im Mittel liegt sie bei NO2 7,08 µg/m³ daneben und bei PM10 6,07. Bei plötzlichen PM10-Spitzen ist sie schwach. Nutzen Sie sie als Orientierung, nicht für Gesundheitsentscheidungen.' },
      { q: 'Warum nutzt es nur 48 Stunden alte Werte?', a: 'Wer heute morgen vorhersagt, hat die späten Werte von gestern noch nicht. Sie zu nutzen wäre geschummelt. Das Modell bleibt bei dem, was wirklich bekannt ist.' },
      { q: 'Warum ist der Himmel braun?', a: 'Die Seitenfarbe sind die Daten. Dunkelblau ist saubere Luft, warmes Rotbraun ist die schlechteste Stunde des Tages für den gewählten Schadstoff. Die Farbe vergleicht eine Stunde mit der schlechtesten Stunde von morgen, nicht mit einem Grenzwert.' },
      { q: 'Sind die Farben der offizielle Luftqualitätsindex?', a: 'Die Grenzen folgen dem Europäischen Luftqualitätsindex. Die genauen Farben sind meine eigenen. Die Indexseite selbst konnte ich beim Bauen nicht lesen, deshalb habe ich die Grenzen aus Zusammenfassungen übernommen.' },
      { q: 'Warum nur acht Stationen?', a: 'Das sind die Stationen in Dortmund, Essen, Düsseldorf und Köln, die dieses Projekt herunterlädt. Derselbe Code könnte mehr verarbeiten.' },
      { q: 'Verfolgt mich die Seite?', a: 'Keine Cookies, keine Analyse und keine Werbung. Die Seite lädt nur ihre eigenen Dateien.' },
    ],
  },
  credits: {
    title: 'Quellen',
    description: 'Datenquellen, Schriften und Werkzeuge hinter NRW Air, mit ihren Lizenzen.',
    h1: 'Quellen',
    lead: 'Diese Seite steht auf der Arbeit anderer. Danke.',
    data: 'Daten',
    tools: 'Schriften und Werkzeuge',
    data_items: [
      { name: 'Umweltbundesamt', text: 'Umweltbundesamt mit Daten der Messnetze der Länder und des Bundes. Stündliches NO2 und PM10 der Stationen in NRW. Werte des laufenden Jahres sind vorläufig.', href: links.uba_data },
      { name: 'Open-Meteo', text: 'Wetterdaten von Open-Meteo.com, Lizenz CC BY 4.0. Kostenlos für nicht-kommerzielle Nutzung, was dieses Projekt ist.', href: links.openMeteo },
      { name: 'CAMS', text: 'Luftqualitäts-Modellwerte der anderen Länder: Copernicus Atmosphere Monitoring Service, geliefert über die Open-Meteo Air Quality API. Modellwerte, keine Messwerte.', href: links.cams },
      { name: 'Natural Earth', text: 'Die Küstenlinien auf dem Globus stammen aus den Natural-Earth-Landdaten 110m. Gemeinfrei. Eine Nennung ist nicht nötig, aber verdient.', href: links.naturalEarth },
      { name: 'Europäischer Luftqualitätsindex', text: 'Die Grenzen der Stufen folgen dem Index der Europäischen Umweltagentur. Die Farben sind unsere eigenen.', href: links.eea },
    ],
    tools_items: [
      { name: 'Google Fonts', text: 'Playfair Display für Überschriften, Inter für Text, DM Mono für Menü und Buttons, Archivo für Zahlen. SIL Open Font License, über Google Fonts.', href: links.fonts },
      { name: 'Next.js und React', text: 'Die Seite.' },
      { name: 'GSAP und Lenis', text: 'Bewegung und weiches Scrollen.' },
      { name: 'OGL', text: 'WebGL für Himmel und Globus.' },
      { name: 'Python, DuckDB, dbt, scikit-learn', text: 'Die Pipeline und das Modell hinter den Zahlen.' },
    ],
    note: 'Das Zitat auf der Startseite stammt aus Willy Brandts Wahlkampf 1961.',
  },
  home: {
    how: {
      h: 'So funktioniert es',
      labels: { dirty: 'schmutzige Luft ↑', calm: 'windstill', windy: 'windig →' },
      steps: [
        { h: 'Wir messen', b: '8 Stationen messen jede Stunde die Luft. Jeder Punkt ist eine echte Stunde an einer Station. Folge den Punkten.', tech: 'Python · Daten vom Umweltbundesamt und von Open-Meteo, seit Januar 2024' },
        { h: 'Wir sortieren und säubern', b: 'Die Punkte stellen sich in einer Tabelle auf. Manchmal fehlt ein Wert. Diese leeren Punkte fallen heraus: {empty} von diesen {all}.', tech: 'DuckDB · dbt mit 11 Tests' },
        { h: 'Der Computer sucht Muster', b: 'Links ist es windstill, rechts windig, oben ist die Luft schmutzig. Siehst du es? Wind macht die Luft sauber. In ruhigen Stunden sind es im Mittel {calm} µg/m³ NO2, in windigen {windy}. Das Modell lernt viele solche Muster.', tech: 'scikit-learn, Gradient Boosting · windstill: unter 5 km/h, windig: ab 20 km/h' },
        { h: 'Es sagt einen Tag voraus', b: 'Aus Wetter, Kalender und älteren Messwerten baut das Modell 24 Säulen, eine pro Stunde. Höher heißt: schmutzigere Luft.', tech: 'Nur Messwerte, die mindestens 48 Stunden alt sind' },
        { h: 'Dann prüfen wir es', b: 'Die weiße Linie ist, was die Station wirklich gemessen hat. An diesem Tag lag das Modell im Mittel {miss} µg/m³ daneben. Im ganzen Test sind es {test}.', tech: 'NO2: 39 % besser als „wie vor zwei Tagen“ · PM10: 30 % besser' },
      ],
    },
    hire: {
      h: 'Auf der Suche nach einer Werkstudentenstelle oder einem Praktikum im Bereich Daten',
      lead: 'Ich bin Miril Kikani. Mich interessiert der ganze Weg: Daten finden, säubern, modellieren und so zeigen, dass man sie versteht. Deutschlandweit, hybrid oder remote.',
      proof: [
        { h: 'Data Engineering', b: 'Python, SQL, DuckDB, dbt mit 11 Tests.' },
        { h: 'Modellierung', b: 'scikit-learn, getestet an mehr als 62.000 Stunden, die das Modell nie gesehen hat.' },
        { h: 'Ehrlichkeit', b: 'Ich habe ein Datenleck im eigenen Modell gefunden, behoben und die schlechteren, wahren Zahlen veröffentlicht.' },
      ],
      code: 'Code ansehen',
      linkedin: 'Schreiben Sie mir auf LinkedIn',
      about: 'So funktioniert es',
    },
  },
  notFound: {
    title: 'Hier ist nichts',
    h1: 'Hier ist nichts',
    sub: 'Wenigstens ist die Luft sauber.',
    home: 'Zurück zur Vorhersage',
  },
};

export const pages = { en, de } as const;
export const pageCopy = (lang: Lang) => pages[lang];
