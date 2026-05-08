import type { EventItem } from "@/lib/types";

/** Duración por defecto si no hay endDate (p. ej. eventos solo con hora de inicio). */
export const DEFAULT_EVENT_DURATION_MS = 6 * 60 * 60 * 1000;

export interface EventInterval {
  id: string;
  startMs: number;
  endMs: number;
}

export function eventToInterval(event: EventItem): EventInterval | null {
  const startMs = new Date(event.date).getTime();
  if (Number.isNaN(startMs)) {
    return null;
  }

  let endMs = startMs + DEFAULT_EVENT_DURATION_MS;
  if (typeof event.endDate === "string" && event.endDate.trim().length > 0) {
    const parsed = new Date(event.endDate).getTime();
    if (!Number.isNaN(parsed) && parsed > startMs) {
      endMs = parsed;
    }
  }

  return { id: event.id, startMs, endMs };
}

function intervalsOverlap(a: EventInterval, b: EventInterval): boolean {
  return a.startMs < b.endMs && b.startMs < a.endMs;
}

/** Pares de ids con solape temporal (orden lexicográfico estable por par). */
export function findOverlappingPairs(intervals: EventInterval[]): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  const seen = new Set<string>();

  for (let i = 0; i < intervals.length; i++) {
    for (let j = i + 1; j < intervals.length; j++) {
      if (intervalsOverlap(intervals[i]!, intervals[j]!)) {
        const a = intervals[i]!.id;
        const b = intervals[j]!.id;
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        if (!seen.has(key)) {
          seen.add(key);
          pairs.push(a < b ? [a, b] : [b, a]);
        }
      }
    }
  }

  return pairs;
}

export function intervalsFromEvents(events: EventItem[]): EventInterval[] {
  const out: EventInterval[] = [];
  for (const e of events) {
    const iv = eventToInterval(e);
    if (iv) out.push(iv);
  }
  return out;
}
