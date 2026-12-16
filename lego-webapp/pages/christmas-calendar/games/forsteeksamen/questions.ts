export type Topic =
  | 'algo'
  | 'ds'
  | 'kompl'
  | 'python'
  | 'git'
  | 'db'
  | 'sikk'
  | 'nett'
  | 'os'
  | 'logikk';

export const TOPIC_NAMES: Record<Topic, string> = {
  algo: 'Algoritmer',
  ds: 'Datastrukturer',
  kompl: 'Kompleksitet',
  python: 'Python',
  git: 'Git',
  db: 'Databaser',
  sikk: 'Sikkerhet',
  nett: 'Nettverk',
  os: 'Operativsystemer',
  logikk: 'Logikk og diskret matte',
};

export type Question = {
  id: number;
  t: Topic;
  q: string;
  a: [string, string, string, string];
  /** Index of the right answer in a */
  c: number;
  /** Shown as a fact card when you read, and after you answer */
  why: string;
};

const list: Omit<Question, 'id'>[] = [
  // Algoritmer
  {
    t: 'algo',
    q: 'Hvilken sorteringsalgoritme bruker Pythons sorted()?',
    a: ['Timsort', 'Quicksort', 'Heapsort', 'Introsort'],
    c: 0,
    why: 'Python sorterer med Timsort: en blanding av merge sort og insertion sort som utnytter biter som allerede er sortert.',
  },
  {
    t: 'algo',
    q: 'Hva er worst case for quicksort som alltid velger første element som pivot?',
    a: ['Θ(n log n)', 'Θ(n²)', 'Θ(n)', 'Θ(n log² n)'],
    c: 1,
    why: 'Med fast pivot gir en sortert liste helt skjeve partisjoner, og quicksort blir Θ(n²).',
  },
  {
    t: 'algo',
    q: 'Hvilken algoritme finner korteste vei når kanter kan ha negativ vekt?',
    a: ['Dijkstra', 'Bellman-Ford', 'Prim', 'Kruskal'],
    c: 1,
    why: 'Bellman-Ford tåler negative kantvekter og oppdager negative sykler. Dijkstra gjør ikke det.',
  },
  {
    t: 'algo',
    q: 'Hva er kjøretiden til Floyd-Warshall?',
    a: ['Θ(V³)', 'Θ(V² log V)', 'Θ(VE)', 'Θ(E log V)'],
    c: 0,
    why: 'Floyd-Warshall finner korteste vei mellom alle par med tre nøstede løkker over nodene: Θ(V³).',
  },
  {
    t: 'algo',
    q: 'Hva bruker Kruskal for å sjekke om en kant lager en sykel?',
    a: [
      'Union-find',
      'DFS fra hver node',
      'En min-haug',
      'Topologisk sortering',
    ],
    c: 0,
    why: 'Kruskal holder styr på komponentene med union-find (disjunkte mengder). Ligger begge endene i samme mengde, gir kanten en sykel.',
  },
  {
    t: 'algo',
    q: 'Hvilken av disse sorteringene er IKKE stabil?',
    a: ['Merge sort', 'Insertion sort', 'Heapsort', 'Counting sort'],
    c: 2,
    why: 'Heapsort kan bytte rekkefølgen på like elementer, så den er ikke stabil.',
  },
  // Datastrukturer
  {
    t: 'ds',
    q: 'Amortisert tid per operasjon i union-find med stikomprimering og union by rank?',
    a: ['Θ(log n)', 'Θ(α(n))', 'Θ(√n)', 'Θ(n)'],
    c: 1,
    why: 'Med begge triksene blir det Θ(α(n)), der α er den inverse Ackermann-funksjonen. Den er under 5 for alle realistiske n.',
  },
  {
    t: 'ds',
    q: 'Hva er største mulige høyde på et rød-svart-tre med n noder?',
    a: ['2·log₂(n+1)', 'log₂ n', 'n/2', '√n'],
    c: 0,
    why: 'Et rød-svart-tre har høyde høyst 2·log₂(n+1), fordi ingen sti kan ha to røde noder på rad.',
  },
  {
    t: 'ds',
    q: 'Hva koster det å bygge en binær haug fra en usortert tabell?',
    a: ['Θ(n log n)', 'Θ(n)', 'Θ(log n)', 'Θ(n²)'],
    c: 1,
    why: 'Build-heap er Θ(n): de fleste nodene ligger nederst i treet og flyttes bare litt.',
  },
  {
    t: 'ds',
    q: 'Hva skjer i en hashtabell med åpen adressering når lastfaktoren nærmer seg 1?',
    a: [
      'Oppslag blir raskere',
      'Antall prøvinger eksploderer',
      'Tabellen sorterer seg selv',
      'Ingenting',
    ],
    c: 1,
    why: 'Med åpen adressering vokser forventet antall prøvinger som 1/(1−α). Nær full tabell blir det svært tregt.',
  },
  {
    t: 'ds',
    q: 'Hva heter treet som lagrer strenger tegn for tegn, så prefikssøk blir raskt?',
    a: ['Trie', 'B-tre', 'AVL-tre', 'Splay-tre'],
    c: 0,
    why: 'En trie (prefikstre) har ett nivå per tegn. Alle ord med samme prefiks deler sti.',
  },
  {
    t: 'ds',
    q: 'Hvorfor bruker databaser B-trær til indekser?',
    a: [
      'De leser få diskblokker',
      'De er alltid binære',
      'De bruker minst minne',
      'De krypterer dataene',
    ],
    c: 0,
    why: 'B-trær har mange barn per node og er svært grunne, så et oppslag leser få diskblokker.',
  },
  // Kompleksitet
  {
    t: 'kompl',
    q: 'Å avgjøre om en graf har en Hamilton-sykel er ...',
    a: ['I P', 'NP-komplett', 'Uavgjørbart', 'Løsbart i O(n log n)'],
    c: 1,
    why: 'Hamilton-sykel er et klassisk NP-komplett problem. En Euler-krets, derimot, finnes lett i polynomisk tid.',
  },
  {
    t: 'kompl',
    q: 'Hvordan kan 2-SAT løses?',
    a: [
      'I lineær tid',
      'Bare i eksponentiell tid',
      'Det er NP-komplett',
      'Det er uavgjørbart',
    ],
    c: 0,
    why: '2-SAT løses i lineær tid med sterkt sammenhengende komponenter. 3-SAT er NP-komplett.',
  },
  {
    t: 'kompl',
    q: 'Hva er nedre grense for sammenligningsbasert sortering?',
    a: ['Ω(n)', 'Ω(n log n)', 'Ω(n²)', 'Ω(log n)'],
    c: 1,
    why: 'Et beslutningstre må ha n! blader, og da blir høyden Ω(n log n).',
  },
  {
    t: 'kompl',
    q: 'Hva blir T(n) = 2T(n/2) + n etter masterteoremet?',
    a: ['Θ(n)', 'Θ(n log n)', 'Θ(n²)', 'Θ(log n)'],
    c: 1,
    why: 'Her er n^(log₂ 2) = n like stor som arbeidet n per nivå. Da blir det Θ(n log n), som merge sort.',
  },
  {
    t: 'kompl',
    q: 'Hvilket problem er bevist uavgjørbart?',
    a: ['Stoppeproblemet', 'Sortering', 'Korteste vei', '2-SAT'],
    c: 0,
    why: 'Turing viste at ingen algoritme kan avgjøre for alle programmer om de stopper.',
  },
  {
    t: 'kompl',
    q: 'Counting sort slår n log n-grensen fordi den ...',
    a: [
      'Ikke sammenligner elementer',
      'Bruker rekursjon',
      'Er stabil',
      'Sorterer på plass',
    ],
    c: 0,
    why: 'Counting sort teller verdier i stedet for å sammenligne dem. Da gjelder ikke grensen, og den bruker Θ(n + k).',
  },
  // Python
  {
    t: 'python',
    q: 'Hva skriver print(0.1 + 0.2 == 0.3)?',
    a: ['True', 'False', 'En feilmelding', '0.3'],
    c: 1,
    why: 'Flyttall er binære, så 0.1 + 0.2 blir 0.30000000000000004. Sammenligningen gir False.',
  },
  {
    t: 'python',
    q: 'Hva skjer med l i def f(x, l=[]) over flere kall?',
    a: [
      'Lista lages på nytt hver gang',
      'Samme liste deles av alle kall',
      'Python gir syntaksfeil',
      'l blir None',
    ],
    c: 1,
    why: 'Standardverdier lages én gang, når funksjonen defineres. En liste som standardverdi deles derfor mellom alle kall.',
  },
  {
    t: 'python',
    q: 'Hva sjekker is i Python?',
    a: ['Like verdier', 'Samme objekt', 'Samme type', 'Om noe er sant'],
    c: 1,
    why: 'is sjekker om to navn peker på samme objekt. == sammenligner verdiene.',
  },
  {
    t: 'python',
    q: 'Hva heter låsen som lar bare én tråd kjøre Python-bytekode om gangen i CPython?',
    a: ['GIL', 'JIT', 'GC', 'PEP 8'],
    c: 0,
    why: 'GIL (Global Interpreter Lock) gjør at bare én tråd kjører bytekode om gangen i CPython.',
  },
  {
    t: 'python',
    q: 'Hvilken av disse typene kan IKKE endres etter at den er laget?',
    a: ['list', 'dict', 'set', 'tuple'],
    c: 3,
    why: 'En tuple kan ikke endres. Derfor kan den brukes som nøkkel i en dict.',
  },
  {
    t: 'python',
    q: 'Hva gir -7 % 3 i Python?',
    a: ['2', '-1', '1', '-2'],
    c: 0,
    why: 'I Python får resultatet av % samme fortegn som divisoren, så -7 % 3 er 2.',
  },
  // Git
  {
    t: 'git',
    q: 'Hva brukes git reflog til?',
    a: [
      'Se hvor HEAD har pekt',
      'Formatere commit-meldinger',
      'Slette gamle grener',
      'Signere commits',
    ],
    c: 0,
    why: 'git reflog viser alt HEAD og grenene har pekt på. Slik kan du redde commits du trodde var borte.',
  },
  {
    t: 'git',
    q: 'Hva gjør git bisect?',
    a: [
      'Binærsøker etter commiten som innførte en feil',
      'Deler en commit i to',
      'Slår sammen to grener',
      'Viser hvem som skrev en linje',
    ],
    c: 0,
    why: 'git bisect binærsøker gjennom historikken mens du sier om hver commit er god eller dårlig.',
  },
  {
    t: 'git',
    q: 'Hva er forskjellen på git fetch og git pull?',
    a: [
      'fetch henter uten å flette inn',
      'De er helt like',
      'pull sletter lokale endringer',
      'fetch pusher endringer',
    ],
    c: 0,
    why: 'fetch henter nye commits uten å røre arbeidet ditt. pull er fetch pluss merge eller rebase.',
  },
  {
    t: 'git',
    q: 'Hva lar git rebase -i deg gjøre?',
    a: [
      'Skrive om og slå sammen commits',
      'Lage et nytt repo',
      'Laste ned en annen gren',
      'Se forskjeller mellom filer',
    ],
    c: 0,
    why: 'Interaktiv rebase lar deg endre rekkefølge, slå sammen (squash) og skrive om commits.',
  },
  // Databaser
  {
    t: 'db',
    q: 'Hvilket isolasjonsnivå i SQL-standarden hindrer fantomlesing?',
    a: [
      'Read uncommitted',
      'Read committed',
      'Repeatable read',
      'Serializable',
    ],
    c: 3,
    why: 'Bare Serializable hindrer fantomer. Repeatable read låser radene du har lest, men ikke nye rader som dukker opp.',
  },
  {
    t: 'db',
    q: 'Hva krever BCNF?',
    a: [
      'Alle determinanter er kandidatnøkler',
      'Ingen nullverdier',
      'Bare én primærnøkkel',
      'Alle kolonner er tall',
    ],
    c: 0,
    why: 'En tabell er på BCNF når venstresiden i hver funksjonell avhengighet er en kandidatnøkkel.',
  },
  {
    t: 'db',
    q: 'Hvilken SQL-klausul filtrerer grupper etter GROUP BY?',
    a: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'],
    c: 1,
    why: 'WHERE filtrerer rader før grupperingen. HAVING filtrerer gruppene etterpå.',
  },
  {
    t: 'db',
    q: 'Hva sikrer tofaselåsing (2PL)?',
    a: [
      'Serialiserbarhet',
      'Raskere spørringer',
      'Mindre lagring',
      'Kryptering',
    ],
    c: 0,
    why: 'Med 2PL tar en transaksjon alle låser før den slipper noen. Det gir serialiserbare kjøringer.',
  },
  {
    t: 'db',
    q: 'Hva tar en LEFT JOIN med?',
    a: [
      'Alle rader fra venstre tabell',
      'Bare rader med treff i begge',
      'Alle rader fra høyre tabell',
      'Bare rader uten treff',
    ],
    c: 0,
    why: 'LEFT JOIN beholder alle rader fra venstre tabell og fyller inn NULL der det ikke er treff.',
  },
  {
    t: 'db',
    q: 'Hva står D-en i ACID for?',
    a: ['Durability', 'Distribution', 'Deadlock', 'Data'],
    c: 0,
    why: 'ACID er Atomicity, Consistency, Isolation og Durability. En committet transaksjon overlever krasj.',
  },
  // Sikkerhet
  {
    t: 'sikk',
    q: 'Hvilket angrep hindrer parameteriserte spørringer best?',
    a: ['SQL-injeksjon', 'XSS', 'DDoS', 'Phishing'],
    c: 0,
    why: 'Med parameteriserte spørringer blir input aldri tolket som SQL, så SQL-injeksjon stopper.',
  },
  {
    t: 'sikk',
    q: 'Hvorfor salter man passord før hashing?',
    a: [
      'Så like passord gir ulike hasher',
      'For å kryptere passordet',
      'For å gjøre det kortere',
      'Så det kan dekrypteres',
    ],
    c: 0,
    why: 'Et unikt salt gjør at like passord gir ulike hasher. Da blir ferdigberegnede regnbuetabeller ubrukelige.',
  },
  {
    t: 'sikk',
    q: 'Hva bør brukes til å hashe passord?',
    a: ['Argon2', 'MD5', 'SHA-1 uten salt', 'Base64'],
    c: 0,
    why: 'Bruk en treg passordhash som Argon2 eller bcrypt. MD5 og SHA-1 er alt for raske, og Base64 er ikke hashing.',
  },
  {
    t: 'sikk',
    q: 'Hva står XSS for?',
    a: [
      'Cross-Site Scripting',
      'eXtra Secure Sockets',
      'Cross-Server Sync',
      'XML Style Sheets',
    ],
    c: 0,
    why: 'Ved Cross-Site Scripting smugles skript inn på en side og kjøres i andres nettlesere.',
  },
  {
    t: 'sikk',
    q: 'Hva sier prinsippet om minste privilegium?',
    a: [
      'Gi bare de rettighetene som trengs',
      'Admin skal ha alt',
      'Bruk korte passord',
      'Logg aldri inn som root',
    ],
    c: 0,
    why: 'Hver bruker og prosess skal bare ha de rettighetene den trenger. Da gjør et innbrudd mindre skade.',
  },
  {
    t: 'sikk',
    q: 'Hva hindrer en CSRF-token?',
    a: [
      'At andre sider sender forespørsler i ditt navn',
      'At passord lekker',
      'At serveren går ned',
      'At cookies blir store',
    ],
    c: 0,
    why: 'Ved CSRF lurer en annen side nettleseren din til å sende forespørsler. En hemmelig token i skjemaet stopper det.',
  },
  // Nettverk
  {
    t: 'nett',
    q: 'Hvilke flagg har pakke nummer to i TCPs treveis håndtrykk?',
    a: ['SYN', 'SYN-ACK', 'ACK', 'FIN'],
    c: 1,
    why: 'Håndtrykket går SYN, så SYN-ACK fra serveren, så ACK.',
  },
  {
    t: 'nett',
    q: 'Hvilken port bruker DNS som standard?',
    a: ['53', '80', '443', '22'],
    c: 0,
    why: 'DNS bruker port 53, vanligvis over UDP.',
  },
  {
    t: 'nett',
    q: 'Hvilket lag i OSI-modellen hører IP til?',
    a: ['Lag 2', 'Lag 3', 'Lag 4', 'Lag 7'],
    c: 1,
    why: 'IP ligger i lag 3, nettverkslaget. TCP og UDP er lag 4.',
  },
  {
    t: 'nett',
    q: 'Hva gjør ARP?',
    a: [
      'Finner MAC-adressen til en IP',
      'Tildeler IP-adresser',
      'Slår opp domenenavn',
      'Krypterer trafikk',
    ],
    c: 0,
    why: 'ARP spør lokalnettet hvilken MAC-adresse som har en gitt IP-adresse.',
  },
  {
    t: 'nett',
    q: 'Hvor mange vertsadresser kan brukes i et /24-nett?',
    a: ['254', '256', '255', '24'],
    c: 0,
    why: 'Et /24 har 256 adresser, men nettadressen og kringkastingsadressen kan ikke brukes. Da blir det 254.',
  },
  {
    t: 'nett',
    q: 'Hva brukes TTL-feltet i en IP-pakke til?',
    a: [
      'Hindre at pakker sirkler evig',
      'Måle båndbredde',
      'Kryptere pakken',
      'Velge port',
    ],
    c: 0,
    why: 'TTL telles ned for hver ruter. Når den når 0 kastes pakken, så den ikke sirkler for alltid. Traceroute bruker dette.',
  },
  // Operativsystemer
  {
    t: 'os',
    q: 'Hva er en zombieprosess?',
    a: [
      'En avsluttet prosess ingen har kalt wait på',
      'En prosess som bruker 100 % CPU',
      'Et virus',
      'En prosess uten tråder',
    ],
    c: 0,
    why: 'En zombie er ferdig, men foreldreprosessen har ikke hentet exit-statusen med wait.',
  },
  {
    t: 'os',
    q: 'Hvilken av disse er IKKE en av Coffmans betingelser for vranglås?',
    a: [
      'Gjensidig utelukkelse',
      'Hold og vent',
      'Sirkulær venting',
      'Tidsdeling',
    ],
    c: 3,
    why: 'De fire betingelsene er gjensidig utelukkelse, hold og vent, ingen tvangsfjerning og sirkulær venting.',
  },
  {
    t: 'os',
    q: 'Hva skjer ved en sidefeil (page fault)?',
    a: [
      'OS henter siden inn i minnet',
      'Disken er full',
      'Programmet krasjer alltid',
      'CPU-en starter på nytt',
    ],
    c: 0,
    why: 'Ved en sidefeil ligger siden ikke i RAM, så OS henter den inn og prøver instruksjonen igjen.',
  },
  {
    t: 'os',
    q: 'Hva deler tråder i samme prosess?',
    a: ['Adresserommet', 'Stakken', 'Registrene', 'Programtelleren'],
    c: 0,
    why: 'Tråder deler minne og filer, men hver tråd har sin egen stakk, egne registre og egen programteller.',
  },
  {
    t: 'os',
    q: 'Hvilket systemkall lager en ny prosess i Unix?',
    a: ['fork', 'exec', 'spawn', 'kill'],
    c: 0,
    why: 'fork lager en kopi av prosessen. exec bytter ut programmet i en prosess som allerede finnes.',
  },
  {
    t: 'os',
    q: 'Hva brukes en semafor til?',
    a: ['Synkronisering', 'Kryptering', 'Komprimering', 'Planlegging av disk'],
    c: 0,
    why: 'En semafor er en teller med wait og signal. Den styrer hvor mange som får bruke en ressurs samtidig.',
  },
  // Logikk og diskret matte
  {
    t: 'logikk',
    q: 'Hva er ¬(A ∧ B) ekvivalent med?',
    a: ['¬A ∨ ¬B', '¬A ∧ ¬B', 'A ∨ B', 'A → B'],
    c: 0,
    why: 'Etter De Morgans lov er ¬(A ∧ B) det samme som ¬A ∨ ¬B.',
  },
  {
    t: 'logikk',
    q: 'Når er A → B usann?',
    a: ['A sann, B usann', 'A usann, B sann', 'Begge usanne', 'Begge sanne'],
    c: 0,
    why: 'En implikasjon er bare usann når premisset A er sant og konklusjonen B er usann.',
  },
  {
    t: 'logikk',
    q: 'Hvor mange delmengder har en mengde med 5 elementer?',
    a: ['32', '25', '10', '120'],
    c: 0,
    why: 'Hvert element er med eller ikke, så det blir 2⁵ = 32 delmengder.',
  },
  {
    t: 'logikk',
    q: 'Hva er 0x2A i titallssystemet?',
    a: ['42', '32', '26', '52'],
    c: 0,
    why: '0x2A er 2·16 + 10 = 42.',
  },
  {
    t: 'logikk',
    q: 'Hvor mange kanter har den komplette grafen K₆?',
    a: ['15', '30', '12', '36'],
    c: 0,
    why: 'K_n har n(n−1)/2 kanter, så K₆ har 6·5/2 = 15.',
  },
  {
    t: 'logikk',
    q: 'Hva er 1011₂ i titallssystemet?',
    a: ['11', '13', '9', '10'],
    c: 0,
    why: '1011₂ er 8 + 2 + 1 = 11.',
  },
];

