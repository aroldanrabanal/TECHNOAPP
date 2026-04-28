const UNKNOWN_VENUE_LABEL = "Unknown Venue";
const UNKNOWN_VENUE_SLUG = "unknown-venue";

export function normalizeVenueName(value: string): string {
  const trimmed = value.trim();

  if (!trimmed) {
    return UNKNOWN_VENUE_LABEL.toLowerCase();
  }

  return trimmed.replace(/\s+/g, " ").toLowerCase();
}

export function toVenueSlug(value: string): string {
  const normalized = normalizeVenueName(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");

  const slug = normalized
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return slug || UNKNOWN_VENUE_SLUG;
}

export function getVenueDisplayName(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed || UNKNOWN_VENUE_LABEL;
}
