import { endOfWeek, startOfWeek } from "date-fns";
import { NextResponse, type NextRequest } from "next/server";

import {
  findOverlappingPairs,
  intervalsFromEvents,
} from "@/lib/agenda/conflicts";
import { getSavedEventsWithStatus } from "@/lib/db/attendees";
import { adminAuth } from "@/lib/firebase/admin";
import type { AttendeeStatus, EventItem } from "@/lib/types";
import {
  getDataSourceModeFromCookies,
  isMockDataSource,
} from "@/lib/data-source-mode";
import { mockInterestedEvents } from "@/lib/mocks/interested-events";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

function getBearerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }
  return authorization.slice("Bearer ".length).trim();
}

interface WeekAgendaEvent extends EventItem {
  status: AttendeeStatus;
}

export async function GET(request: NextRequest) {
  const token = getBearerToken(request);
  if (!token) {
    return NextResponse.json(
      { ok: false, message: "Inicia sesion para ver tu agenda." },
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

  const refParam = request.nextUrl.searchParams.get("ref")?.trim();
  const refDate = refParam ? new Date(refParam) : new Date();
  const weekStart = startOfWeek(Number.isNaN(refDate.getTime()) ? new Date() : refDate, {
    weekStartsOn: 1,
  });
  const weekEnd = endOfWeek(Number.isNaN(refDate.getTime()) ? new Date() : refDate, {
    weekStartsOn: 1,
  });

  const dataSourceMode = await getDataSourceModeFromCookies();
  const useMocks = isMockDataSource(dataSourceMode, isDemoMocksEnabled);

  if (useMocks) {
    const events: WeekAgendaEvent[] = mockInterestedEvents.map((e) => ({
      ...e,
      status: "interested" as const,
    }));
    const inWeek = events.filter((e) => {
      const t = new Date(e.date).getTime();
      return t >= weekStart.getTime() && t <= weekEnd.getTime();
    });
    const intervals = intervalsFromEvents(inWeek);
    const conflicts = findOverlappingPairs(intervals).map(([a, b]) => ({
      eventIds: [a, b] as [string, string],
    }));
    return NextResponse.json({
      ok: true,
      weekStart: weekStart.toISOString(),
      weekEnd: weekEnd.toISOString(),
      events: inWeek,
      conflicts,
    });
  }

  try {
    const rows = await getSavedEventsWithStatus(decodedToken.uid);
    const inWeek: WeekAgendaEvent[] = rows
      .filter(({ event }) => {
        const t = new Date(event.date).getTime();
        return (
          !Number.isNaN(t) && t >= weekStart.getTime() && t <= weekEnd.getTime()
        );
      })
      .map(({ event, status }) => ({ ...event, status }));

    const intervals = intervalsFromEvents(inWeek);
    const conflicts = findOverlappingPairs(intervals).map(([a, b]) => ({
      eventIds: [a, b] as [string, string],
    }));

    return NextResponse.json({
      ok: true,
      weekStart: weekStart.toISOString(),
      weekEnd: weekEnd.toISOString(),
      events: inWeek,
      conflicts,
    });
  } catch (error) {
    console.error("Error loading week agenda:", error);
    return NextResponse.json(
      { ok: false, message: "No se pudo cargar la agenda." },
      { status: 500 }
    );
  }
}
