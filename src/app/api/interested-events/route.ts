import { NextResponse, type NextRequest } from "next/server";

import { getSavedEventsWithStatus } from "@/lib/db/attendees";
import { adminAuth } from "@/lib/firebase/admin";
import {
  getDataSourceModeFromCookies,
  isMockDataSource,
} from "@/lib/data-source-mode";
import { mockInterestedEvents } from "@/lib/mocks/interested-events";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";
import type { EventItem } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

const DEFAULT_EVENT_DURATION_MS = 4 * 60 * 60 * 1000;

function getBearerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }
  return authorization.slice("Bearer ".length).trim();
}

function normalizeEventRange(event: EventItem) {
  const start = new Date(event.date);
  if (Number.isNaN(start.getTime())) {
    return {
      startsAt: undefined,
      endsAt: undefined,
    };
  }

  const explicitEnd = event.endDate ? new Date(event.endDate) : null;
  const end =
    explicitEnd && !Number.isNaN(explicitEnd.getTime()) && explicitEnd.getTime() > start.getTime()
      ? explicitEnd
      : new Date(start.getTime() + DEFAULT_EVENT_DURATION_MS);

  return {
    startsAt: start.toISOString(),
    endsAt: end.toISOString(),
  };
}

export async function GET(request: NextRequest) {
  const token = getBearerToken(request);
  if (!token) {
    return NextResponse.json(
      { ok: false, message: "Inicia sesion para ver tu calendario." },
      { status: 401 }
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

  const dataSourceMode = await getDataSourceModeFromCookies();
  const useMocks = isMockDataSource(dataSourceMode, isDemoMocksEnabled);

  if (useMocks) {
    const events = mockInterestedEvents
      .map((event) => ({
        ...event,
        status: "going" as const,
        ...normalizeEventRange(event),
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return NextResponse.json({ ok: true, events });
  }

  try {
    const rows = await getSavedEventsWithStatus(decodedToken.uid);
    const events = rows
      .filter((row) => row.status === "going")
      .map((row) => ({
        ...row.event,
        status: row.status,
        ...normalizeEventRange(row.event),
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return NextResponse.json({ ok: true, events });
  } catch (error) {
    console.error("Error loading interested events:", error);
    return NextResponse.json(
      { ok: false, message: "No se pudo cargar tu calendario." },
      { status: 500 }
    );
  }
}
