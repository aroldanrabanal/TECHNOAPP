import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase/admin";
import type { EventItem } from "@/lib/types";
import type { AttendeeStatus, EventAttendee } from "@/lib/types";

/** Resumen para tarjetas/listados: totales de comunidad + estado del usuario */
export interface EventInterestSummary {
  eventId: string;
  /** Estado guardado del usuario; null si no marcó nada */
  status: AttendeeStatus | null;
  interested: boolean;
  going: boolean;
  interestedCount: number;
  goingCount: number;
  raInterestedCount: number;
  /** App interesados + RA (sin incluir goingCount; RA es métrica separada) */
  totalInterestedCount: number;
}

function mapEventDocToEventItem(
  id: string,
  data: FirebaseFirestore.DocumentData
): EventItem {
  const interestedCount =
    typeof data.interestedCount === "number" && Number.isFinite(data.interestedCount)
      ? data.interestedCount
      : 0;
  const goingCount =
    typeof data.goingCount === "number" && Number.isFinite(data.goingCount)
      ? Math.max(0, Math.floor(data.goingCount))
      : 0;
  const raInterestedCount =
    typeof data.raInterestedCount === "number" && Number.isFinite(data.raInterestedCount)
      ? data.raInterestedCount
      : 0;

  return {
    id,
    title: String(data.title ?? ""),
    date: String(data.date ?? ""),
    endDate:
      typeof data.endDate === "string" && data.endDate.trim().length > 0
        ? data.endDate
        : undefined,
    venue: String(data.venue ?? ""),
    venueSlug:
      typeof data.venueSlug === "string" && data.venueSlug.trim().length > 0
        ? data.venueSlug
        : undefined,
    imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
    description: String(data.description ?? ""),
    djs: Array.isArray(data.djs) ? data.djs.map((dj: unknown) => String(dj)) : [],
    aiTechnoStyles: Array.isArray(data.aiTechnoStyles)
      ? data.aiTechnoStyles.map((style: unknown) => String(style))
      : [],
    raLink: String(data.raLink ?? ""),
    interestedCount,
    goingCount,
    raInterestedCount,
    totalInterestedCount: interestedCount + raInterestedCount,
    createdAt:
      data.createdAt && typeof data.createdAt === "object" && "toDate" in data.createdAt
        ? data.createdAt.toDate().toISOString()
        : undefined,
  };
}

interface InterestUserProfile {
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
}

function attendeeRef(eventId: string, userId: string) {
  return adminDb
    .collection("events")
    .doc(eventId)
    .collection("attendees")
    .doc(userId);
}

function userInterestedEventRef(userId: string, eventId: string) {
  return adminDb
    .collection("users")
    .doc(userId)
    .collection("interestedEvents")
    .doc(eventId);
}

function getInterestedCount(data: FirebaseFirestore.DocumentData | undefined) {
  const count = data?.interestedCount;

  return typeof count === "number" && Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
}

function getGoingCount(data: FirebaseFirestore.DocumentData | undefined) {
  const count = data?.goingCount;

  return typeof count === "number" && Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
}

function getRaInterestedCount(data: FirebaseFirestore.DocumentData | undefined) {
  const count = data?.raInterestedCount;

  return typeof count === "number" && Number.isFinite(count) ? count : 0;
}

function normalizeAttendeeStatus(
  raw: unknown
): AttendeeStatus | null {
  if (raw === "interested" || raw === "going") return raw;
  return null;
}

function summaryFromParts(
  eventId: string,
  attendeeStatus: AttendeeStatus | null,
  interestedCount: number,
  goingCount: number,
  raInterestedCount: number
): EventInterestSummary {
  return {
    eventId,
    status: attendeeStatus,
    interested: attendeeStatus === "interested",
    going: attendeeStatus === "going",
    interestedCount,
    goingCount,
    raInterestedCount,
    totalInterestedCount: interestedCount + raInterestedCount,
  };
}

