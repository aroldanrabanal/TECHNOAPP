import { NextResponse, type NextRequest } from "next/server";

import { getInterestedEventsForUser } from "@/lib/db/attendees";
import { adminAuth } from "@/lib/firebase/admin";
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
    return NextResponse.json({ ok: true, events: mockInterestedEvents });
  }

  try {
    const events = await getInterestedEventsForUser(decodedToken.uid);
    return NextResponse.json({ ok: true, events });
  } catch (error) {
    console.error("Error loading interested events:", error);
    return NextResponse.json(
      { ok: false, message: "No se pudo cargar tu calendario." },
      { status: 500 }
    );
  }
}
