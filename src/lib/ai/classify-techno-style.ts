interface ClassifyInput {
  title?: string;
  description: string;
  djs: string[];
  venue?: string;
}

import OpenAI from "openai";

const DEFAULT_TECHNO_STYLE = "Unknown Techno";
const GENERIC_FALLBACK_STYLE = "Warehouse Techno";
const DEFAULT_AI_PROVIDER = "free";
const MAX_TAGS = 3;

const ALLOWED_STYLES = [
  // Hard / fast
  "Schranz",
  "Hard Techno",
  "Slamming Techno",
  "Speed Techno",
  "High-Energy Techno",
  // Peak / driving
  "Peak-Time Techno",
  "Driving Techno",
  "Warehouse Techno",
  "Raw Techno",
  "Rave Techno",
  "Dark Rave",
  // Groovy / funk
  "Groovy Techno",
  "Groove Techno",
  "Chug Techno",
  "Funky Techno",
  "Tribal Techno",
  // UK / breaks
  "UK Techno",
  "Breakbeat Techno",
  // Dark / industrial
  "Dark Techno",
  "Industrial Techno",
  "EBM Techno",
  "Ritual Techno",
  // Deep / dub / ambient
  "Deep Techno",
  "Dub Techno",
  "Ambient Techno",
  // Melodic / progressive / trance
  "Melodic Techno",
  "Progressive Techno",
  "Trance-Inflected Techno",
  // Hypnotic / minimal / micro
  "Hypnotic Techno",
  "Minimal Techno",
  "Micro Techno",
  // Acid / electro
  "Acid Techno",
  "Electro Techno",
  // Experimental / niche
  "Experimental Techno",
  "Leftfield Techno",
  "Modular Techno",
  "Lo-Fi Techno",
  "Tekno",
  // Old school
  "Old School Techno",
  // Fallback
  "Unknown Techno",
] as const;

type AllowedStyle = (typeof ALLOWED_STYLES)[number];
type AiProvider = "free" | "ollama" | "openai";

/** Longest labels first so "Slamming Techno" wins over "Techno". */
const STYLES_LONGEST_FIRST = [...ALLOWED_STYLES].sort(
  (a, b) => b.length - a.length
);

