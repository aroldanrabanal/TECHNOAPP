interface ClassifyInput {
  title?: string;
  description: string;
  djs: string[];
}

import OpenAI from "openai";

const DEFAULT_TECHNO_STYLE = "Unknown Techno";
const DEFAULT_AI_PROVIDER = "free";

/** Wider catalogue so Ollama/OpenAI can pick a precise sub-style (incl. groove, schranz, etc.). */
const ALLOWED_STYLES = [
  "Detroit Techno",
  "Berlin Techno",
  "UK Techno",
  "Peak-Time Techno",
  "Hypnotic Techno",
  "Hard Techno",
  "Schranz",
  "Rave Techno",
  "Raw Techno",
  "Warehouse Techno",
  "Acid Techno",
  "Dub Techno",
  "Deep Techno",
  "Dark Techno",
  "Minimal Techno",
  "Micro Techno",
  "Melodic Techno",
  "Groove Techno",
  "Groovy Techno",
  "Driving Techno",
  "Chug Techno",
  "Funky Techno",
  "Tribal Techno",
  "Industrial Techno",
  "EBM Techno",
  "Lo-Fi Techno",
  "Breakbeat Techno",
  "Trance-Inflected Techno",
  "Progressive Techno",
  "Ambient Techno",
  "Old School Techno",
  "High-Energy Techno",
  "Speed Techno",
  "Experimental Techno",
  "Leftfield Techno",
  "Unknown Techno",
] as const;

type AllowedStyle = (typeof ALLOWED_STYLES)[number];
type AiProvider = "free" | "ollama" | "openai";

/** Longest labels first so "Trance-Inflected Techno" wins over "Techno". */
const STYLES_LONGEST_FIRST = [...ALLOWED_STYLES].sort(
  (a, b) => b.length - a.length
);

const openaiClient = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;
const ollamaBaseUrl = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
const ollamaModel = process.env.OLLAMA_MODEL || "llama3.1:8b";
const aiProvider = (process.env.AI_PROVIDER || DEFAULT_AI_PROVIDER) as AiProvider;

