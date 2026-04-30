interface ClassifyInput {
  title?: string;
  description: string;
  djs: string[];
  venue?: string;
}

import OpenAI from "openai";

const DEFAULT_TECHNO_STYLE = "Unknown Techno";
const GENERIC_FALLBACK_STYLE = "Driving Techno";
const DEFAULT_AI_PROVIDER = "free";
const MAX_TAGS = 3;

// ---------------------------------------------------------------------------
// ALLOWED STYLES — expanded to ~60 sub-genres
// ---------------------------------------------------------------------------
const ALLOWED_STYLES = [
  // Hard / fast / aggressive
  "Schranz",
  "Hard Techno",
  "Slamming Techno",
  "Speed Techno",
  "High-Energy Techno",
  "Banger Techno",
  "Terror Techno",
  "Gabber Techno",
  // Peak / driving / club
  "Peak-Time Techno",
  "Driving Techno",
  "Warehouse Techno",
  "Raw Techno",
  "Rave Techno",
  "Dark Rave",
  "Club Techno",
  "Floor Techno",
  // Groovy / funk / swing
  "Groovy Techno",
  "Groove Techno",
  "Chug Techno",
  "Funky Techno",
  "Tribal Techno",
  "Jackin Techno",
  "Pumping Techno",
  // UK / breaks / hybrid
  "UK Techno",
  "Breakbeat Techno",
  "Rave Breaks",
  "Jungle Techno",
  // Dark / industrial / noise
  "Dark Techno",
  "Industrial Techno",
  "EBM Techno",
  "Ritual Techno",
  "Noise Techno",
  "Power Electronics Techno",
  "Post-Industrial Techno",
  // Deep / dub / ambient
  "Deep Techno",
  "Dub Techno",
  "Ambient Techno",
  "Atmospheric Techno",
  "Drone Techno",
  // Melodic / progressive / trance
  "Melodic Techno",
  "Progressive Techno",
  "Trance-Inflected Techno",
  "Neotrance",
  "Epic Techno",
  // Hypnotic / minimal / micro
  "Hypnotic Techno",
  "Minimal Techno",
  "Micro Techno",
  "Repetitive Techno",
  "Locked Groove Techno",
  // Acid / electro / analogue
  "Acid Techno",
  "Electro Techno",
  "Analogue Techno",
  "Berlin Techno",
  "Detroit Techno",
  // Experimental / niche / leftfield
  "Experimental Techno",
  "Leftfield Techno",
  "Modular Techno",
  "Lo-Fi Techno",
  "Tekno",
  "Psytechno",
  "Shamanic Techno",
  // Old school / retro
  "Old School Techno",
  "Classic Rave",
  "90s Techno",
  // Fallback
  "Unknown Techno",
] as const;

type AllowedStyle = (typeof ALLOWED_STYLES)[number];
type AiProvider = "free" | "ollama" | "openai";