// ---------------------------------------------------------------------------
// DJ → styles lookup (normalized lowercase artist name → up to 2 styles)
// Covers the most common artists in European techno club circuits.
// ---------------------------------------------------------------------------
const DJ_STYLE_MAP: Record<string, AllowedStyle[]> = {
  // Schranz / Hard
  surgeon: ["Industrial Techno", "Hard Techno"],
  alignment: ["Hard Techno", "Schranz"],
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
  // Slamming / driving
  "chris liebing": ["Slamming Techno", "Hard Techno"],
  slam: ["Slamming Techno", "Peak-Time Techno"],
  "speedy j": ["Slamming Techno", "Experimental Techno"],
  truncate: ["Peak-Time Techno", "Driving Techno"],
  "dax j": ["Driving Techno", "Peak-Time Techno"],
  "alan fitzpatrick": ["Driving Techno", "Peak-Time Techno"],
  "enrico sangiuliano": ["Peak-Time Techno", "Melodic Techno"],
  "joseph capriati": ["Driving Techno", "Peak-Time Techno"],
  // Industrial / EBM / dark
  "ancient methods": ["Industrial Techno", "Dark Techno"],
  rebekah: ["Dark Techno", "Industrial Techno"],
  blawan: ["Industrial Techno", "Experimental Techno"],
  "d. carbone": ["Industrial Techno", "Dark Techno"],
  "d.carbone": ["Industrial Techno", "Dark Techno"],
  "henning baer": ["Industrial Techno", "Dark Techno"],
  regis: ["Industrial Techno", "Raw Techno"],
  "phase fatale": ["Hypnotic Techno", "Dark Techno"],
  ctrls: ["Dark Techno", "Industrial Techno"],
  drumcell: ["Dark Techno", "Hypnotic Techno"],
  "oscar mulero": ["Dark Techno", "Hypnotic Techno"],
  // Dark / warehouse / raw
  "ben klock": ["Dark Techno", "Warehouse Techno"],
  "marcel dettmann": ["Dark Techno", "Warehouse Techno"],
  "anthony parasole": ["Warehouse Techno", "Raw Techno"],
  "mike parker": ["Hypnotic Techno", "Deep Techno"],
  skudge: ["Warehouse Techno", "Raw Techno"],
  "shifted": ["Dark Techno", "Warehouse Techno"],
  "rrose": ["Experimental Techno", "Dark Techno"],
  "objekt": ["Breakbeat Techno", "Dark Techno"],
  // Hypnotic / deep
  "donato dozzy": ["Hypnotic Techno", "Dub Techno"],
  "jeff mills": ["Hypnotic Techno", "Peak-Time Techno"],
  "answer code request": ["Hypnotic Techno", "Dark Techno"],
  "planetary assault systems": ["Hypnotic Techno", "Warehouse Techno"],
  "mike dehnert": ["Dub Techno", "Deep Techno"],
  deepchord: ["Dub Techno", "Ambient Techno"],
  "basic channel": ["Dub Techno", "Minimal Techno"],
  "lucy": ["Deep Techno", "Dub Techno"],
  "flug": ["Dark Techno", "Hypnotic Techno"],
  "kobosil": ["Dark Techno", "Acid Techno"],
  // Minimal / micro
  "richie hawtin": ["Minimal Techno", "Acid Techno"],
  "ricardo villalobos": ["Minimal Techno", "Groovy Techno"],
  "zip": ["Minimal Techno", "Micro Techno"],
  "model 500": ["Deep Techno", "Electro Techno"],
  // Acid / electro
  "dave clarke": ["Acid Techno", "Driving Techno"],
  "d.a.v.e. the drummer": ["Acid Techno", "Hard Techno"],
  "luke slater": ["Acid Techno", "Warehouse Techno"],
  "tin man": ["Acid Techno", "Experimental Techno"],
  "juan atkins": ["Electro Techno", "Deep Techno"],
  "drexciya": ["Electro Techno", "Deep Techno"],
  // Groovy / funky
  "dj hyperactive": ["Groove Techno", "Groovy Techno"],
  "anfisa letyago": ["Groovy Techno", "Groove Techno"],
  "wehbba": ["Groove Techno", "Driving Techno"],
  "joyhauser": ["Hard Techno", "Groove Techno"],
  // Melodic / progressive
  "tale of us": ["Melodic Techno", "Progressive Techno"],
  "recondite": ["Melodic Techno", "Deep Techno"],
  "innellea": ["Melodic Techno", "Progressive Techno"],
  "stephan bodzin": ["Melodic Techno", "Progressive Techno"],
  "mind against": ["Progressive Techno", "Melodic Techno"],
  "klangkuenstler": ["Melodic Techno", "Hypnotic Techno"],
  "boris brejcha": ["Melodic Techno", "Progressive Techno"],
  "adam beyer": ["Driving Techno", "Peak-Time Techno"],
  "nicole moudaber": ["Dark Techno", "Driving Techno"],
  // Breakbeat / UK
  "actress": ["Breakbeat Techno", "Experimental Techno"],
  "tessela": ["Breakbeat Techno", "UK Techno"],
  "pariah": ["UK Techno", "Breakbeat Techno"],
  "oil gang": ["UK Techno", "Hard Techno"],
  // Experimental
  "shackleton": ["Experimental Techno", "Dub Techno"],
  "demdike stare": ["Experimental Techno", "Dark Techno"],
  "raime": ["Experimental Techno", "Industrial Techno"],
  "vatican shadow": ["Experimental Techno", "Industrial Techno"],
  // Old school
  "joey beltram": ["Old School Techno", "Rave Techno"],
  "human resource": ["Old School Techno", "Rave Techno"],
  "the prodigy": ["Rave Techno", "Old School Techno"],
  "marco remus": ["Old School Techno", "Acid Techno"],
};