export async function getEventInterestSummary(
  eventId: string,
  userId?: string,
  knownInterestedCount?: number,
  knownRaInterestedCount?: number,
  knownGoingCount?: number
): Promise<EventInterestSummary | null> {
  const hasKnownCount =
    typeof knownInterestedCount === "number" &&
    Number.isFinite(knownInterestedCount) &&
    knownInterestedCount >= 0;
  const hasKnownRaCount =
    typeof knownRaInterestedCount === "number" &&
    Number.isFinite(knownRaInterestedCount) &&
    knownRaInterestedCount >= 0;
  const hasKnownGoing =
    typeof knownGoingCount === "number" &&
    Number.isFinite(knownGoingCount) &&
    knownGoingCount >= 0;

  if (hasKnownCount && hasKnownRaCount && hasKnownGoing) {
    const attendeeDoc = userId ? await attendeeRef(eventId, userId).get() : null;
    const st = normalizeAttendeeStatus(attendeeDoc?.data()?.status);
    const normalizedInterested = Math.floor(knownInterestedCount);
    const normalizedGoing = Math.floor(knownGoingCount);
    const normalizedRaInterested = Math.floor(knownRaInterestedCount);

    return summaryFromParts(
      eventId,
      st,
      normalizedInterested,
      normalizedGoing,
      normalizedRaInterested
    );
  }

  const eventRef = adminDb.collection("events").doc(eventId);
  const [eventDoc, attendeeDoc] = await Promise.all([
    eventRef.get(),
    userId ? attendeeRef(eventId, userId).get() : Promise.resolve(null),
  ]);

  if (!eventDoc.exists) {
    return null;
  }

  const st = normalizeAttendeeStatus(attendeeDoc?.data()?.status);

  return summaryFromParts(
    eventId,
    st,
    getInterestedCount(eventDoc.data()),
    getGoingCount(eventDoc.data()),
    getRaInterestedCount(eventDoc.data())
  );
}

function counterDelta(
  prev: AttendeeStatus | null,
  next: AttendeeStatus | null
): { di: number; dg: number } {
  if (prev === next) return { di: 0, dg: 0 };
  if (next === null) {
    if (prev === "interested") return { di: -1, dg: 0 };
    if (prev === "going") return { di: 0, dg: -1 };
    return { di: 0, dg: 0 };
  }
  if (prev === null) {
    if (next === "interested") return { di: 1, dg: 0 };
    return { di: 0, dg: 1 };
  }
  if (prev === "interested" && next === "going") return { di: -1, dg: 1 };
  if (prev === "going" && next === "interested") return { di: 1, dg: -1 };
  return { di: 0, dg: 0 };
}