function sanitizeStyle(value: string): string {
  const cleaned = value.trim().replace(/^["']|["']$/g, "").split("\n")[0] ?? "";
  return ALLOWED_STYLES.includes(cleaned as AllowedStyle)
    ? (cleaned as AllowedStyle)
    : DEFAULT_TECHNO_STYLE;
}

/** Accepts chatty model output: finds first known label substring, else exact first line. */
function extractAllowedLabelFromText(raw: string): string {
  if (!raw) {
    return DEFAULT_TECHNO_STYLE;
  }
  for (const style of STYLES_LONGEST_FIRST) {
    if (raw.includes(style)) {
      return style;
    }
  }
  return sanitizeStyle(raw);
}

function buildPrompt(title: string, description: string, djs: string[]): string {
  return `
You classify electronic music events into ONE exact label from this list (copy it verbatim):
${ALLOWED_STYLES.join(", ")}.

Rules:
- Output ONLY that label, one line, no punctuation, no explanation.
- Prefer a specific sub-style over "Unknown Techno" when the title/venue/DJs give any hint.
- Spread choices across the list: do not default everything to "Raw Techno" or "Berlin Techno".

Style hints (map loose language to the closest label above):
- Groove, groovy, bouncy, rolling, swing, shuffle -> Groove Techno or Groovy Techno
- Funk, jackin, party house-leaning -> Funky Techno
- Chug, chugging, heads-down 4/4 -> Chug Techno
- Drive, big-room energy, main hours -> Driving Techno or Peak-Time Techno
- Schranz, hard as nails, 150+ -> Schranz or Hard Techno
- Rave, strobe, all-night -> Rave Techno
- UK, breaks, UK sound -> UK Techno
- Trance, anthem, breakdowns in techno -> Trance-Inflected Techno
- Progressive, long blends -> Progressive Techno
- Deep, dubby chords, space -> Deep Techno, Dub Techno, or Ambient Techno
- Dark, pitch-black, no melody -> Dark Techno
- Loops, drones, trancey minimal -> Hypnotic Techno
- Acid, 303 -> Acid Techno
- Minimal, micro, reduced -> Minimal Techno or Micro Techno
- Industrial, EBM, noise -> Industrial Techno or EBM Techno
- Lo-fi, tape, dusty -> Lo-Fi Techno
- Breaks, breaks-in-techno -> Breakbeat Techno
- Berghain, Berlin club trope -> Berlin Techno
- Chicago/Detroit lineage -> Detroit Techno
- Warehouse, bunker (venue tone) -> Warehouse Techno or Raw Techno
- Schranz-adjacent fast German -> Schranz
- Experimental, weird, A/V -> Experimental Techno or Leftfield Techno
- 90s, classic -> Old School Techno
- Fast, sprint -> Speed Techno or High-Energy Techno

Event title:
${title || "No title available."}

Event description:
${description || "No description available."}

DJs:
${djs.length > 0 ? djs.join(", ") : "No DJs listed."}
`;
}

function classifyWithRules(title: string, description: string, djs: string[]): string {
  const text = `${title} ${description} ${djs.join(" ")}`.toLowerCase();

  // Order matters: more specific phrases and niche styles first; generic "raw/warehouse" last.
  const rules: Array<{ style: AllowedStyle; keywords: string[] }> = [
    { style: "Schranz", keywords: ["schranz"] },
    { style: "EBM Techno", keywords: ["ebm", "body music"] },
    { style: "Groovy Techno", keywords: ["groovy"] },
    {
      style: "Groove Techno",
      keywords: [
        "groove",
        "rolling",
        "bouncy",
        "swing",
        "shuffle",
        "shuffle techno",
        "groove techno",
      ],
    },
    { style: "Chug Techno", keywords: ["chug", "chugging", "chuggy"] },
    { style: "Funky Techno", keywords: ["funky", "jackin", "jackin techno", "funk"] },
    { style: "Driving Techno", keywords: ["driving", "main room", "mainroom", "big room techno"] },
    { style: "Tribal Techno", keywords: ["tribal", "tribal techno", "percussive", "tribal perc"] },
    { style: "Rave Techno", keywords: ["rave", "rave techno", "strobe", "all night long", "all-night"] },
    { style: "UK Techno", keywords: ["uk techno", "u.k. techno", "uk sound"] },
    {
      style: "Trance-Inflected Techno",
      keywords: ["trance", "uplift", "breakdown", "euphoric trance", "trancy"],
    },
    { style: "Progressive Techno", keywords: ["progressive", "long blend", "journey", "journey set"] },
    { style: "Deep Techno", keywords: ["deep techno", "deep", "deeper", "low-end"] },
    { style: "Dub Techno", keywords: ["dub techno", "dubby", "dub", "chord stabs", "dub chord"] },
    { style: "Dark Techno", keywords: ["dark techno", "pitch black", "pitch-black", "noir"] },
    { style: "Ambient Techno", keywords: ["ambient techno", "drone", "droning", "soundscape"] },
    { style: "Breakbeat Techno", keywords: ["breakbeat", "breaks", "2-step", "2step"] },
    { style: "Lo-Fi Techno", keywords: ["lo-fi", "lofi", "tape", "dusty", "crackl"] },
    { style: "Acid Techno", keywords: ["acid", "303", "tb-303", "acidline", "acid line"] },
    { style: "Micro Techno", keywords: ["micro", "micro techno", "microhouse", "reduced", "reduction"] },
    { style: "Minimal Techno", keywords: ["minimal", "minim", "minima", "stripped"] },
    { style: "Melodic Techno", keywords: ["melodic", "emotive", "emotional", "synth lead"] },
    { style: "Hypnotic Techno", keywords: ["hypnotic", "hypnosis", "looping", "locked groove"] },
    { style: "Detroit Techno", keywords: ["detroit", "motor city", "juan atkins", "derrick may"] },
    { style: "Berlin Techno", keywords: ["berlin", "berghain", "tresor", "ostgut", "kitkat"] },
    { style: "Industrial Techno", keywords: ["industrial", "noise", "harsh", "screams", "metal perc"] },
    { style: "Leftfield Techno", keywords: ["leftfield", "deconstructed", "decon", "weird techno"] },
    { style: "Experimental Techno", keywords: ["experimental", "avant", "A/V", "a/v", "art techno"] },
    { style: "High-Energy Techno", keywords: ["high energy", "hype", "peak energy", "banger", "bangers"] },
    { style: "Speed Techno", keywords: ["160", "bpm 160", "170 bpm", "faster", "gabba", "gabber"] },
    { style: "Old School Techno", keywords: ["old school", "oldskool", "90s", "nineties", "rave 90s"] },
    { style: "Hard Techno", keywords: ["hard techno", "harder", "hard as", "gabber", "tekno"] },
    { style: "Peak-Time Techno", keywords: ["peak time", "peak-time", "prime time", "festival", "festival set"] },
    { style: "Warehouse Techno", keywords: ["warehouse", "bunker", "vault"] },
    { style: "Raw Techno", keywords: ["raw techno", "unpolished", "rough cut"] },
  ];

  for (const rule of rules) {
    if (rule.keywords.some((keyword) => text.includes(keyword))) {
      return rule.style;
    }
  }

  return DEFAULT_TECHNO_STYLE;
}

async function classifyWithOllama(prompt: string): Promise<string> {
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
  return extractAllowedLabelFromText(json.response ?? "");
}

async function classifyWithOpenAi(prompt: string): Promise<string> {
  if (!openaiClient) {
    throw new Error("OpenAI API key missing");
  }

  const response = await openaiClient.responses.create({
    model: "gpt-4.1-mini",
    temperature: 0,
    max_output_tokens: 30,
    input: [
      {
        role: "system",
        content:
          "You are a strict music taxonomy classifier for techno substyles.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  return extractAllowedLabelFromText(
    response.output_text || DEFAULT_TECHNO_STYLE
  );
}

/** If the model is unsure, let keyword rules add a second opinion. */
function finalizeStyle(
  label: string,
  title: string,
  description: string,
  djs: string[]
): string {
  if (label !== DEFAULT_TECHNO_STYLE) {
    return label;
  }
  return classifyWithRules(title, description, djs);
}

export async function classifyTechnoStyle({
  title = "",
  description,
  djs,
}: ClassifyInput): Promise<string> {
  const prompt = buildPrompt(title, description, djs);

  try {
    if (aiProvider === "ollama") {
      return finalizeStyle(
        await classifyWithOllama(prompt),
        title,
        description,
        djs
      );
    }

    if (aiProvider === "openai") {
      return finalizeStyle(
        await classifyWithOpenAi(prompt),
        title,
        description,
        djs
      );
    }

    // Free mode: first try local Ollama, then no-cost heuristic classifier.
    try {
      return finalizeStyle(
        await classifyWithOllama(prompt),
        title,
        description,
        djs
      );
    } catch {
      return classifyWithRules(title, description, djs);
    }
  } catch (error) {
    console.error("Techno style classification error:", error);
    return classifyWithRules(title, description, djs);
  }
}