export const QUESTIONS: Question[] = list.map((q, id) => ({ ...q, id }));

export type Book = { id: string; name: string; topics: Topic[]; color: string };

export const BOOKS: Book[] = [
  {
    id: 'algdat',
    name: 'Algoritmer og datastrukturer',
    topics: ['algo', 'ds', 'kompl'],
    color: '#c62828',
  },
  {
    id: 'python',
    name: 'Python for alle',
    topics: ['python', 'git'],
    color: '#1565c0',
  },
  {
    id: 'db',
    name: 'Databaser og sikkerhet',
    topics: ['db', 'sikk'],
    color: '#2e7d32',
  },
  {
    id: 'nett',
    name: 'Datanett og operativsystemer',
    topics: ['nett', 'os'],
    color: '#6a1b9a',
  },
  {
    id: 'logikk',
    name: 'Diskret matematikk og logikk',
    topics: ['logikk'],
    color: '#ef6c00',
  },
];

export type PracticeSet = { id: string; name: string; ids: number[] };

const byText = (start: string) =>
  QUESTIONS.find((q) => q.q.startsWith(start))!.id;

export const PRACTICE: PracticeSet[] = [
  {
    id: 'h23',
    name: 'Eksamen høst 2023',
    ids: [
      byText('Hvilken algoritme finner korteste vei'),
      byText('Hva skriver print'),
      byText('Hvilket isolasjonsnivå'),
      byText('Hvilke flagg'),
      byText('Hva er ¬(A ∧ B)'),
    ],
  },
  {
    id: 'v24',
    name: 'Eksamen vår 2024',
    ids: [
      byText('Amortisert tid'),
      byText('Hva brukes git reflog'),
      byText('Hvorfor salter'),
      byText('Hva er en zombieprosess'),
      byText('Hvor mange delmengder'),
    ],
  },
  {
    id: 'k24',
    name: 'Kont 2024',
    ids: [
      byText('Hvordan kan 2-SAT'),
      byText('Hva skjer med l'),
      byText('Hva krever BCNF'),
      byText('Hvor mange vertsadresser'),
      byText('Hvilken av disse er IKKE en av Coffmans'),
    ],
  },
  {
    id: 'h22',
    name: 'Eksamen høst 2022',
    ids: [
      byText('Hva er kjøretiden til Floyd-Warshall'),
      byText('Hva koster det å bygge'),
      byText('Hva heter låsen'),
      byText('Hva gjør git bisect'),
      byText('Hva brukes TTL-feltet'),
    ],
  },
  {
    id: 'm24',
    name: 'Midtsemester 2024',
    ids: [
      byText('Å avgjøre om en graf har en Hamilton-sykel'),
      byText('Hva sjekker is i Python'),
      byText('Hvilken SQL-klausul filtrerer'),
      byText('Hva hindrer en CSRF-token'),
      byText('Hvilket systemkall lager'),
    ],
  },
];

export const shuffle = <T>(list: readonly T[], rand = Math.random) =>
  list
    .map((item) => ({ item, order: rand() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
