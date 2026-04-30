import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase/admin";
import type { EventItem } from "@/lib/types";
import type { AttendeeStatus, EventAttendee } from "@/lib/types";

export interface EventInterestSummary {
  eventId: string;
  interested: boolean;
  interestedCount: number;
  raInterestedCount: number;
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
  const raInterestedCount =
    typeof data.raInterestedCount === "number" && Number.isFinite(data.raInterestedCount)
      ? data.raInterestedCount
      : 0;

  return {
    id,
    title: String(data.title ?? ""),
    date: String(data.date ?? ""),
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

  return typeof count === "number" && Number.isFinite(count) ? count : 0;
}

function getRaInterestedCount(data: FirebaseFirestore.DocumentData | undefined) {
  const count = data?.raInterestedCount;

  return typeof count === "number" && Number.isFinite(count) ? count : 0;
}

export async function getEventInterestSummary(
  eventId: string,
  userId?: string,
  knownInterestedCount?: number,
  knownRaInterestedCount?: number
): Promise<EventInterestSummary | null> {
  const hasKnownCount =
    typeof knownInterestedCount === "number" &&
    Number.isFinite(knownInterestedCount) &&
    knownInterestedCount >= 0;
  const hasKnownRaCount =
    typeof knownRaInterestedCount === "number" &&
    Number.isFinite(knownRaInterestedCount) &&
    knownRaInterestedCount >= 0;

  if (hasKnownCount && hasKnownRaCount) {
    const attendeeDoc = userId ? await attendeeRef(eventId, userId).get() : null;
    const normalizedInterested = Math.floor(knownInterestedCount);
    const normalizedRaInterested = Math.floor(knownRaInterestedCount);

    return {
      eventId,
      interested: attendeeDoc?.data()?.status === "interested",
      interestedCount: normalizedInterested,
      raInterestedCount: normalizedRaInterested,
      totalInterestedCount: normalizedInterested + normalizedRaInterested,
    };
  }

  const eventRef = adminDb.collection("events").doc(eventId);
  const [eventDoc, attendeeDoc] = await Promise.all([
    eventRef.get(),
    userId ? attendeeRef(eventId, userId).get() : Promise.resolve(null),
  ]);

  if (!eventDoc.exists) {
    return null;
  }

  return {
    eventId,
    interested: attendeeDoc?.data()?.status === "interested",
    interestedCount: getInterestedCount(eventDoc.data()),
    raInterestedCount: getRaInterestedCount(eventDoc.data()),
    totalInterestedCount:
      getInterestedCount(eventDoc.data()) + getRaInterestedCount(eventDoc.data()),
  };
}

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
  const eventRef = adminDb.collection("events").doc(eventId);
  const interestRef = attendeeRef(eventId, userId);
  const userInterestRef = userInterestedEventRef(userId, eventId);
  const status: AttendeeStatus = "interested";

  return adminDb.runTransaction(async (transaction) => {
    const [eventDoc, interestDoc] = await Promise.all([
      transaction.get(eventRef),
      transaction.get(interestRef),
    ]);

    if (!eventDoc.exists) {
      return null;
    }

    const wasInterested = interestDoc.data()?.status === status;
    let interestedCount = getInterestedCount(eventDoc.data());

    if (interested && !wasInterested) {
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
          createdAt: FieldValue.serverTimestamp(),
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
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      interestedCount += 1;
      transaction.update(eventRef, {
        interestedCount,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    if (!interested && wasInterested) {
      transaction.delete(interestRef);
      transaction.delete(userInterestRef);
      interestedCount = Math.max(0, interestedCount - 1);
      transaction.update(eventRef, {
        interestedCount,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    return {
      eventId,
      interested,
      interestedCount,
      raInterestedCount: getRaInterestedCount(eventDoc.data()),
      totalInterestedCount:
        interestedCount + getRaInterestedCount(eventDoc.data()),
    };
  });
}

export async function getInterestedEventsForUser(userId: string): Promise<EventItem[]> {
  // Primary path: per-user mirror (no composite indexes required).
  const mirroredSnapshot = await adminDb
    .collection("users")
    .doc(userId)
    .collection("interestedEvents")
    .get();

  const mirroredEventIds = Array.from(
    new Set(
      mirroredSnapshot.docs
        .map((doc) => doc.data()?.eventId)
        .filter(
          (eventId): eventId is string =>
            typeof eventId === "string" && eventId.length > 0
        )
    )
  );

  const eventIds =
    mirroredEventIds.length > 0
      ? mirroredEventIds
      : await (async () => {
          // Fallback path for legacy data: scan bounded events set and check attendee doc by userId.
          const eventsSnapshot = await adminDb
            .collection("events")
            .orderBy("dateKey", "asc")
            .limit(400)
            .get();

          const attendeeDocs = await Promise.all(
            eventsSnapshot.docs.map((eventDoc) =>
              attendeeRef(eventDoc.id, userId).get()
            )
          );

          return attendeeDocs
            .filter((doc) => doc.exists && doc.data()?.status === "interested")
            .map((doc) => String(doc.data()?.eventId ?? doc.ref.parent.parent?.id ?? ""))
            .filter((eventId) => eventId.length > 0);
        })();

  if (eventIds.length === 0) {
    return [];
  }

  const eventDocs = await Promise.all(
    eventIds.map((eventId) => adminDb.collection("events").doc(eventId).get())
  );

  return eventDocs
    .filter((doc) => doc.exists && doc.data())
    .map((doc) => mapEventDocToEventItem(doc.id, doc.data()!))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}
