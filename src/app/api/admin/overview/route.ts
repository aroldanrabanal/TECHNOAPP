import { NextResponse, type NextRequest } from "next/server";

import { verifyAdminRequest } from "@/lib/admin/auth";
import { adminDb } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

interface EventPreview {
  id: string;
  title: string;
  date: string;
  venue: string;
}

async function getCollectionCount(path: string): Promise<number> {
  const snapshot = await adminDb.collection(path).count().get();
  return snapshot.data().count;
}

export async function GET(request: NextRequest) {
  const admin = await verifyAdminRequest(request);

  if (!admin) {
    return NextResponse.json(
      { ok: false, message: "No autorizado." },
      { status: 403 }
    );
  }

  try {
    const [eventsCount, venuesCount, usersCount, chatsCount, latestEventsSnapshot] =
      await Promise.all([
        getCollectionCount("events"),
        getCollectionCount("venues"),
        getCollectionCount("users"),
        getCollectionCount("chats"),
        adminDb
          .collection("events")
          .orderBy("dateKey", "desc")
          .limit(8)
          .get(),
      ]);

    const latestEvents: EventPreview[] = latestEventsSnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: String(data.id ?? doc.id),
        title: String(data.title ?? "Sin titulo"),
        date: String(data.date ?? ""),
        venue: String(data.venue ?? ""),
      };
    });

    return NextResponse.json({
      ok: true,
      adminEmail: admin.email,
      metrics: {
        eventsCount,
        venuesCount,
        usersCount,
        chatsCount,
      },
      latestEvents,
    });
  } catch (error) {
    console.error("Error loading admin overview:", error);
    return NextResponse.json(
      { ok: false, message: "No se pudo cargar el panel admin." },
      { status: 500 }
    );
  }
}