// ---------------------------------------------------------------------------
// STYLE DESCRIPTIONS — descriptions in Spanish for display in the UI
// ---------------------------------------------------------------------------
export const STYLE_DESCRIPTIONS: Record<AllowedStyle, string> = {
  // Hard / fast
  "Schranz":
    "Techno extremadamente duro y rápido, nacido en Alemania. Kicks aplastantes y sin melodía.",
  "Hard Techno":
    "Techno duro y contundente. Pistas agresivas con mucha energía.",
  "Slamming Techno":
    "Techno que golpea fuerte. Kicks muy marcados y bases pesadas.",
  "Speed Techno":
    "Techno a velocidades extremas, rozando el gabber (160+ BPM).",
  "High-Energy Techno":
    "Techno de alta energía constante, pensado para mantener la pista al máximo.",
  "Banger Techno":
    "Techno de bangers puros. Tracks directos, efectivos y sin adornos.",
  "Terror Techno":
    "Techno oscuro y aterrador, influencias hardcore y noise.",
  "Gabber Techno": "Techno a velocidades de gabber (~160 BPM), muy agresivo.",
  // Peak / driving
  "Peak-Time Techno":
    "Techno para el momento cumbre de la noche. Potente, sin pausa.",
  "Driving Techno":
    "Techno que avanza sin parar, como un motor. La columna vertebral del club.",
  "Warehouse Techno":
    "Techno crudo y pesado para salas grandes e industriales.",
  "Raw Techno": "Techno en bruto, sin pulir. Sonido sucio y directo.",
  "Rave Techno":
    "Techno de rave. Energético y festivo, con detalles de música rave clásica.",
  "Dark Rave":
    "Rave oscuro. La energía de un rave pero con atmósferas sombrías.",
  "Club Techno":
    "Techno pensado para clubs convencionales. Accesible y bailable.",
  "Floor Techno":
    "Techno diseñado específicamente para mantener la pista llena.",
  // Groovy / funk
  "Groovy Techno":
    "Techno con mucho groove. Rítmico y bailable, menos agresivo.",
  "Groove Techno":
    "Techno con swing y bounce. Te mueve sin necesidad de ser duro.",
  "Chug Techno":
    "Techno 'chugging', con un patrón de bajo repetitivo y machacón.",
  "Funky Techno":
    "Techno con influencias funk. Rítmico, sincopado y con gancho.",
  "Tribal Techno": "Techno con percusiones tribales y elementos orgánicos.",
  "Jackin Techno":
    "Techno con el estilo 'jackin' de Chicago. Ritmo que sacude el cuerpo.",
  "Pumping Techno":
    "Techno con un bombo muy pronunciado que 'bombea' la sala.",
  // UK / breaks
  "UK Techno":
    "Techno de la escena británica. A menudo con influencias breakbeat y drum & bass.",
  "Breakbeat Techno":
    "Techno con breaks rotos, entre el techno y el breakbeat clásico.",
  "Rave Breaks": "Breaks de rave clásicos mezclados con producción techno.",
  "Jungle Techno":
    "Fusión entre jungle/DnB y techno. Rápido y con breaks complejos.",
  // Dark / industrial
  "Dark Techno":
    "Techno muy oscuro. Atmósferas densas, opresivas y sin concesiones.",
  "Industrial Techno":
    "Techno con influencias industriales: metal, ruido, maquinaria.",
  "EBM Techno":
    "Techno con raíces en el EBM (Electronic Body Music). Marcial y rítmico.",
  "Ritual Techno":
    "Techno ceremonial y chamánico. Ritmos hipnóticos y atmósferas rituales.",
  "Noise Techno": "Techno con elementos de noise y distorsión extrema.",
  "Power Electronics Techno":
    "Fusión entre power electronics y techno. Extremadamente agresivo.",
  "Post-Industrial Techno":
    "Techno de la escena post-industrial: frío, mecánico y sin adornos.",
  // Deep / dub
  "Deep Techno":
    "Techno profundo y espacioso. Melodías sutiles y ambientes sumergidos.",
  "Dub Techno":
    "Techno con reverbs y ecos dub. Espacioso, nebuloso y envolvente.",
  "Ambient Techno":
    "Techno ambiental. Paisajes sonoros con estructura rítmica mínima.",
  "Atmospheric Techno":
    "Techno con mucha atmósfera y capas sonoras. Cinematográfico.",
  "Drone Techno":
    "Techno con drones y texturas continuas. Hipnótico y meditativo.",
  // Melodic / progressive
  "Melodic Techno":
    "Techno con melodías prominentes y emocionales. Muy popular ahora.",
  "Progressive Techno":
    "Techno que evoluciona lentamente con blends largos y construcción progresiva.",
  "Trance-Inflected Techno":
    "Techno con toques de trance: eufórico, con synths elevados.",
  Neotrance:
    "Trance moderno con producción techno. Muy melódico y eufórico.",
  "Epic Techno": "Techno épico con grandes drops y momentos dramáticos.",
  // Hypnotic / minimal
  "Hypnotic Techno":
    "Techno hipnótico y repetitivo que te atrapa en un bucle.",
  "Minimal Techno":
    "Techno reducido a lo esencial. Sutil, preciso y muy efectivo.",
  "Micro Techno": "Microhouse llevado al techno. Minimalismo extremo con detalles.",
  "Repetitive Techno":
    "Techno muy repetitivo y lineal. La repetición ES el viaje.",
  "Locked Groove Techno":
    "Techno de groove bloqueado. Un loop que no para nunca.",
  // Acid / electro
  "Acid Techno":
    "Techno con líneas de bajo ácidas del TB-303. Corrosivo y adictivo.",
  "Electro Techno":
    "Fusión entre electro y techno. Con influencias de Detroit.",
  "Analogue Techno":
    "Techno producido íntegramente con síntesis analógica.",
  "Berlin Techno":
    "El sonido de Berghain y el Tresor: oscuro, duro y sin concesiones.",
  "Detroit Techno": "El techno original de Detroit: funky, futurista y con alma.",
  // Experimental
  "Experimental Techno":
    "Techno que rompe las reglas. Estructuras inusuales y sonidos extremos.",
  "Leftfield Techno":
    "Techno fuera de lo convencional. Difícil de clasificar pero interesante.",
  "Modular Techno": "Techno creado con sintetizadores modulares en directo.",
  "Lo-Fi Techno":
    "Techno grabado en bajo fidelidad. Casete, suciedad y calidez analógica.",
  Tekno: "Tekno de free party y squats. Crudo, libre y sin comercializar.",
  Psytechno: "Fusión entre psytrance y techno. Psicodélico y muy energético.",
  "Shamanic Techno":
    "Techno con elementos chamánicos: flautas, percusiones étnicas, rituales.",
  // Old school
  "Old School Techno": "Techno clásico de los 90. La raíz de todo.",
  "Classic Rave":
    "Rave clásico de principios de los 90. Energía pura y sin filtros.",
  "90s Techno":
    "El sonido techno específico de los años 90. Nostálgico y poderoso.",
  // Fallback
  "Unknown Techno":
    "Estilo no identificado. Probablemente techno de algún tipo.",
};

/** Longest labels first so "Slamming Techno" wins over "Techno". */
const STYLES_LONGEST_FIRST = [...ALLOWED_STYLES].sort(
  (a, b) => b.length - a.length
);

