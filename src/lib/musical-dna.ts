export type HabitualSlot = "early" | "peak" | "closing";

export interface MusicalDNA {
  archetype: string;
  score: number;
  styleVector: Record<string, number>;
  venueAffinity: Record<string, number>;
  slotWeight: { early: number; peak: number; closing: number };
  badges: string[];
}

const SLOT_LABELS: Record<HabitualSlot, string> = {
  early: "Early",
  peak: "Peak",
  closing: "Closing",
};

const STYLE_KEYWORDS: Array<{ mood: string; keywords: string[] }> = [
  { mood: "Hard Pulse", keywords: ["hard", "schranz", "speed", "gabber", "terror", "slamming"] },
  { mood: "Dark Ritual", keywords: ["dark", "industrial", "noise", "ebm", "ritual"] },
  { mood: "Hypnotic Drive", keywords: ["hypnotic", "driving", "deep", "dub", "drone"] },
  { mood: "Groove Engine", keywords: ["groovy", "groove", "funky", "jackin", "tribal"] },
  { mood: "Minimal Circuit", keywords: ["minimal", "micro", "locked", "analogue", "detroit", "berlin"] },
  { mood: "Melodic Lift", keywords: ["melodic", "progressive", "trance", "epic", "ambient", "atmospheric"] },
  { mood: "Acid Spark", keywords: ["acid", "electro", "breakbeat", "jungle", "rave"] },
];

const VENUE_KEYWORDS: Array<{ mood: string; keywords: string[] }> = [
  { mood: "Warehouse", keywords: ["warehouse", "depot", "factory", "garage", "hall"] },
  { mood: "Club", keywords: ["club", "room", "studio", "bar", "lounge"] },
  { mood: "Underground", keywords: ["bunker", "basement", "underground", "tunnel"] },
  { mood: "Open-Air", keywords: ["garden", "park", "open", "terrace", "outdoor"] },
];

function normalizeUnique(values: string[], max = 8): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value.trim())
        .filter((value) => value.length > 0)
    )
  ).slice(0, max);
}

function normalizeVenues(values: string[]): string[] {
  return normalizeUnique(values, 6);
}

function normalizeStyles(values: string[]): string[] {
  return normalizeUnique(values, 8);
}

function toRoundedInt(value: number): number {
  return Math.round(value);
}

function buildWeightMap(values: string[], totalWeight: number): Record<string, number> {
  if (values.length === 0) return {};
  const unit = totalWeight / values.length;
  return values.reduce<Record<string, number>>((acc, value) => {
    acc[value] = toRoundedInt(unit * 100) / 100;
    return acc;
  }, {});
}

function inferStyleMood(styles: string[]): string {
  if (styles.length === 0) return "Hybrid";
  const scores = new Map<string, number>();

  for (const style of styles) {
    const lower = style.toLowerCase();
    for (const bucket of STYLE_KEYWORDS) {
      if (bucket.keywords.some((keyword) => lower.includes(keyword))) {
        scores.set(bucket.mood, (scores.get(bucket.mood) ?? 0) + 1);
      }
    }
  }

  if (scores.size === 0) return "Hybrid";
  return Array.from(scores.entries()).sort((a, b) => b[1] - a[1])[0][0];
}

function inferVenueMood(venues: string[]): string {
  if (venues.length === 0) return "Nomad";
  const scores = new Map<string, number>();

  for (const venue of venues) {
    const lower = venue.toLowerCase();
    for (const bucket of VENUE_KEYWORDS) {
      if (bucket.keywords.some((keyword) => lower.includes(keyword))) {
        scores.set(bucket.mood, (scores.get(bucket.mood) ?? 0) + 1);
      }
    }
  }

  if (scores.size === 0) return "Nomad";
  return Array.from(scores.entries()).sort((a, b) => b[1] - a[1])[0][0];
}

function computeCompletenessScore(styles: string[], venues: string[], slot?: HabitualSlot): number {
  const styleScore = styles.length > 0 ? 50 : 0;
  const venueScore = venues.length > 0 ? 30 : 0;
  const slotScore = slot ? 20 : 0;
  return styleScore + venueScore + slotScore;
}

export function isHabitualSlot(value: unknown): value is HabitualSlot {
  return value === "early" || value === "peak" || value === "closing";
}

export function buildMusicalDNA(input: {
  favoriteTechnoStyles: string[];
  favoriteVenues: string[];
  habitualSlot?: HabitualSlot;
}): MusicalDNA {
  const favoriteTechnoStyles = normalizeStyles(input.favoriteTechnoStyles);
  const favoriteVenues = normalizeVenues(input.favoriteVenues);
  const habitualSlot = input.habitualSlot;

  const styleVector = buildWeightMap(favoriteTechnoStyles, 50);
  const venueAffinity = buildWeightMap(favoriteVenues, 30);
  const slotWeight = {
    early: habitualSlot === "early" ? 20 : 0,
    peak: habitualSlot === "peak" ? 20 : 0,
    closing: habitualSlot === "closing" ? 20 : 0,
  };

  const styleMood = inferStyleMood(favoriteTechnoStyles);
  const venueMood = inferVenueMood(favoriteVenues);
  const slotLabel = habitualSlot ? SLOT_LABELS[habitualSlot] : "Anytime";
  const archetype = `${slotLabel} ${venueMood} ${styleMood}`;
  const score = computeCompletenessScore(favoriteTechnoStyles, favoriteVenues, habitualSlot);

  const badges = [`${slotLabel} Slot`, `${venueMood} Crowd`, styleMood, `DNA ${score}`];

  return {
    archetype,
    score,
    styleVector,
    venueAffinity,
    slotWeight,
    badges,
  };
}
