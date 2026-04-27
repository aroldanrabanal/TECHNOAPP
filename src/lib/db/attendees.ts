import { FieldValue } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase/admin";
import type { AttendeeStatus, EventAttendee } from "@/lib/types";

export interface EventInterestSummary {
  eventId: string;
  interested: boolean;
  interestedCount: number;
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

function getInterestedCount(data: FirebaseFirestore.DocumentData | undefined) {
  const count = data?.interestedCount;

  return typeof count === "number" && Number.isFinite(count) ? count : 0;
}

export async function getEventInterestSummary(
  eventId: string,
  userId?: string
): Promise<EventInterestSummary | null> {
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
      interestedCount += 1;
      transaction.update(eventRef, {
        interestedCount,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    if (!interested && wasInterested) {
      transaction.delete(interestRef);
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
    };
  });
}
