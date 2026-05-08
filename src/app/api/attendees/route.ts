import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import {
  getEventInterestSummary,
  setAttendanceStatus,
  setEventInterest,
} from "@/lib/db/attendees";
import { adminAuth } from "@/lib/firebase/admin";

export const revalidate = 0;
export const fetchCache = "force-no-store";
export const dynamic = "force-dynamic";

const attendeeRequestSchema = z
  .object({
    eventId: z.string().trim().min(1),
    status: z.union([z.enum(["interested", "going"]), z.null()]).optional(),
    interested: z.boolean().optional(),
  })
  .refine((data) => data.status !== undefined || data.interested !== undefined, {
    message: "Indica status o interested.",
  });

function getBearerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  return authorization.slice("Bearer ".length).trim();
}

export async function POST(request: NextRequest) {
  const token = getBearerToken(request);

  if (!token) {
    return NextResponse.json(
      { ok: false, message: "Inicia sesion para marcar interes." },
      { status: 401 }
    );
  }

  let bodyPayload: unknown;

  try {
    bodyPayload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Solicitud invalida." },
      { status: 400 }
    );
  }

  const body = attendeeRequestSchema.safeParse(bodyPayload);

  if (!body.success) {
    return NextResponse.json(
      { ok: false, message: "Solicitud invalida." },
      { status: 400 }
    );
  }

  let decodedToken;

  try {
    decodedToken = await adminAuth.verifyIdToken(token);
  } catch {
    return NextResponse.json(
      { ok: false, message: "Sesion invalida." },
      { status: 401 }
    );
  }

  try {
    let summary;

    if (body.data.status !== undefined) {
      summary = await setAttendanceStatus({
        eventId: body.data.eventId,
        userId: decodedToken.uid,
        status: body.data.status,
        profile: {
          displayName: decodedToken.name,
          email: decodedToken.email,
          photoURL: decodedToken.picture,
        },
      });
    } else {
      summary = await setEventInterest({
        eventId: body.data.eventId,
        userId: decodedToken.uid,
        interested: body.data.interested ?? true,
        profile: {
          displayName: decodedToken.name,
          email: decodedToken.email,
          photoURL: decodedToken.picture,
        },
      });
    }

    if (!summary) {
      return NextResponse.json(
        { ok: false, message: "Evento no encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, attendee: summary });
  } catch (error) {
    console.error("Error saving attendee interest:", error);

    return NextResponse.json(
      { ok: false, message: "No se pudo guardar tu interes." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const eventId = request.nextUrl.searchParams.get("eventId")?.trim();
  const interestedCountParam = request.nextUrl.searchParams
    .get("interestedCount")
    ?.trim();
  const raInterestedCountParam = request.nextUrl.searchParams
    .get("raInterestedCount")
    ?.trim();
  const goingCountParam = request.nextUrl.searchParams.get("goingCount")?.trim();
  const interestedCount =
    interestedCountParam && /^\d+$/.test(interestedCountParam)
      ? Number.parseInt(interestedCountParam, 10)
      : undefined;
  const raInterestedCount =
    raInterestedCountParam && /^\d+$/.test(raInterestedCountParam)
      ? Number.parseInt(raInterestedCountParam, 10)
      : undefined;
  const goingCount =
    goingCountParam && /^\d+$/.test(goingCountParam)
      ? Number.parseInt(goingCountParam, 10)
      : undefined;

  if (!eventId) {
    return NextResponse.json(
      { ok: false, message: "Falta eventId." },
      { status: 400 }
    );
  }

  const token = getBearerToken(request);
  let userId: string | undefined;

  if (token) {
    try {
      userId = (await adminAuth.verifyIdToken(token)).uid;
    } catch {
      return NextResponse.json(
        { ok: false, message: "Sesion invalida." },
        { status: 401 }
      );
    }
  }

  try {
    const summary = await getEventInterestSummary(
      eventId,
      userId,
      interestedCount,
      raInterestedCount,
      goingCount
    );

    if (!summary) {
      return NextResponse.json(
        { ok: false, message: "Evento no encontrado." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, attendee: summary });
  } catch (error) {
    console.error("Error loading attendee interest:", error);

    return NextResponse.json(
      { ok: false, message: "No se pudo cargar el interes." },
      { status: 500 }
    );
  }
}