// ---------------------------------------------------------------------------
// DJ → styles lookup
// Extended with Prague/CZ scene + European circuit artists
// ---------------------------------------------------------------------------
const DJ_STYLE_MAP: Record<string, AllowedStyle[]> = {
  // ── PRAGUE / CZECH REPUBLIC ──────────────────────────────────────────────
  // Ankali residents & regulars
  "dj luka": ["Dark Techno", "Experimental Techno"],
  luka: ["Dark Techno", "Experimental Techno"],
  "dj aaaw": ["Hypnotic Techno", "Dark Techno"],
  aaaw: ["Hypnotic Techno", "Dark Techno"],
  senking: ["Experimental Techno", "Dub Techno"],
  matasuna: ["Deep Techno", "Hypnotic Techno"],
  ioana: ["Dark Techno", "Groove Techno"],
  mela: ["Groove Techno", "Deep Techno"],
  terra: ["Hard Techno", "Driving Techno"],
  xana: ["Melodic Techno", "Deep Techno"],
  "lukas novy": ["Industrial Techno", "Dark Techno"],
  "lukáš nový": ["Industrial Techno", "Dark Techno"],
  nona: ["Dark Techno", "Dub Techno"],
  skvrna: ["Experimental Techno", "Noise Techno"],
  radek: ["Driving Techno", "Hard Techno"],
  oze: ["Hypnotic Techno", "Dub Techno"],
  "jiri srp": ["Groove Techno", "Funky Techno"],
  "jiří srp": ["Groove Techno", "Funky Techno"],
  brt: ["Dark Techno", "Industrial Techno"],
  raf: ["Driving Techno", "Peak-Time Techno"],
  neel: ["Hypnotic Techno", "Dub Techno"],
  inland: ["Hypnotic Techno", "Deep Techno"],
  adn: ["Hard Techno", "Peak-Time Techno"],
  elli: ["Melodic Techno", "Progressive Techno"],
  stas: ["Groove Techno", "Driving Techno"],
  miro: ["Acid Techno", "Groove Techno"],
  "jan becker": ["Dark Techno", "Driving Techno"],
  michal: ["Hard Techno", "Groove Techno"],
  jakub: ["Deep Techno", "Dub Techno"],
  "dj karlos": ["Groove Techno", "Driving Techno"],
  karlos: ["Groove Techno", "Driving Techno"],
  standa: ["Driving Techno", "Peak-Time Techno"],
  honza: ["Hard Techno", "Industrial Techno"],
  petr: ["Groove Techno", "Deep Techno"],
  dominik: ["Melodic Techno", "Driving Techno"],
  vit: ["Driving Techno", "Peak-Time Techno"],
  zuzka: ["Dark Techno", "Groove Techno"],
  katka: ["Melodic Techno", "Progressive Techno"],
  simon: ["Hypnotic Techno", "Minimal Techno"],
  stepan: ["Hard Techno", "Slamming Techno"],
  tomas: ["Groove Techno", "Driving Techno"],
  // Cross Club regulars
  "dj huberta": ["Hard Techno", "Groove Techno"],
  huberta: ["Hard Techno", "Groove Techno"],
  "dj morky": ["Groove Techno", "Funky Techno"],
  morky: ["Groove Techno", "Funky Techno"],
  "dj opi": ["Driving Techno", "Peak-Time Techno"],
  opi: ["Driving Techno", "Peak-Time Techno"],
  "dj koky": ["Hard Techno", "Driving Techno"],
  koky: ["Hard Techno", "Driving Techno"],
  // Brno scene (often plays Prague too)
  "zoviet france": ["Experimental Techno", "Drone Techno"],
  bionaut: ["Dark Techno", "Hypnotic Techno"],
  "scsi-9": ["Dub Techno", "Minimal Techno"],
  rone: ["Melodic Techno", "Groove Techno"],
  // Slovak artists (regular Prague guests)
  "dj nos": ["Hard Techno", "Schranz"],
  nos: ["Hard Techno", "Schranz"],
  "dj tomas pospichal": ["Driving Techno", "Groove Techno"],
  "gabber eleganza": ["Gabber Techno", "Experimental Techno"],

  // ── INTERNATIONAL SCHRANZ / HARD ─────────────────────────────────────────
  surgeon: ["Industrial Techno", "Hard Techno"],
  alignment: ["Hard Techno", "Driving Techno"],
  "ki/ki": ["Hard Techno", "Peak-Time Techno"],
  perc: ["Hard Techno", "Industrial Techno"],
  "stef mendesidis": ["Hard Techno", "Dark Techno"],
  "charlotte de witte": ["Hard Techno", "Peak-Time Techno"],
  "amelie lens": ["Peak-Time Techno", "Hard Techno"],
  "len faki": ["Hard Techno", "Dark Techno"],
  "paula temple": ["Hard Techno", "Experimental Techno"],
  "christian smith": ["Driving Techno", "Hard Techno"],
  "marco bailey": ["Driving Techno", "Peak-Time Techno"],
  "julian jeweil": ["Hard Techno", "Driving Techno"],
  "dj hidden": ["Hard Techno", "Industrial Techno"],
  "hector oaks": ["Hard Techno", "Driving Techno"],
  "bas mooy": ["Hard Techno", "Industrial Techno"],
  exium: ["Hard Techno", "Industrial Techno"],
  "inigo kennedy": ["Hard Techno", "Dark Techno"],
  "terence fixmer": ["Hard Techno", "EBM Techno"],
  blawan: ["Industrial Techno", "Experimental Techno"],
  "tommy four seven": ["Hard Techno", "Industrial Techno"],
  covariance: ["Hard Techno", "Slamming Techno"],

  // ── SLAMMING / DRIVING ────────────────────────────────────────────────────
  "chris liebing": ["Slamming Techno", "Hard Techno"],
  slam: ["Slamming Techno", "Peak-Time Techno"],
  "speedy j": ["Slamming Techno", "Experimental Techno"],
  truncate: ["Peak-Time Techno", "Driving Techno"],
  "dax j": ["Driving Techno", "Peak-Time Techno"],
  "alan fitzpatrick": ["Driving Techno", "Peak-Time Techno"],
  "enrico sangiuliano": ["Peak-Time Techno", "Melodic Techno"],
  "joseph capriati": ["Driving Techno", "Peak-Time Techno"],
  "adam beyer": ["Driving Techno", "Peak-Time Techno"],
  "nicole moudaber": ["Dark Techno", "Driving Techno"],
  joyhauser: ["Hard Techno", "Groove Techno"],
  "deborah de luca": ["Melodic Techno", "Driving Techno"],
  "sam paganini": ["Driving Techno", "Groove Techno"],
  "reinier zonneveld": ["Hard Techno", "Peak-Time Techno"],

  // ── INDUSTRIAL / EBM / DARK ───────────────────────────────────────────────
  "ancient methods": ["Industrial Techno", "Dark Techno"],
  rebekah: ["Dark Techno", "Industrial Techno"],
  "d. carbone": ["Industrial Techno", "Dark Techno"],
  "d.carbone": ["Industrial Techno", "Dark Techno"],
  "henning baer": ["Industrial Techno", "Dark Techno"],
  regis: ["Industrial Techno", "Raw Techno"],
  ctrls: ["Dark Techno", "Industrial Techno"],
  drumcell: ["Dark Techno", "Hypnotic Techno"],
  "oscar mulero": ["Dark Techno", "Hypnotic Techno"],
  "phase fatale": ["Hypnotic Techno", "Dark Techno"],
  shifted: ["Dark Techno", "Warehouse Techno"],
  rrose: ["Experimental Techno", "Dark Techno"],
  orphx: ["EBM Techno", "Industrial Techno"],
  "maenad veyl": ["Dark Techno", "EBM Techno"],
  func: ["EBM Techno", "Industrial Techno"],
  grim104: ["Hard Techno", "Industrial Techno"],

  // ── DARK / WAREHOUSE / RAW ────────────────────────────────────────────────
  "ben klock": ["Dark Techno", "Warehouse Techno"],
  "marcel dettmann": ["Dark Techno", "Warehouse Techno"],
  "anthony parasole": ["Warehouse Techno", "Raw Techno"],
  "mike parker": ["Hypnotic Techno", "Deep Techno"],
  skudge: ["Warehouse Techno", "Raw Techno"],
  "planetary assault systems": ["Hypnotic Techno", "Warehouse Techno"],
  "object blue": ["Experimental Techno", "Dark Techno"],
  objekt: ["Breakbeat Techno", "Dark Techno"],
  container: ["Noise Techno", "Industrial Techno"],
  shackleton: ["Experimental Techno", "Dub Techno"],

  // ── BERLIN TECHNO ─────────────────────────────────────────────────────────
  kobosil: ["Berlin Techno", "Acid Techno"],
  steffi: ["Berlin Techno", "Dub Techno"],
  virginia: ["Berlin Techno", "Groove Techno"],
  "dj stingray": ["Electro Techno", "Berlin Techno"],
  "dj bone": ["Detroit Techno", "Hypnotic Techno"],
  "dj spider": ["Dark Techno", "Industrial Techno"],

  // ── HYPNOTIC / DEEP ───────────────────────────────────────────────────────
  "donato dozzy": ["Hypnotic Techno", "Dub Techno"],
  "jeff mills": ["Hypnotic Techno", "Detroit Techno"],
  "answer code request": ["Hypnotic Techno", "Dark Techno"],
  "mike dehnert": ["Dub Techno", "Deep Techno"],
  deepchord: ["Dub Techno", "Ambient Techno"],
  "basic channel": ["Dub Techno", "Minimal Techno"],
  lucy: ["Deep Techno", "Dub Techno"],
  flug: ["Dark Techno", "Hypnotic Techno"],
  "kangding ray": ["Dark Techno", "Atmospheric Techno"],
  recondite: ["Melodic Techno", "Deep Techno"],
  "roll dann": ["Hypnotic Techno", "Minimal Techno"],
  "setaoc mass": ["Hypnotic Techno", "Dark Techno"],

  // ── MINIMAL / MICRO ───────────────────────────────────────────────────────
  "richie hawtin": ["Minimal Techno", "Acid Techno"],
  "ricardo villalobos": ["Minimal Techno", "Groovy Techno"],
  zip: ["Minimal Techno", "Micro Techno"],
  "model 500": ["Detroit Techno", "Electro Techno"],
  "dj koze": ["Groovy Techno", "Minimal Techno"],
  vilod: ["Minimal Techno", "Deep Techno"],

  // ── ACID / ELECTRO ────────────────────────────────────────────────────────
  "dave clarke": ["Acid Techno", "Driving Techno"],
  "d.a.v.e. the drummer": ["Acid Techno", "Hard Techno"],
  "luke slater": ["Acid Techno", "Warehouse Techno"],
  "tin man": ["Acid Techno", "Experimental Techno"],
  "juan atkins": ["Detroit Techno", "Electro Techno"],
  drexciya: ["Electro Techno", "Detroit Techno"],
  "dj rush": ["Acid Techno", "Hard Techno"],
  "mike dred": ["Acid Techno", "Experimental Techno"],
  legowelt: ["Analogue Techno", "Electro Techno"],
  "aphex twin": ["Experimental Techno", "Analogue Techno"],
  autechre: ["Experimental Techno", "Modular Techno"],

  // ── GROOVY / FUNKY ────────────────────────────────────────────────────────
  "anfisa letyago": ["Groovy Techno", "Groove Techno"],
  wehbba: ["Groove Techno", "Driving Techno"],
  coyu: ["Groove Techno", "Driving Techno"],
  "rico casazza": ["Groove Techno", "Funky Techno"],
  "dj hyperactive": ["Groove Techno", "Groovy Techno"],
  drumcomplex: ["Groove Techno", "Driving Techno"],
  "the advent": ["Driving Techno", "Groove Techno"],
  "dj rolando": ["Detroit Techno", "Groove Techno"],

  // ── MELODIC / PROGRESSIVE ─────────────────────────────────────────────────
  "tale of us": ["Melodic Techno", "Progressive Techno"],
  innellea: ["Melodic Techno", "Progressive Techno"],
  "stephan bodzin": ["Melodic Techno", "Progressive Techno"],
  "mind against": ["Progressive Techno", "Melodic Techno"],
  klangkuenstler: ["Melodic Techno", "Hypnotic Techno"],
  "boris brejcha": ["Melodic Techno", "Progressive Techno"],
  "edu imbernon": ["Melodic Techno", "Progressive Techno"],
  "miss monique": ["Progressive Techno", "Melodic Techno"],
  anna: ["Melodic Techno", "Driving Techno"],
  "sam shure": ["Melodic Techno", "Deep Techno"],
  "paul denton": ["Progressive Techno", "Trance-Inflected Techno"],

  // ── BREAKBEAT / UK ────────────────────────────────────────────────────────
  actress: ["Breakbeat Techno", "Experimental Techno"],
  tessela: ["Breakbeat Techno", "UK Techno"],
  pariah: ["UK Techno", "Breakbeat Techno"],
  "oil gang": ["UK Techno", "Hard Techno"],
  "riz la teef": ["UK Techno", "Rave Breaks"],

  // ── EXPERIMENTAL / MODULAR ────────────────────────────────────────────────
  "demdike stare": ["Experimental Techno", "Dark Techno"],
  raime: ["Experimental Techno", "Industrial Techno"],
  "vatican shadow": ["Experimental Techno", "Industrial Techno"],
  emptyset: ["Experimental Techno", "Noise Techno"],
  nkisi: ["Experimental Techno", "Hypnotic Techno"],
  ziur: ["Experimental Techno", "Hard Techno"],

  // ── TEKNO / FREE PARTY ────────────────────────────────────────────────────
  "spiral tribe": ["Tekno", "Rave Techno"],
  "lenny dee": ["Tekno", "Gabber Techno"],
  "dj producer": ["Tekno", "Hard Techno"],

  // ── OLD SCHOOL ────────────────────────────────────────────────────────────
  "joey beltram": ["90s Techno", "Classic Rave"],
  "human resource": ["Classic Rave", "90s Techno"],
  "the prodigy": ["Classic Rave", "Rave Breaks"],
  "marco remus": ["Old School Techno", "Acid Techno"],
  westbam: ["Old School Techno", "Classic Rave"],
  "sven väth": ["Old School Techno", "Acid Techno"],
  "sven vath": ["Old School Techno", "Acid Techno"],
  hardfloor: ["Acid Techno", "Old School Techno"],

  // ── DETROIT ───────────────────────────────────────────────────────────────
  "carl craig": ["Detroit Techno", "Groove Techno"],
  "underground resistance": ["Detroit Techno", "Hypnotic Techno"],
  "robert hood": ["Minimal Techno", "Detroit Techno"],
  "derrick may": ["Detroit Techno", "Classic Rave"],
  "kevin saunderson": ["Detroit Techno", "Classic Rave"],
  "kenny larkin": ["Detroit Techno", "Groove Techno"],
  "stacey pullen": ["Detroit Techno", "Groove Techno"],
};

