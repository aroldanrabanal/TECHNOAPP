import type { EventItem } from "@/lib/types";
import { adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

function mapEventDoc(data: FirebaseFirestore.DocumentData): EventItem {
  return {
    id: String(data.id ?? ""),
    title: String(data.title ?? ""),
    date: String(data.date ?? ""),
    venue: String(data.venue ?? ""),
    description: String(data.description ?? ""),
    djs: Array.isArray(data.djs)
      ? data.djs.map((dj: unknown) => String(dj))
      : [],
    aiTechnoStyle: data.aiTechnoStyle ? String(data.aiTechnoStyle) : undefined,
    raLink: String(data.raLink ?? ""),
    interestedCount:
      typeof data.interestedCount === "number" ? data.interestedCount : 0,
    createdAt: data.createdAt?.toDate
      ? data.createdAt.toDate().toISOString()
      : undefined,
  };
}

export async function upsertEvents(events: EventItem[]): Promise<void> {
  if (events.length === 0) {
    return;
  }

  const batch = adminDb.batch();

  for (const event of events) {
    const ref = adminDb.collection("events").doc(event.id);

    batch.set(
      ref,
      {
        id: event.id,
        title: event.title,
        date: event.date,
        venue: event.venue,
        description: event.description,
        djs: event.djs,
        aiTechnoStyle: event.aiTechnoStyle ?? null,
        raLink: event.raLink,
        updatedAt: FieldValue.serverTimestamp(),
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  await batch.commit();
}

export async function getUpcomingEvents(limitCount = 100): Promise<EventItem[]> {
  const snapshot = await adminDb
    .collection("events")
    .orderBy("date", "asc")
    .limit(limitCount)
    .get();

  return snapshot.docs.map((doc) => mapEventDoc(doc.data()));
}

export async function getEventById(id: string): Promise<EventItem | null> {
  const doc = await adminDb.collection("events").doc(id).get();

  const data = doc.data();

  if (!doc.exists || !data) {
    return null;
  }

  return mapEventDoc(data);
}