export async function setAttendanceStatus({
  eventId,
  userId,
  status,
  profile,
}: {
  eventId: string;
  userId: string;
  status: AttendeeStatus | null;
  profile?: InterestUserProfile;
}): Promise<EventInterestSummary | null> {
  const eventRef = adminDb.collection("events").doc(eventId);
  const interestRef = attendeeRef(eventId, userId);
  const userInterestRef = userInterestedEventRef(userId, eventId);

  return adminDb.runTransaction(async (transaction) => {
    const [eventDoc, interestDoc] = await Promise.all([
      transaction.get(eventRef),
      transaction.get(interestRef),
    ]);

    if (!eventDoc.exists) {
      return null;
    }

    const prev = normalizeAttendeeStatus(interestDoc.data()?.status);
    if (prev === status) {
      const raInterested = getRaInterestedCount(eventDoc.data());
      return summaryFromParts(
        eventId,
        prev,
        getInterestedCount(eventDoc.data()),
        getGoingCount(eventDoc.data()),
        raInterested
      );
    }

    const { di, dg } = counterDelta(prev, status);

    let interestedCount = getInterestedCount(eventDoc.data());
    let goingCount = getGoingCount(eventDoc.data());
    interestedCount = Math.max(0, interestedCount + di);
    goingCount = Math.max(0, goingCount + dg);

    if (status === null) {
      transaction.delete(interestRef);
      transaction.delete(userInterestRef);
    } else {
      const attendee: EventAttendee = {
        eventId,
        userId,
        status,
      };

      transaction.set(
        interestRef,
        {
          ...attendee,
          displayName: profile?.displayName ?? "",
          email: profile?.email ?? "",
          photoURL: profile?.photoURL ?? "",
          createdAt:
            interestDoc.exists && interestDoc.data()?.createdAt
              ? interestDoc.data()!.createdAt
              : FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      transaction.set(
        userInterestRef,
        {
          eventId,
          status,
          date: String(eventDoc.data()?.date ?? ""),
          endDate:
            typeof eventDoc.data()?.endDate === "string" &&
            eventDoc.data()?.endDate.trim().length > 0
              ? String(eventDoc.data()?.endDate)
              : null,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    const raInterested = getRaInterestedCount(eventDoc.data());
    transaction.update(eventRef, {
      interestedCount,
      goingCount,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return summaryFromParts(eventId, status, interestedCount, goingCount, raInterested);
  });
}

/** Compatibilidad: solo interés sí/no */
export async function setEventInterest({
  eventId,
  userId,
  interested,
  profile,
}: {
  eventId: string;
  userId: string;
  interested: boolean;
  profile?: InterestUserProfile;
}): Promise<EventInterestSummary | null> {
  return setAttendanceStatus({
    eventId,
    userId,
    status: interested ? "interested" : null,
    profile,
  });
}

export interface SavedEventRow {
  event: EventItem;
  status: AttendeeStatus;
}

export async function getSavedEventsWithStatus(userId: string): Promise<SavedEventRow[]> {
  const mirroredSnapshot = await adminDb
    .collection("users")
    .doc(userId)
    .collection("interestedEvents")
    .get();

  const statusByEventId = new Map<string, AttendeeStatus>();

  for (const doc of mirroredSnapshot.docs) {
    const data = doc.data();
    const eventId =
      typeof data?.eventId === "string" && data.eventId.length > 0 ? data.eventId : doc.id;
    const st = normalizeAttendeeStatus(data?.status) ?? "interested";
    if (st === "interested" || st === "going") {
      statusByEventId.set(eventId, st);
    }
  }

  if (statusByEventId.size === 0) {
    const eventsSnapshot = await adminDb
      .collection("events")
      .orderBy("dateKey", "asc")
      .limit(400)
      .get();
    const attendeeDocs = await Promise.all(
      eventsSnapshot.docs.map((eventDoc) => attendeeRef(eventDoc.id, userId).get())
    );
    eventsSnapshot.docs.forEach((eventDoc, i) => {
      const doc = attendeeDocs[i];
      if (!doc?.exists) return;
      const st = normalizeAttendeeStatus(doc.data()?.status);
      if (st === "interested" || st === "going") {
        statusByEventId.set(eventDoc.id, st);
      }
    });
  }

  const eventIds = [...statusByEventId.keys()];
  if (eventIds.length === 0) {
    return [];
  }

  const eventDocs = await Promise.all(
    eventIds.map((eventId) => adminDb.collection("events").doc(eventId).get())
  );

  const result: SavedEventRow[] = [];
  for (const doc of eventDocs) {
    if (!doc.exists || !doc.data()) continue;
    const st = statusByEventId.get(doc.id);
    if (!st) continue;
    result.push({
      event: mapEventDocToEventItem(doc.id, doc.data()!),
      status: st,
    });
  }

  return result.sort(
    (a, b) => new Date(a.event.date).getTime() - new Date(b.event.date).getTime()
  );
}

export async function getInterestedEventsForUser(userId: string): Promise<EventItem[]> {
  const rows = await getSavedEventsWithStatus(userId);
  return rows.map((r) => r.event);
}
