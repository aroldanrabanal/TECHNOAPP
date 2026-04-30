export const TECHNO_STYLE_OPTIONS = [
  "Hypnotic Techno",
  "Industrial Techno",
  "Hard Techno",
  "Melodic Techno",
  "Acid Techno",
  "Minimal Techno",
  "Raw Techno",
  "Peak Time Techno",
  "Detroit Techno",
  "Dub Techno",
] as const;

export type TechnoStyleOption = (typeof TECHNO_STYLE_OPTIONS)[number];
