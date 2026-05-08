import type { EventItem } from "@/lib/types";
import { adminDb } from "@/lib/firebase/admin";
import { FieldPath, FieldValue } from "firebase-admin/firestore";
import { revalidateTag, unstable_cache } from "next/cache";
import {
  getVenueDisplayName,
  normalizeVenueName,
  toVenueSlug,
} from "@/lib/venues/normalization";
import { mockEvents } from "@/lib/mocks/events";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

function mapEventDoc(data: FirebaseFirestore.DocumentData): EventItem {
  const venue = getVenueDisplayName(String(data.venue ?? ""));
  const interestedCount =
    typeof data.interestedCount === "number" ? data.interestedCount : 0;
  const goingCount =
    typeof data.goingCount === "number" && Number.isFinite(data.goingCount)
      ? Math.max(0, data.goingCount)
      : 0;
  const raInterestedCount =
    typeof data.raInterestedCount === "number" ? data.raInterestedCount : 0;

  return {
    id: String(data.id ?? ""),
    title: String(data.title ?? ""),
    date: String(data.date ?? ""),
    endDate: typeof data.endDate === "string" && data.endDate.trim() ? String(data.endDate) : undefined,
    venue,
    venueSlug: String(data.venueSlug ?? toVenueSlug(venue)),
    imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
    description: String(data.description ?? ""),
    djs: Array.isArray(data.djs)
      ? data.djs.map((dj: unknown) => String(dj))
      : [],
    aiTechnoStyles: Array.isArray(data.aiTechnoStyles)
      ? data.aiTechnoStyles.map(String)
      : data.aiTechnoStyle
        ? [String(data.aiTechnoStyle)]
        : [],
    raLink: String(data.raLink ?? ""),
    interestedCount,
    goingCount,
    raInterestedCount,
    totalInterestedCount: interestedCount + raInterestedCount,
    createdAt: data.createdAt?.toDate
      ? data.createdAt.toDate().toISOString()
      : undefined,
  };
}

export interface EventFilters {
  venueSlug?: string;
  venueSlugs?: string[];
  style?: string;
  styles?: string[];
  date?: string;
  from?: string;
  to?: string;
}

interface EventCursor {
  dateKey: string;
  id: string;
}

export interface FilteredEventsPage {
  events: EventItem[];
  nextCursor: string | null;
}

function uniqueNonEmpty(values: Array<string | undefined>): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => (value ?? "").trim())
        .filter((value) => value.length > 0)
    )
  );
}

function getNormalizedVenueSlugs(filters: EventFilters): string[] {
  return uniqueNonEmpty([
    ...(filters.venueSlugs ?? []),
    filters.venueSlug,
  ]);
}

function getNormalizedStyles(filters: EventFilters): string[] {
  return uniqueNonEmpty([
    ...(filters.styles ?? []),
    filters.style,
  ]);
}

function toDateKey(value: string): string {
  const trimmed = value.trim();

  const directDatePrefixMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (directDatePrefixMatch?.[1]) {
    return directDatePrefixMatch[1];
  }

  const parsed = new Date(trimmed);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(parsed);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    return "";
  }

  return `${year}-${month}-${day}`;
}

function getTodayDateKeyPrague(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    return "";
  }

  return `${year}-${month}-${day}`;
}

function eventMatchesFilters(event: EventItem, filters: EventFilters): boolean {
  const venueSlugs = getNormalizedVenueSlugs(filters);
  const styles = getNormalizedStyles(filters);

  if (venueSlugs.length > 0 && !venueSlugs.includes(event.venueSlug ?? "")) {
    return false;
  }

  if (styles.length > 0 && !(event.aiTechnoStyles ?? []).some((style) => styles.includes(style))) {
    return false;
  }

  const dateKey = toDateKey(event.date);

  if (filters.date) {
    return dateKey === filters.date;
  }

  if (filters.from && dateKey < filters.from) {
    return false;
  }

  if (filters.to && dateKey > filters.to) {
    return false;
  }

  return true;
}

function sortEventsByDate(a: EventItem, b: EventItem): number {
  const aKey = toDateKey(a.date);
  const bKey = toDateKey(b.date);

  if (aKey !== bKey) {
    return aKey.localeCompare(bKey);
  }

  return a.date.localeCompare(b.date);
}