// ---------------------------------------------------------------------------
// VENUE → styles — Prague venues expanded with more detail
// ---------------------------------------------------------------------------
const VENUE_STYLE_MAP: Record<string, AllowedStyle[]> = {
  // ── PRAGA ──────────────────────────────────────────────────────────────────
  // Ankali — referente experimental/oscuro de Praga, planta baja industrial
  ankali: ["Dark Techno", "Experimental Techno"],
  // Cross Club — multi-planta, mezcla de estilos, muy conocido
  "cross club": ["Groove Techno", "Hard Techno"],
  // Meet Factory — espacio artístico, experimental y underground
  "meet factory": ["Experimental Techno", "Deep Techno"],
  // Sasazu — club grande, más comercial, sonido peak-time
  sasazu: ["Peak-Time Techno", "Driving Techno"],
  // Industrial Palace — el más grande, para eventos masivos
  "industrial palace": ["Industrial Techno", "Warehouse Techno"],
  // Pragovka — nave industrial reconvertida, sonido muy warehouse
  pragovka: ["Warehouse Techno", "Raw Techno"],
  // Chapeau Rouge — sótano oscuro en el centro, duro y oscuro
  "chapeau rouge": ["Hard Techno", "Dark Techno"],
  // Světovar / Světovar Brno
  "světovar": ["Warehouse Techno", "Dark Techno"],
  svetovar: ["Warehouse Techno", "Dark Techno"],
  // Palác Akropolis — sala histórica, más alternativo y groovy
  "palác akropolis": ["Groove Techno", "Experimental Techno"],
  "palac akropolis": ["Groove Techno", "Experimental Techno"],
  akropolis: ["Groove Techno", "Experimental Techno"],
  // Storm Club — techno duro y peak-time
  "storm club": ["Hard Techno", "Peak-Time Techno"],
  // Nova Chmelnice
  "nova chmelnice": ["Driving Techno", "Peak-Time Techno"],
  "nová chmelnice": ["Driving Techno", "Peak-Time Techno"],
  // Club Matrix
  "club matrix": ["Peak-Time Techno", "Driving Techno"],
  matrix: ["Peak-Time Techno", "Driving Techno"],
  // Klub Lávka — junto al río, más comercial
  "klub lavka": ["Club Techno", "Melodic Techno"],
  "lávka": ["Club Techno", "Melodic Techno"],
  lavka: ["Club Techno", "Melodic Techno"],
  // Futurum — sala grande para eventos internacionales
  futurum: ["Peak-Time Techno", "Driving Techno"],
  "klub futurum": ["Peak-Time Techno", "Driving Techno"],
  // Výstaviště / Exhibition Grounds (grandes festivales)
  "výstaviště": ["Warehouse Techno", "Peak-Time Techno"],
  vystaviste: ["Warehouse Techno", "Peak-Time Techno"],
  // Kasárna Karlín — patio exterior, más relajado y groovy
  "kasarna karlin": ["Groove Techno", "Atmospheric Techno"],
  "kasárna karlín": ["Groove Techno", "Atmospheric Techno"],
  // Kulturní centrum Zahrada
  zahrada: ["Experimental Techno", "Deep Techno"],
  // Planetarium Praha (eventos especiales)
  planetarium: ["Ambient Techno", "Drone Techno"],
  // Klub 007 Strahov — universitario, underground
  "klub 007": ["Hard Techno", "Groove Techno"],
  "007 strahov": ["Hard Techno", "Groove Techno"],
  // Biocel — underground, escena local
  biocel: ["Dark Techno", "Groove Techno"],
  // Vypustek (Brno, pero artistas que van a Praga)
  vypustek: ["Dark Techno", "Warehouse Techno"],
  // Bajkazyl
  bajkazyl: ["Groove Techno", "Experimental Techno"],
  // Centrum Prahy 2
  "centrum prahy": ["Driving Techno", "Peak-Time Techno"],
  // DROM
  drom: ["Experimental Techno", "Groove Techno"],
  // Holešovická tržnice (Hala 13, Hala 25 — grandes eventos)
  "holešovická tržnice": ["Warehouse Techno", "Peak-Time Techno"],
  "holesovicka trznice": ["Warehouse Techno", "Peak-Time Techno"],
  "hala 13": ["Warehouse Techno", "Industrial Techno"],
  "hala 25": ["Warehouse Techno", "Peak-Time Techno"],
  // Studio 54 Praha
  "studio 54": ["Club Techno", "Groove Techno"],
  // Vzorkovna
  vzorkovna: ["Groove Techno", "Funky Techno"],
  // Manifesto Market (outdoor)
  manifesto: ["Groove Techno", "Deep Techno"],

  // ── FESTIVALES CZ ─────────────────────────────────────────────────────────
  "signal festival": ["Experimental Techno", "Atmospheric Techno"],
  "united islands": ["Groove Techno", "Deep Techno"],
  "colours of ostrava": ["Melodic Techno", "Driving Techno"],
  "beats for love": ["Hard Techno", "Peak-Time Techno"],
  electrosoul: ["Deep Techno", "Groove Techno"],

  // ── ESPAÑA (por si la app se usa también allí) ─────────────────────────────
  fabrik: ["Hard Techno", "Peak-Time Techno"],
  "mondo disko": ["Groove Techno", "Driving Techno"],
  razzmatazz: ["Driving Techno", "Peak-Time Techno"],
  nitsa: ["Minimal Techno", "Experimental Techno"],
  moog: ["Acid Techno", "Groove Techno"],
  "sala apolo": ["Driving Techno", "Melodic Techno"],
  input: ["Hard Techno", "Industrial Techno"],
  "macarena club": ["Groove Techno", "Funky Techno"],
  "teatro kapital": ["Peak-Time Techno", "Driving Techno"],
  mondo: ["Groove Techno", "Funky Techno"],
  "sala but": ["Hard Techno", "Dark Techno"],
  lula: ["Groove Techno", "Deep Techno"],
};

