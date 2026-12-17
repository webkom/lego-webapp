export type PatchNote = {
  version: number;
  date: string;
  title: string;
  items: string[];
  /** Mechanics per raid, shown as lists that can be opened */
  raids?: { name: string; mechanics: string[] }[];
};

/** Newest first */
export const PATCH_NOTES: PatchNote[] = [
  {
    version: 5,
    date: '15. desember 2026',
    title: 'Healer og tank',
    items: [
      'Velsignelse gir også +5 % kritisk sjanse og +10 % kritisk skade.',
      'Seierssang: Velsignelse varer mye lenger.',
      'Samlingsrop varer 15 s, lades på 20 s (før 8 s og 60 s) og gir også gruppen 10 % angrepshastighet.',
      'Lysånd: allierte i sirkelen tar 15 % mindre skade.',
      'Tank: hvert slag du blokkerer lader skjoldet, og en perfekt blokk lader dobbelt. Skjoldstøt slipper ut ladningen for +50 % skade per ladning, og fulladet (5) sender det ut en sjokkbølge rundt deg.',
    ],
  },
  {
    version: 4,
    date: '15. desember 2026',
    title: 'Ekspert-raids',
    items: [
      'Ekspert-modus for Pepperkakebakeriet, Mecha-Abakua, Trollkongen, Nordlyshjorten og Vinterdragen. Velg Normal eller Ekspert i raidlista.',
      'Ekspert har tre rom: en miniboss, en gang full av fiender og et helt nytt bossrom. Pepperkakebakeriet har en gang mellom hver boss.',
      'I Ekspert dreper tre vanlige treff hvem som helst, også tanken hvis den ikke blokker. Bossen stopper ved faste livsgrenser til mekanikken er løst, og blir sterkere når tiden er ute.',
      'Lilla angrep kan ikke rulles unna. Kom deg ut, eller stå bak tanken.',
      'Ny raid: Det forbannede redet med Tindeørnen. Kun Ekspert, fra nivå 65.',
      'Ny sjeldenhet: Guddommelig. Et Himmelsk nivå 80-plagg på +9 kan opphøyes hos smeden med Tindehjerte og Himmelsplint.',
      'Nytt område: Villmarka, bak Abakuas tinde. Sterke mobber, verdensbossen Urelgen, bål, Stjernemalm, Gullreinen og Villmarksløpet.',
      'Skjoldstøt flytter deg ikke lenger. Usynligheten etter Bakhold varer 0,5 s.',
      'Blødning gjør egen helbredelse svakere. Tanker gjør litt mer skade.',
      'Forfrysning er sterkere, knuser rustning og virker sammen med Svekket.',
      'Charms kan rulles på nytt hos smeden. DPS-måleren vises også mot verdensbosser.',
    ],
    raids: [
      {
        name: 'Pepperkakebakeriet',
        mechanics: [
          'Kakeformer (50 %): én spiller i hver sirkel.',
          'Sukkerbånd: de bundne må gå sammen.',
          'Glødende brett (50 %): stå i de lyse rutene.',
          'Kjevlebølge, Glasurstorm og Ovnsdrønn: stå bak tanken.',
        ],
      },
      {
        name: 'Mecha-Abakua',
        mechanics: [
          'Vaktroboten: Overspenning (spre dere) og Magnetfelt (løp ut når draget slutter).',
          'Sikkerhetsdroner: drep alle før tiden går ut.',
          'Reaktorkjerner: knus alle før tiden går ut.',
          'Overbelastning: de merkede løper bort fra gruppa.',
          'Støtbølge: stå bak tanken. Veggen rykker inn etter hver fase.',
        ],
      },
      {
        name: 'Trollkongen',
        mechanics: [
          'Steinvokteren: Steinhud (slutt å slå) og Ras (stå i de lyse rutene).',
          'Steinkast: den merkede står foran Bæresteinen og ruller.',
          'Kongens dom: tanken blokker, alle andre ut av kjeglen.',
          'Steinbånd: de bundne må gå sammen.',
          'Fjellbrøl: stå bak tanken.',
        ],
      },
      {
        name: 'Nordlyshjorten',
        mechanics: [
          'Nordlysuglen: Uglesyn (snu deg bort) og Fjærregn (løp ut av sirkelen din).',
          'Nordlysstakker blør: dekk ringene.',
          'Lysbrudd: slå bare krystallen i din farge.',
          'Lysbro: spillere med samme farge står sammen.',
          'Gevirstorm (hold avstand) og Gevirstøt (stå bak tanken).',
        ],
      },
      {
        name: 'Vinterdragen',
        mechanics: [
          'Frostormen: Islenke (gå fra hverandre) og Isbrudd (ut av linjene).',
          'Isfengsel: knus isen rundt den merkede.',
          'Stillfrost: stå helt stille når nedtellingen er ute.',
          'Tvillingdød: drep begge dragene i et par innen 10 s.',
          'Vinterånde: stå bak tanken.',
        ],
      },
      {
        name: 'Det forbannede redet',
        mechanics: [
          'Vokterørnen: Vindkast (stå nær midten) og Fjærpiler (ut av linjene).',
          'Temperatur: Glød trekker opp, Frost trekker ned. Hold baren mellom 0 og 100.',
          'Dobbelklo: blå klo gir Frost, oransje gir Glød.',
          'Frykt: stå i samme farge som debuffen din. Vrede: stå i motsatt farge.',
          'Snylter: nærmeste når ørnen raser, fjerneste ellers. Bytt på.',
          'Mellomspill (79 og 60 %): drep ungen som står på skjermen.',
          'Sammenbrudd (15 %): overlev, rull gjennom bølgene.',
        ],
      },
    ],
  },
];