// ---------------------------------------------------------------------------
// Venue → default styles for known Prague/CZ venues (normalized lowercase)
// ---------------------------------------------------------------------------
const VENUE_STYLE_MAP: Record<string, AllowedStyle[]> = {
  ankali: ["Dark Techno", "Experimental Techno"],
  "cross club": ["Groove Techno", "Hard Techno"],
  "meet factory": ["Experimental Techno", "Deep Techno"],
  "sasazu": ["Peak-Time Techno", "Driving Techno"],
  "industrial palace": ["Industrial Techno", "Warehouse Techno"],
  pragovka: ["Warehouse Techno", "Raw Techno"],
  "chapeau rouge": ["Hard Techno", "Groove Techno"],
  "světovar": ["Warehouse Techno", "Dark Techno"],
  "svetovar": ["Warehouse Techno", "Dark Techno"],
  "palác akropolis": ["Groove Techno", "Deep Techno"],
  "palac akropolis": ["Groove Techno", "Deep Techno"],
  "storm club": ["Hard Techno", "Peak-Time Techno"],
  "nova chmelnice": ["Driving Techno", "Peak-Time Techno"],
  "club matrix": ["Peak-Time Techno", "Driving Techno"],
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

Allowed labels (use ONLY these, copy verbatim):
${ALLOWED_STYLES.filter((s) => s !== DEFAULT_TECHNO_STYLE).join(", ")}.

Rules:
- Output 1 to 3 labels from the list, comma-separated, most specific first.
- No explanation, no punctuation other than commas.
- NEVER output "Unknown Techno" — always infer the best match from the DJs' known sound.
- Use your knowledge of each DJ's discography and typical style to assign labels.
- Combine complementary styles when appropriate (e.g. "Schranz, Hard Techno").

Style hints:
- Surgeon, Ancient Methods, Perc, Regis, Henning Baer → Industrial Techno, Hard Techno
- Chris Liebing, Slam, Speedy J → Slamming Techno, Peak-Time Techno
- Charlotte de Witte, Amelie Lens, KI/KI, Alignment → Hard Techno, Peak-Time Techno
- Ben Klock, Marcel Dettmann, Shifted, Phase Fatale → Dark Techno, Warehouse Techno
- Blawan, Rebekah, D. Carbone → Industrial Techno, Experimental Techno
- Jeff Mills, Donato Dozzy, Answer Code Request, Drumcell → Hypnotic Techno
- Richie Hawtin, Ricardo Villalobos, Zip → Minimal Techno
- Tale Of Us, Mind Against, Stephan Bodzin, Innellea → Melodic Techno, Progressive Techno
- Objekt, Tessela, Actress → Breakbeat Techno, UK Techno
- Kobosil, Dave Clarke, Tin Man → Acid Techno
- Schranz, industrial hard fast German → Schranz, Hard Techno
- Groove, rolling, bouncy → Groove Techno or Groovy Techno
- Funk, jackin → Funky Techno
- Drive, big-room, main floor → Driving Techno, Peak-Time Techno
- Deep, dubby, spacious → Deep Techno, Dub Techno
- Progressive, long blends → Progressive Techno
- Acid, 303 → Acid Techno
- Minimal, stripped → Minimal Techno
- Rave, strobe, all-night → Rave Techno
- 90s, old school → Old School Techno
- Warehouse, bunker → Warehouse Techno
- Free party, squat → Tekno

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
    { style: "Schranz", keywords: ["schranz"] },
    { style: "EBM Techno", keywords: ["ebm", "body music"] },
    { style: "Tekno", keywords: ["tekno", "free party", "squat", "free tekno"] },
    { style: "Ritual Techno", keywords: ["ritual", "shamanic", "ceremonial"] },
    { style: "Modular Techno", keywords: ["modular", "generative", "live synth"] },
    { style: "Electro Techno", keywords: ["electro techno", "electro-influenced"] },
    { style: "Slamming Techno", keywords: ["slamming", "slam techno"] },
    { style: "Groovy Techno", keywords: ["groovy"] },
    { style: "Groove Techno", keywords: ["groove", "rolling", "bouncy", "swing", "shuffle"] },
    { style: "Chug Techno", keywords: ["chug", "chugging", "chuggy"] },
    { style: "Funky Techno", keywords: ["funky", "jackin", "funk techno"] },
    { style: "Driving Techno", keywords: ["driving techno", "main room", "big room"] },
    { style: "Tribal Techno", keywords: ["tribal"] },
    { style: "Dark Rave", keywords: ["dark rave"] },
    { style: "Rave Techno", keywords: ["rave techno", "strobe", "all-night"] },
    { style: "UK Techno", keywords: ["uk techno", "u.k. techno", "uk sound"] },
    { style: "Trance-Inflected Techno", keywords: ["trance", "euphoric", "trancy"] },
    { style: "Progressive Techno", keywords: ["progressive techno", "long blend"] },
    { style: "Deep Techno", keywords: ["deep techno", "deep sound"] },
    { style: "Dub Techno", keywords: ["dub techno", "dubby"] },
    { style: "Dark Techno", keywords: ["dark techno", "pitch-black", "noir"] },
    { style: "Ambient Techno", keywords: ["ambient techno", "soundscape"] },
    { style: "Breakbeat Techno", keywords: ["breakbeat", "2-step", "2step"] },
    { style: "Lo-Fi Techno", keywords: ["lo-fi", "lofi", "tape", "dusty"] },
    { style: "Acid Techno", keywords: ["acid techno", "303", "tb-303"] },
    { style: "Micro Techno", keywords: ["micro techno", "microhouse"] },
    { style: "Minimal Techno", keywords: ["minimal techno", "minimal sound"] },
    { style: "Melodic Techno", keywords: ["melodic techno", "melodic sound"] },
    { style: "Hypnotic Techno", keywords: ["hypnotic", "locked groove"] },
    { style: "Industrial Techno", keywords: ["industrial", "noise techno", "harsh"] },
    { style: "Leftfield Techno", keywords: ["leftfield", "deconstructed"] },
    { style: "Experimental Techno", keywords: ["experimental techno", "avant", "a/v"] },
    { style: "High-Energy Techno", keywords: ["high energy", "peak energy", "banger"] },
    { style: "Speed Techno", keywords: ["160 bpm", "170 bpm", "gabba", "gabber"] },
    { style: "Old School Techno", keywords: ["old school", "oldskool", "90s rave"] },
    { style: "Hard Techno", keywords: ["hard techno", "hard as"] },
    { style: "Peak-Time Techno", keywords: ["peak time", "peak-time", "prime time"] },
    { style: "Warehouse Techno", keywords: ["warehouse", "bunker", "vault"] },
    { style: "Raw Techno", keywords: ["raw techno", "rough cut"] },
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

  // 4. Absolute last resort — never leave it empty or Unknown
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
          "You are a strict music taxonomy classifier for techno sub-styles. Use your knowledge of each DJ to infer their sound. Output only comma-separated labels from the provided list. Never output Unknown Techno.",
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