const openaiClient = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;
const ollamaBaseUrl = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
const ollamaModel = process.env.OLLAMA_MODEL || "llama3.1:8b";
const aiProvider = (process.env.AI_PROVIDER || DEFAULT_AI_PROVIDER) as AiProvider;

function sanitizeSingleStyle(value: string): string {
  const cleaned = value.trim().replace(/^["']|["']$/g, "").split("\n")[0] ?? "";
  return ALLOWED_STYLES.includes(cleaned as AllowedStyle)
    ? (cleaned as AllowedStyle)
    : DEFAULT_TECHNO_STYLE;
}

/**
 * Scan raw model output for all known labels (longest-first to avoid
 * shorter substrings stealing the match). Deduplicates and caps at MAX_TAGS.
 */
function extractAllowedLabelsFromText(raw: string): string[] {
  if (!raw) return [DEFAULT_TECHNO_STYLE];

  const found: string[] = [];
  for (const style of STYLES_LONGEST_FIRST) {
    if (style === DEFAULT_TECHNO_STYLE) continue;
    if (raw.includes(style) && !found.includes(style)) {
      found.push(style);
      if (found.length >= MAX_TAGS) break;
    }
  }

  if (found.length > 0) return found;

  const fallback = sanitizeSingleStyle(raw);
  return [fallback];
}

function buildPrompt(
  title: string,
  description: string,
  djs: string[],
  venue: string
): string {
  return `
You classify electronic music events into techno sub-styles.
This app is used primarily in Prague (Czech Republic) and Spain.
Prefer descriptive, universally understood style names over scene-specific references when possible.

Allowed labels (use ONLY these, copy verbatim):
${ALLOWED_STYLES.filter((s) => s !== DEFAULT_TECHNO_STYLE).join(", ")}.

Rules:
- Output 1 to 3 labels from the list, comma-separated, most specific first.
- No explanation, no punctuation other than commas.
- NEVER output "Unknown Techno" — always infer the best match from the DJs' known sound.
- Use your knowledge of each DJ's discography and typical style to assign labels.
- Combine complementary styles when appropriate (e.g. "Schranz, Hard Techno").

Style hints (Prague/CZ scene):
- Ankali residents (Ioana, Mela, Nona, OZE) → Dark Techno, Hypnotic Techno, Experimental Techno
- Cross Club regulars (Huberta, Morky, Opi) → Groove Techno, Hard Techno
- Pragovka events → Warehouse Techno, Raw Techno
- Chapeau Rouge → Hard Techno, Dark Techno
- Industrial Palace → Warehouse Techno, Industrial Techno

Style hints (international):
- Surgeon, Ancient Methods, Perc, Regis, Henning Baer → Industrial Techno, Hard Techno
- Chris Liebing, Slam, Speedy J → Slamming Techno, Peak-Time Techno
- Charlotte de Witte, Amelie Lens, KI/KI, Alignment → Hard Techno, Peak-Time Techno
- Ben Klock, Marcel Dettmann, Shifted, Phase Fatale → Dark Techno, Warehouse Techno
- Blawan, Rebekah, D. Carbone → Industrial Techno, Experimental Techno
- Jeff Mills, Donato Dozzy, Answer Code Request, Drumcell → Hypnotic Techno
- Richie Hawtin, Ricardo Villalobos, Zip → Minimal Techno
- Tale Of Us, Mind Against, Stephan Bodzin, Innellea → Melodic Techno, Progressive Techno
- Objekt, Tessela, Actress → Breakbeat Techno, UK Techno
- Kobosil, Dave Clarke, Tin Man → Acid Techno, Berlin Techno
- Juan Atkins, Derrick May, Kevin Saunderson, Jeff Mills → Detroit Techno
- Schranz, industrial, hard fast German → Schranz, Hard Techno
- Groove, rolling, bouncy → Groove Techno
- Funk, jackin → Funky Techno, Jackin Techno
- Drive, big-room, main floor → Driving Techno, Peak-Time Techno
- Deep, dubby, spacious → Deep Techno, Dub Techno
- Progressive, long blends → Progressive Techno
- Acid, 303 → Acid Techno
- Minimal, stripped → Minimal Techno
- Rave, strobe, all-night → Rave Techno
- 90s, old school → 90s Techno, Old School Techno
- Warehouse, bunker → Warehouse Techno
- Free party, squat, tekno → Tekno
- EBM, body music, martial → EBM Techno
- Ambient, soundscape, drone → Ambient Techno, Drone Techno
- Breakbeat, breaks, 2-step → Breakbeat Techno
- Modular, generative, live synth → Modular Techno
- Noise, harsh, distortion → Noise Techno
- Trance, euphoric → Trance-Inflected Techno, Neotrance
- Gabber, 160bpm, hardcore → Gabber Techno, Terror Techno
- Shamanic, ritual, ceremonial → Shamanic Techno, Ritual Techno

Venue: ${venue || "Unknown"}
Event title: ${title || "No title."}
Event description: ${description || "No description."}
DJs: ${djs.length > 0 ? djs.join(", ") : "Not listed."}
`;
}

/** Match DJs against the lookup table; returns up to MAX_TAGS styles. */
function classifyByDjs(djs: string[]): string[] {
  const found: string[] = [];
  for (const dj of djs) {
    if (found.length >= MAX_TAGS) break;
    const key = dj.trim().toLowerCase();
    const styles = DJ_STYLE_MAP[key];
    if (!styles) continue;
    for (const s of styles) {
      if (found.length >= MAX_TAGS) break;
      if (!found.includes(s)) found.push(s);
    }
  }
  return found;
}

/** Match venue against the lookup table. */
function classifyByVenue(venue: string): string[] {
  const key = venue.trim().toLowerCase();
  return VENUE_STYLE_MAP[key] ?? [];
}

function classifyWithRules(
  title: string,
  description: string,
  djs: string[],
  venue: string
): string[] {
  const text = `${title} ${description} ${djs.join(" ")} ${venue}`.toLowerCase();

  const keywordRules: Array<{ style: AllowedStyle; keywords: string[] }> = [
    // Hard / fast
    { style: "Schranz", keywords: ["schranz"] },
    { style: "Gabber Techno", keywords: ["gabber", "gabba", "terror", "hardcore techno"] },
    { style: "Speed Techno", keywords: ["160 bpm", "170 bpm", "speed techno"] },
    { style: "Terror Techno", keywords: ["terror techno", "death techno"] },
    { style: "Banger Techno", keywords: ["banger", "bangers", "smashing"] },
    // Industrial / EBM
    { style: "EBM Techno", keywords: ["ebm", "body music", "neofolk industrial"] },
    { style: "Noise Techno", keywords: ["noise techno", "harsh noise", "power noise"] },
    { style: "Power Electronics Techno", keywords: ["power electronics"] },
    { style: "Post-Industrial Techno", keywords: ["post-industrial", "coldwave"] },
    // Free party
    { style: "Tekno", keywords: ["tekno", "free party", "squat", "free tekno", "traveller"] },
    // Ritual / shamanic
    { style: "Shamanic Techno", keywords: ["shamanic", "shaman", "tribal ritual", "flute"] },
    { style: "Ritual Techno", keywords: ["ritual", "ceremonial", "ceremony"] },
    // Modular / experimental
    { style: "Modular Techno", keywords: ["modular", "generative", "live synth", "modular synth"] },
    { style: "Experimental Techno", keywords: ["experimental techno", "avant", "a/v", "avant-garde"] },
    { style: "Leftfield Techno", keywords: ["leftfield", "deconstructed", "deconstructed club"] },
    // Electro / analogue
    { style: "Electro Techno", keywords: ["electro techno", "electro-influenced", "electro"] },
    { style: "Analogue Techno", keywords: ["analogue", "analog synth", "hardware only"] },
    { style: "Detroit Techno", keywords: ["detroit techno", "motown", "detroit sound"] },
    { style: "Berlin Techno", keywords: ["berlin techno", "berghain", "tresor", "ostgut"] },
    // Groovy
    { style: "Groovy Techno", keywords: ["groovy"] },
    { style: "Groove Techno", keywords: ["groove", "rolling", "bouncy", "swing", "shuffle"] },
    { style: "Chug Techno", keywords: ["chug", "chugging", "chuggy"] },
    { style: "Funky Techno", keywords: ["funky", "funk techno", "funky techno"] },
    { style: "Jackin Techno", keywords: ["jackin", "jack", "chicago"] },
    { style: "Pumping Techno", keywords: ["pumping", "pump"] },
    { style: "Tribal Techno", keywords: ["tribal"] },
    // UK / breaks
    { style: "UK Techno", keywords: ["uk techno", "u.k. techno", "uk sound"] },
    { style: "Breakbeat Techno", keywords: ["breakbeat", "2-step", "2step", "breaks techno"] },
    { style: "Rave Breaks", keywords: ["rave breaks", "oldskool breaks"] },
    { style: "Jungle Techno", keywords: ["jungle techno", "dnb techno", "drum and bass techno"] },
    // Driving / peak
    { style: "Slamming Techno", keywords: ["slamming", "slam techno"] },
    { style: "Driving Techno", keywords: ["driving techno", "main room", "big room"] },
    { style: "Peak-Time Techno", keywords: ["peak time", "peak-time", "prime time"] },
    { style: "Warehouse Techno", keywords: ["warehouse", "bunker", "vault", "industrial space"] },
    { style: "Raw Techno", keywords: ["raw techno", "rough cut", "raw sound"] },
    { style: "Floor Techno", keywords: ["floor filler", "floor techno", "dance floor"] },
    // Rave
    { style: "Dark Rave", keywords: ["dark rave"] },
    { style: "Rave Techno", keywords: ["rave techno", "strobe", "all-night", "all night"] },
    { style: "Classic Rave", keywords: ["classic rave", "oldskool rave", "old skool rave"] },
    { style: "90s Techno", keywords: ["90s", "90s techno", "nineties", "old school techno"] },
    { style: "Old School Techno", keywords: ["old school", "oldskool", "90s rave"] },
    // Deep / dub / ambient
    { style: "Dub Techno", keywords: ["dub techno", "dubby", "dub"] },
    { style: "Deep Techno", keywords: ["deep techno", "deep sound"] },
    { style: "Ambient Techno", keywords: ["ambient techno", "soundscape", "ambient"] },
    { style: "Atmospheric Techno", keywords: ["atmospheric", "cinematic", "filmic techno"] },
    { style: "Drone Techno", keywords: ["drone", "drone techno", "sustain"] },
    // Dark / industrial
    { style: "Dark Techno", keywords: ["dark techno", "pitch-black", "noir", "dark and heavy"] },
    { style: "Industrial Techno", keywords: ["industrial", "noise techno", "harsh techno"] },
    // Melodic / progressive / trance
    { style: "Melodic Techno", keywords: ["melodic techno", "melodic sound"] },
    { style: "Progressive Techno", keywords: ["progressive techno", "long blend"] },
    { style: "Trance-Inflected Techno", keywords: ["trance", "euphoric", "trancy"] },
    { style: "Neotrance", keywords: ["neotrance", "neo trance", "modern trance"] },
    { style: "Epic Techno", keywords: ["epic", "epic techno", "cinematic drop"] },
    // Hypnotic / minimal
    { style: "Hypnotic Techno", keywords: ["hypnotic", "locked groove", "hypnotisch"] },
    { style: "Minimal Techno", keywords: ["minimal techno", "minimal sound"] },
    { style: "Micro Techno", keywords: ["micro techno", "microhouse"] },
    { style: "Repetitive Techno", keywords: ["repetitive", "loop", "repetition"] },
    { style: "Locked Groove Techno", keywords: ["locked groove"] },
    // Acid
    { style: "Acid Techno", keywords: ["acid techno", "303", "tb-303", "acid"] },
    // Hard / general
    { style: "Hard Techno", keywords: ["hard techno", "hard as", "hard and fast"] },
    { style: "High-Energy Techno", keywords: ["high energy", "peak energy", "banger"] },
    // Psytechno / lo-fi
    { style: "Psytechno", keywords: ["psytechno", "psy techno", "psychedelic techno"] },
    { style: "Lo-Fi Techno", keywords: ["lo-fi", "lofi", "tape", "dusty"] },
    // Club / floor
    { style: "Club Techno", keywords: ["club techno", "commercial techno", "main stage"] },
  ];

  const found: string[] = [];

  // 1. Keyword rules against the full text
  for (const rule of keywordRules) {
    if (found.length >= MAX_TAGS) break;
    if (
      rule.keywords.some((kw) => text.includes(kw)) &&
      !found.includes(rule.style)
    ) {
      found.push(rule.style);
    }
  }
  if (found.length >= MAX_TAGS) return found;

  // 2. DJ-name lookup
  for (const style of classifyByDjs(djs)) {
    if (found.length >= MAX_TAGS) break;
    if (!found.includes(style)) found.push(style);
  }
  if (found.length >= MAX_TAGS) return found;

  // 3. Venue-based hint
  for (const style of classifyByVenue(venue)) {
    if (found.length >= MAX_TAGS) break;
    if (!found.includes(style)) found.push(style);
  }

  // 4. Absolute last resort
  if (found.length === 0) {
    return [GENERIC_FALLBACK_STYLE];
  }

  return found;
}

async function classifyWithOllama(prompt: string): Promise<string[]> {
  const response = await fetch(`${ollamaBaseUrl}/api/generate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model: ollamaModel,
      prompt,
      stream: false,
      options: { temperature: 0 },
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama request failed with status ${response.status}`);
  }

  const json = (await response.json()) as { response?: string };
  return extractAllowedLabelsFromText(json.response ?? "");
}

async function classifyWithOpenAi(prompt: string): Promise<string[]> {
  if (!openaiClient) {
    throw new Error("OpenAI API key missing");
  }

  const response = await openaiClient.responses.create({
    model: "gpt-4.1-mini",
    temperature: 0,
    max_output_tokens: 60,
    input: [
      {
        role: "system",
        content:
          "You are a strict music taxonomy classifier for techno sub-styles. Use your knowledge of each DJ to infer their sound. Output only comma-separated labels from the provided list. Never output Unknown Techno. This app serves a Prague and Spanish audience.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  return extractAllowedLabelsFromText(
    response.output_text || DEFAULT_TECHNO_STYLE
  );
}

/**
 * If AI returns only Unknown Techno (or nothing useful), fall through to
 * the rule + DJ + venue based classifier.
 */
function finalizeStyles(
  labels: string[],
  title: string,
  description: string,
  djs: string[],
  venue: string
): string[] {
  const isUnknownOnly =
    labels.length === 1 && labels[0] === DEFAULT_TECHNO_STYLE;
  if (!isUnknownOnly) return labels;
  return classifyWithRules(title, description, djs, venue);
}

export async function classifyTechnoStyle({
  title = "",
  description,
  djs,
  venue = "",
}: ClassifyInput): Promise<string[]> {
  const prompt = buildPrompt(title, description, djs, venue);

  try {
    if (aiProvider === "ollama") {
      return finalizeStyles(
        await classifyWithOllama(prompt),
        title,
        description,
        djs,
        venue
      );
    }

    if (aiProvider === "openai") {
      return finalizeStyles(
        await classifyWithOpenAi(prompt),
        title,
        description,
        djs,
        venue
      );
    }

    // Free mode: try local Ollama, fall back to rule + DJ + venue classifier.
    try {
      return finalizeStyles(
        await classifyWithOllama(prompt),
        title,
        description,
        djs,
        venue
      );
    } catch {
      return classifyWithRules(title, description, djs, venue);
    }
  } catch (error) {
    console.error("Techno style classification error:", error);
    return classifyWithRules(title, description, djs, venue);
  }
}
