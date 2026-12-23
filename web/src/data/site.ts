// All copy in one place, English and German. Numbers come from the project's real results.
export const langs = ['en', 'de'] as const;
export type Lang = (typeof langs)[number];
export const isLang = (v: string): v is Lang => (langs as readonly string[]).includes(v);

export const site = {
  name: 'NRW Air',
  url: 'https://nrw-air.vercel.app', // placeholder until Vercel gives the real address
  github: 'https://github.com/mirilkikani/nrw-air-quality',
};

export const copy = {
  en: {
    title: 'NRW Air: tomorrow’s air over the Ruhr',
    description:
      'Hour-by-hour NO2 and PM10 forecast for eight stations in North Rhine-Westphalia, from a model trained on three years of measurements.',
    skip: 'Skip to content',
    nav: { forecast: 'Forecast', history: 'History', ranking: 'Ranking', check: 'Check', about: 'About' },
    langSwitch: 'Deutsch',
    hero: {
      label: 'Tomorrow',
      station: 'Station',
      pollutant: 'Pollutant',
      hour: 'Hour',
      unit: 'µg/m³',
      sliderHint: 'Drag the sun through tomorrow',
      cityLabel: 'Choose a city',
      worst: 'Opening on tomorrow’s highest NO2 reading in NRW. Choose your city:',
      chosen: 'Your city, remembered on this device:',
      relative: 'Sky colour: this hour compared with tomorrow’s worst hour for this pollutant.',
      noData: 'This station does not measure PM10.',
    },
    quote: {
      text: 'The sky over the Ruhr must turn blue again.',
      original: '„Der Himmel über der Ruhr muss wieder blau werden.“',
      source: 'Willy Brandt, election campaign, 1961',
      answer:
        'Sixty-five years later, this site checks it every hour. A model trained on three years of measurements from eight stations forecasts tomorrow, one hour at a time.',
    },
    list: {
      heading: 'Tomorrow, cleanest first',
      average: 'daily average',
      peak: 'peak at',
    },
    globe: {
      heading: 'And the rest of the world?',
      lead: 'The same hour in 8 countries. Germany is this project’s own forecast; the others are CAMS model values, not measurements. Each glow takes the colour of the country’s average.',
      alt: 'A turning globe. Eight countries glow in the colour of their air quality band.',
      pollutant: 'Pollutant',
      hour: 'Hour',
      unit: 'µg/m³',
      noData: 'no data',
      all: 'See all 31 places',
    },
    model: {
      heading: 'How good is the forecast?',
      body: 'Tested on every hour from 1 December 2025: the model misses NO2 by 7.08 µg/m³ on average and PM10 by 6.07. Repeating the value from two days earlier misses by 11.62 and 8.65.',
      weak: 'Its weak spot: sudden PM10 peaks. On the worst days it forecast about half of what was measured.',
    },
    history: {
      title: 'History',
      description:
        'Three years of NO2 and PM10 in North Rhine-Westphalia as a sky diary: one row per week, coloured by how hazy the air was.',
      h1: 'Three years of sky',
      lead: 'Every row is one week of air over NRW, from January 2024 to December 2026. Light rows are clean weeks. Dark brown rows are hazy ones.',
      diaryLabel: 'Sky diary, one row per week. Left column NO2, right column PM10.',
      no2: 'NO2',
      pm10: 'PM10',
      unit: 'µg/m³',
      method:
        'City average: the mean of all stations that measure the pollutant. Days with fewer than 150 hourly values are left out. German time.',
      winter: {
        h: 'Winters weigh more.',
        body: 'Stable, cold air keeps exhaust near the ground. The rows for December to February are the darkest.',
        a: 'Dec to Feb',
        b: 'Jun to Aug',
      },
      sunday: {
        h: 'Sundays are cleaner.',
        body: 'Traffic is the main source of NO2 in cities, and on Sundays there is less of it.',
        a: 'Mon to Fri',
        b: 'Sunday',
      },
      newYear: {
        h: 'The year starts with a cloud.',
        body: 'PM10 in the first hour of the year, average of the stations. A normal hour is about {mean}. Within a few hours the air is back to normal.',
      },
      worst: {
        h: 'The worst days.',
        no2: 'Highest NO2 days',
        pm10: 'Highest PM10 days',
        body: 'Daily averages across all stations. The rows with these days are lit.',
      },
      trend: {
        h: 'Is it getting bluer?',
        body: 'Not clearly. Three years are too short to call a trend, and the weather moves these numbers more than any year-to-year change.',
        partial: 'until 16 December',
        label: 'NO2 yearly average',
      },
    },
    ranking: {
      title: 'Ranking',
      description:
        'Tomorrow’s NO2 and PM10 in 31 places in 8 countries, hour by hour, ranked from cleanest to most polluted.',
      h1: 'Who breathes best tomorrow?',
      lead: 'Press play and watch the places change position through tomorrow, hour by hour. Cleanest air on top.',
      pollutant: 'Pollutant',
      hour: 'Hour',
      play: 'Play',
      pause: 'Pause',
      unit: 'µg/m³',
      legend: 'Limits after the European Air Quality Index (our own colours)',
      bands: ['Good', 'Fair', 'Moderate', 'Poor', 'Very poor', 'Extremely poor'],
      scale: 'Bar length uses a square-root scale, so small values stay visible next to big ones.',
      own: 'own model',
      cams: 'CAMS model',
      source:
        'Germany: forecast from this project’s own model for 8 NRW stations. Other countries: CAMS model values via Open-Meteo, not measurements. Model values for a city can differ from a street-level station.',
      rankLabel: 'Ranking at',
    },
    check: {
      title: 'Forecast check',
      description:
        'How close was the forecast? The model’s NO2 and PM10 forecast for the last 7 days, hour by hour, next to what the stations measured.',
      h1: 'How good was the forecast?',
      lead: 'Pick a recent day. The model forecast it using only measurements at least 48 hours old. The white line is what the station measured.',
      day: 'Day',
      station: 'Station',
      pollutant: 'Pollutant',
      hour: 'Hour',
      unit: 'µg/m³',
      forecast: 'Forecast',
      measured: 'Measured',
      off: 'Off by',
      noData: 'No measurement for this hour.',
      noStationData: 'This station does not measure PM10.',
      thisStation: 'This station, this day',
      allStations: 'All stations, this day',
      sevenDays: 'All stations, 7 days',
      testPeriod: 'Whole test period since 1 December 2025',
      better: 'On this day the model was closer than its usual miss of {x} µg/m³.',
      worse: 'On this day the model missed by more than its usual {x} µg/m³.',
      tableCaption: 'Forecast and measured values by hour',
      note: 'These 7 days are after the training period. The check uses the recorded weather of that day, not a weather forecast, so it is a little kinder than real life. Quiet winter days are also easier than average.',
    },
    footer: {
      built: 'Designed and built by Miril Kikani. A data analytics project, from raw measurements to tomorrow’s forecast.',
      code: 'Code on GitHub',
      credits:
        'Air data: Umweltbundesamt, with data from the German state and federal networks. Weather: Open-Meteo.com (CC BY 4.0).',
    },
  },
  de: {
    title: 'NRW Air: die Luft von morgen über der Ruhr',
    description:
      'Stündliche Vorhersage für NO2 und PM10 an acht Stationen in Nordrhein-Westfalen, von einem Modell, das mit drei Jahren Messdaten trainiert wurde.',
    skip: 'Zum Inhalt springen',
    nav: { forecast: 'Vorhersage', history: 'Verlauf', ranking: 'Ranking', check: 'Check', about: 'Über' },
    langSwitch: 'English',
    hero: {
      label: 'Morgen',
      station: 'Station',
      pollutant: 'Schadstoff',
      hour: 'Stunde',
      unit: 'µg/m³',
      sliderHint: 'Zieh die Sonne durch den morgigen Tag',
      cityLabel: 'Stadt wählen',
      worst: 'Du siehst den höchsten NO2-Wert von morgen in NRW. Wähl deine Stadt:',
      chosen: 'Deine Stadt, auf diesem Gerät gemerkt:',
      relative: 'Himmelsfarbe: diese Stunde im Vergleich zur schlechtesten Stunde morgen für diesen Schadstoff.',
      noData: 'Diese Station misst kein PM10.',
    },
    quote: {
      text: 'Der Himmel über der Ruhr muss wieder blau werden.',
      original: '“The sky over the Ruhr must turn blue again.”',
      source: 'Willy Brandt, Wahlkampf 1961',
      answer:
        'Fünfundsechzig Jahre später prüft diese Seite das jede Stunde. Ein Modell, trainiert mit drei Jahren Messdaten von acht Stationen, sagt den morgigen Tag Stunde für Stunde voraus.',
    },
    list: {
      heading: 'Morgen, die sauberste Station zuerst',
      average: 'Tagesmittel',
      peak: 'Spitze um',
    },
    globe: {
      heading: 'Und der Rest der Welt?',
      lead: 'Dieselbe Stunde in 8 Ländern. Deutschland ist die eigene Vorhersage dieses Projekts; die anderen sind CAMS-Modellwerte, keine Messungen. Jedes Leuchten nimmt die Farbe des Landesmittels an.',
      alt: 'Ein sich drehender Globus. Acht Länder leuchten in der Farbe ihrer Luftqualitätsstufe.',
      pollutant: 'Schadstoff',
      hour: 'Stunde',
      unit: 'µg/m³',
      noData: 'keine Daten',
      all: 'Alle 31 Orte ansehen',
    },
    model: {
      heading: 'Wie gut ist die Vorhersage?',
      body: 'Getestet an jeder Stunde ab dem 1. Dezember 2025: Das Modell liegt bei NO2 im Mittel 7,08 µg/m³ daneben, bei PM10 6,07. Der Wert von vor zwei Tagen liegt 11,62 und 8,65 daneben.',
      weak: 'Die Schwäche: plötzliche PM10-Spitzen. An den schlimmsten Tagen sagte es etwa die Hälfte des gemessenen Werts voraus.',
    },
    history: {
      title: 'Verlauf',
      description:
        'Drei Jahre NO2 und PM10 in Nordrhein-Westfalen als Himmelstagebuch: eine Zeile pro Woche, gefärbt nach der Luftqualität.',
      h1: 'Drei Jahre Himmel',
      lead: 'Jede Zeile ist eine Woche Luft über NRW, von Januar 2024 bis Dezember 2026. Helle Zeilen sind saubere Wochen. Dunkelbraune Zeilen sind dunstige.',
      diaryLabel: 'Himmelstagebuch, eine Zeile pro Woche. Linke Spalte NO2, rechte Spalte PM10.',
      no2: 'NO2',
      pm10: 'PM10',
      unit: 'µg/m³',
      method:
        'Stadtmittel: der Mittelwert aller Stationen, die den Schadstoff messen. Tage mit weniger als 150 Stundenwerten sind nicht enthalten. Deutsche Zeit.',
      winter: {
        h: 'Winter wiegen schwerer.',
        body: 'Stabile, kalte Luft hält Abgase nahe am Boden. Die Zeilen von Dezember bis Februar sind die dunkelsten.',
        a: 'Dez bis Feb',
        b: 'Jun bis Aug',
      },
      sunday: {
        h: 'Sonntage sind sauberer.',
        body: 'Verkehr ist die Hauptquelle für NO2 in Städten, und sonntags gibt es davon weniger.',
        a: 'Mo bis Fr',
        b: 'Sonntag',
      },
      newYear: {
        h: 'Das Jahr beginnt mit einer Wolke.',
        body: 'PM10 in der ersten Stunde des Jahres, Mittel der Stationen. Eine normale Stunde liegt bei etwa {mean}. Nach wenigen Stunden ist die Luft wieder normal.',
      },
      worst: {
        h: 'Die schlimmsten Tage.',
        no2: 'Tage mit dem höchsten NO2',
        pm10: 'Tage mit dem höchsten PM10',
        body: 'Tagesmittel über alle Stationen. Die Zeilen dieser Tage leuchten.',
      },
      trend: {
        h: 'Wird es blauer?',
        body: 'Nicht klar erkennbar. Drei Jahre sind zu kurz für einen Trend, und das Wetter bewegt diese Zahlen stärker als jede Veränderung von Jahr zu Jahr.',
        partial: 'bis 16. Dezember',
        label: 'NO2 im Jahresmittel',
      },
    },
    ranking: {
      title: 'Ranking',
      description:
        'NO2 und PM10 morgen an 31 Orten in 8 Ländern, Stunde für Stunde, von sauber bis stark belastet.',
      h1: 'Wer atmet morgen am besten?',
      lead: 'Drück auf Start und sieh zu, wie die Orte im Lauf des morgigen Tages die Plätze tauschen. Die sauberste Luft steht oben.',
      pollutant: 'Schadstoff',
      hour: 'Stunde',
      play: 'Start',
      pause: 'Pause',
      unit: 'µg/m³',
      legend: 'Grenzen nach dem Europäischen Luftqualitätsindex (eigene Farben)',
      bands: ['Gut', 'Mäßig', 'Befriedigend', 'Schlecht', 'Sehr schlecht', 'Extrem schlecht'],
      scale: 'Die Balkenlänge nutzt eine Wurzelskala, damit kleine Werte neben großen sichtbar bleiben.',
      own: 'eigenes Modell',
      cams: 'CAMS-Modell',
      source:
        'Deutschland: Vorhersage des eigenen Modells für 8 Stationen in NRW. Andere Länder: CAMS-Modellwerte über Open-Meteo, keine Messwerte. Modellwerte für eine Stadt können von einer Straßenstation abweichen.',
      rankLabel: 'Rangliste um',
    },
    check: {
      title: 'Vorhersage-Check',
      description:
        'Wie nah lag die Vorhersage? Die NO2- und PM10-Vorhersage des Modells für die letzten 7 Tage, Stunde für Stunde, neben dem, was die Stationen gemessen haben.',
      h1: 'Wie gut war die Vorhersage?',
      lead: 'Wähl einen der letzten Tage. Das Modell hat ihn nur mit Messwerten vorhergesagt, die mindestens 48 Stunden alt waren. Die weiße Linie ist, was die Station gemessen hat.',
      day: 'Tag',
      station: 'Station',
      pollutant: 'Schadstoff',
      hour: 'Stunde',
      unit: 'µg/m³',
      forecast: 'Vorhersage',
      measured: 'Gemessen',
      off: 'Abweichung',
      noData: 'Für diese Stunde gibt es keine Messung.',
      noStationData: 'Diese Station misst kein PM10.',
      thisStation: 'Diese Station, dieser Tag',
      allStations: 'Alle Stationen, dieser Tag',
      sevenDays: 'Alle Stationen, 7 Tage',
      testPeriod: 'Gesamter Testzeitraum seit 1. Dezember 2025',
      better: 'An diesem Tag lag das Modell näher dran als sein üblicher Fehler von {x} µg/m³.',
      worse: 'An diesem Tag lag das Modell weiter daneben als sein üblicher Fehler von {x} µg/m³.',
      tableCaption: 'Vorhersage und Messwerte nach Stunde',
      note: 'Diese 7 Tage liegen nach der Trainingszeit. Der Check nutzt das gemessene Wetter des Tages, keine Wettervorhersage, und ist deshalb etwas milder als die Wirklichkeit. Ruhige Wintertage sind außerdem leichter als der Durchschnitt.',
    },
    footer: {
      built: 'Entworfen und entwickelt von Miril Kikani. Ein Data-Analytics-Projekt, von den Rohmessungen bis zur Vorhersage für morgen.',
      code: 'Code auf GitHub',
      credits:
        'Luftdaten: Umweltbundesamt, mit Daten der Messnetze der Länder und des Bundes. Wetter: Open-Meteo.com (CC BY 4.0).',
    },
  },
} as const;

export type Copy = (typeof copy)[Lang];