function encodeCursor(cursor: EventCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

function decodeCursor(value?: string): EventCursor | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(value, "base64url").toString("utf8")
    ) as Partial<EventCursor>;

    if (
      typeof parsed?.dateKey === "string" &&
      parsed.dateKey.length > 0 &&
      typeof parsed?.id === "string" &&
      parsed.id.length > 0
    ) {
      return { dateKey: parsed.dateKey, id: parsed.id };
    }
  } catch {
    return null;
  }

  return null;
}

function getDevMockEvents(): EventItem[] {
  return mockEvents.slice().sort(sortEventsByDate);
}

// ─── QUERIES INTERNAS (sin caché) ────────────────────────────────────────────

async function _getUpcomingEvents(
  limitCount = 100,
  useMocks = false
): Promise<EventItem[]> {
  const todayKey = getTodayDateKeyPrague();

  if (useMocks) {
    return getDevMockEvents()
      .filter((event) => toDateKey(event.date) >= todayKey)
      .slice(0, limitCount);
  }

  const snapshot = await adminDb
    .collection("events")
    .where("dateKey", ">=", todayKey)
    .orderBy("dateKey", "asc")
    .limit(limitCount)
    .get();

  return snapshot.docs.map((doc) => mapEventDoc(doc.data()));
}

async function _getFilteredEvents(
  filters: EventFilters,
  limitCount = 100,
  cursor?: string,
  useMocks = false
): Promise<FilteredEventsPage> {
  const venueSlugs = getNormalizedVenueSlugs(filters);
  const styles = getNormalizedStyles(filters);
  const decodedCursor = decodeCursor(cursor);
  const todayKey = getTodayDateKeyPrague();

  if (filters.date && filters.date < todayKey) {
    return { events: [], nextCursor: null };
  }

  const effectiveFrom = filters.date
    ? filters.date
    : filters.from
      ? (filters.from > todayKey ? filters.from : todayKey)
      : todayKey;

  if (useMocks) {
    const filtered = getDevMockEvents()
      .filter((event) => eventMatchesFilters(event, { ...filters, from: effectiveFrom }))
      .slice(0, limitCount + 1);
    const events = filtered.slice(0, limitCount);
    const lastEvent = events.at(-1);
    const hasNext = filtered.length > limitCount;

    return {
      events,
      nextCursor:
        hasNext && lastEvent
          ? encodeCursor({ dateKey: toDateKey(lastEvent.date), id: lastEvent.id })
          : null,
    };
  }

  try {
    let query: FirebaseFirestore.Query = adminDb.collection("events");

    if (venueSlugs.length === 1) {
      query = query.where("venueSlug", "==", venueSlugs[0]);
    } else if (venueSlugs.length > 1) {
      query = query.where("venueSlug", "in", venueSlugs.slice(0, 10));
    }

    if (styles.length === 1) {
      query = query.where("aiTechnoStyles", "array-contains", styles[0]);
    } else if (styles.length > 1) {
      query = query.where("aiTechnoStyles", "array-contains-any", styles.slice(0, 10));
    }

    const hasSingleDate = Boolean(filters.date);
    const hasRange = Boolean(filters.from || filters.to);

    if (hasSingleDate && filters.date) {
      query = query.where("dateKey", "==", filters.date);
    } else if (hasRange || effectiveFrom) {
      if (effectiveFrom) {
        query = query.where("dateKey", ">=", effectiveFrom);
      }
      if (filters.to) {
        query = query.where("dateKey", "<=", filters.to);
      }
    }

    query = query
      .orderBy("dateKey", "asc")
      .orderBy(FieldPath.documentId(), "asc");

    if (decodedCursor) {
      query = query.startAfter(decodedCursor.dateKey, decodedCursor.id);
    }

    const snapshot = await query.limit(limitCount + 1).get();
    const docs = snapshot.docs;
    const hasNext = docs.length > limitCount;
    const pageDocs = hasNext ? docs.slice(0, limitCount) : docs;
    const events = pageDocs.map((doc) => mapEventDoc(doc.data()));
    const lastDoc = pageDocs.at(-1);

    return {
      events,
      nextCursor: hasNext
        ? encodeCursor({
            dateKey: String(lastDoc?.get("dateKey") ?? ""),
            id: String(lastDoc?.id ?? ""),
          })
        : null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const missingIndex = message.includes("FAILED_PRECONDITION");

    if (!missingIndex) {
      throw error;
    }

    console.warn("Missing Firestore index for event filters; using bounded fallback.");

    const fallbackSnapshot = await adminDb
      .collection("events")
      .orderBy("dateKey", "asc")
      .limit(Math.max(limitCount * 2, 100))
      .get();

    const filtered = fallbackSnapshot.docs
      .map((doc) => mapEventDoc(doc.data()))
      .filter((event) => eventMatchesFilters(event, { ...filters, from: effectiveFrom }))
      .slice(0, limitCount + 1);
    const events = filtered.slice(0, limitCount);
    const lastEvent = events.at(-1);
    const hasNext = filtered.length > limitCount;

    return {
      events,
      nextCursor:
        hasNext && lastEvent
          ? encodeCursor({ dateKey: toDateKey(lastEvent.date), id: lastEvent.id })
          : null,
    };
  }
}

async function _getAvailableStyles(
  limitCount = 400,
  useMocks = false
): Promise<string[]> {
  if (useMocks) {
    const uniqueStyles = new Set<string>();

    for (const event of getDevMockEvents().slice(0, limitCount)) {
      const styles = Array.isArray(event.aiTechnoStyles)
        ? event.aiTechnoStyles.map((value) => String(value).trim())
        : [];

      for (const style of styles) {
        if (!style || style === "Unknown Techno") {
          continue;
        }
        uniqueStyles.add(style);
      }
    }

    return Array.from(uniqueStyles).sort((a, b) => a.localeCompare(b));
  }

  const snapshot = await adminDb
    .collection("events")
    .orderBy("dateKey", "asc")
    .select("aiTechnoStyles")
    .limit(limitCount)
    .get();

  const uniqueStyles = new Set<string>();

  for (const doc of snapshot.docs) {
    const styles = Array.isArray(doc.data().aiTechnoStyles)
      ? (doc.data().aiTechnoStyles as unknown[]).map((value) =>
          String(value).trim()
        )
      : [];

    for (const style of styles) {
      if (!style || style === "Unknown Techno") {
        continue;
      }
      uniqueStyles.add(style);
    }
  }

  return Array.from(uniqueStyles).sort((a, b) => a.localeCompare(b));
}

async function _getEventById(
  id: string,
  useMocks = false
): Promise<EventItem | null> {
  if (useMocks) {
    return getDevMockEvents().find((event) => event.id === id) ?? null;
  }

  const doc = await adminDb.collection("events").doc(id).get();
  const data = doc.data();

  if (!doc.exists || !data) {
    return null;
  }

  return mapEventDoc(data);
}

// ─── VERSIONES CON CACHÉ ──────────────────────────────────────────────────────
// revalidate: 600 = los datos se refrescan desde Firestore cada 10 minutos.
// Ajusta este valor según cuántos cambios esperas en tus eventos:
//   300  = 5 min  (eventos muy dinámicos)
//   600  = 10 min (recomendado)
//   3600 = 1 hora (eventos que casi no cambian)

export const getUpcomingEvents = unstable_cache(
  async (limitCount = 100, useMocks = isDemoMocksEnabled) =>
    _getUpcomingEvents(limitCount, useMocks),
  ["upcoming-events"],
  { revalidate: 600, tags: ["events"] }
);

export const getFilteredEvents = unstable_cache(
  async (
    filters: EventFilters,
    limitCount = 100,
    cursor?: string,
    useMocks = isDemoMocksEnabled
  ) => _getFilteredEvents(filters, limitCount, cursor, useMocks),
  ["filtered-events"],
  { revalidate: 600, tags: ["events"] }
);

export const getAvailableStyles = unstable_cache(
  async (limitCount = 400, useMocks = isDemoMocksEnabled) =>
    _getAvailableStyles(limitCount, useMocks),
  ["available-styles"],
  { revalidate: 3600, tags: ["events"] } // los estilos cambian muy poco
);

export const getEventById = unstable_cache(
  async (id: string, useMocks = isDemoMocksEnabled) =>
    _getEventById(id, useMocks),
  ["event-by-id"],
  { revalidate: 600, tags: ["events"] }
);

// ─── ESCRITURAS (sin caché — siempre directas) ────────────────────────────────

export async function upsertEvents(events: EventItem[]): Promise<void> {
  if (events.length === 0) {
    return;
  }

  const batch = adminDb.batch();
  const venues = new Map<
    string,
    { slug: string; name: string; normalizedName: string; aliases: string[] }
  >();

  for (const event of events) {
    const venueName = getVenueDisplayName(event.venue);
    const venueSlug = event.venueSlug || toVenueSlug(venueName);
    const normalizedName = normalizeVenueName(venueName);
    const dateKey = toDateKey(event.date);
    const ref = adminDb.collection("events").doc(event.id);

    if (!venues.has(venueSlug)) {
      venues.set(venueSlug, {
        slug: venueSlug,
        name: venueName,
        normalizedName,
        aliases: [],
      });
    }

    batch.set(
      ref,
      {
        id: event.id,
        title: event.title,
        date: event.date,
        dateKey,
        venue: venueName,
        venueSlug,
        imageUrl: event.imageUrl ?? null,
        description: event.description,
        djs: event.djs,
        aiTechnoStyles: event.aiTechnoStyles ?? [],
        raLink: event.raLink,
        raInterestedCount:
          typeof event.raInterestedCount === "number" &&
          Number.isFinite(event.raInterestedCount) &&
          event.raInterestedCount >= 0
            ? Math.floor(event.raInterestedCount)
            : 0,
        updatedAt: FieldValue.serverTimestamp(),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  for (const venue of venues.values()) {
    const venueRef = adminDb.collection("venues").doc(venue.slug);

    batch.set(
      venueRef,
      {
        slug: venue.slug,
        name: venue.name,
        normalizedName: venue.normalizedName,
        aliases: venue.aliases,
        city: "Prague",
        countryCode: "CZ",
        source: "resident-advisor",
        active: true,
        updatedAt: FieldValue.serverTimestamp(),
        lastSeenAt: FieldValue.serverTimestamp(),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  await batch.commit();
  revalidateTag("events", "max");
  revalidateTag("venues", "max");
}

export async function backfillRaInterestedCounts(
  events: Pick<EventItem, "id" | "raLink" | "raInterestedCount">[]
): Promise<number> {
  if (events.length === 0) {
    return 0;
  }

  const byId = new Map<string, number>();
  const byRaLink = new Map<string, number>();

  for (const event of events) {
    const normalizedCount =
      typeof event.raInterestedCount === "number" &&
      Number.isFinite(event.raInterestedCount) &&
      event.raInterestedCount >= 0
        ? Math.floor(event.raInterestedCount)
        : 0;
    byId.set(event.id, normalizedCount);
    if (event.raLink.trim().length > 0) {
      byRaLink.set(event.raLink.trim(), normalizedCount);
    }
  }

  const snapshot = await adminDb
    .collection("events")
    .select("id", "raLink", "raInterestedCount")
    .get();

  let updated = 0;
  let batch = adminDb.batch();
  let opCount = 0;

  const commitBatch = async () => {
    if (opCount === 0) {
      return;
    }
    await batch.commit();
    updated += opCount;
    batch = adminDb.batch();
    opCount = 0;
  };

  for (const doc of snapshot.docs) {
    const data = doc.data();
    const id = typeof data.id === "string" ? data.id : doc.id;
    const raLink = typeof data.raLink === "string" ? data.raLink.trim() : "";
    const nextCount = byId.get(id) ?? (raLink ? byRaLink.get(raLink) : undefined);

    if (typeof nextCount !== "number") {
      continue;
    }

    const currentCount =
      typeof data.raInterestedCount === "number" && Number.isFinite(data.raInterestedCount)
        ? data.raInterestedCount
        : 0;

    if (currentCount === nextCount) {
      continue;
    }

    batch.set(
      doc.ref,
      {
        raInterestedCount: nextCount,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    opCount += 1;

    if (opCount >= 450) {
      await commitBatch();
    }
  }

  await commitBatch();

  if (updated > 0) {
    revalidateTag("events", "max");
  }

  return updated;
}
