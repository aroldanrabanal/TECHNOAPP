import { NextResponse, type NextRequest } from "next/server";

import { verifyAdminRequest } from "@/lib/admin/auth";
import {
  DATA_SOURCE_COOKIE,
  normalizeDataSourceMode,
} from "@/lib/data-source-mode";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export async function GET(request: NextRequest) {
  const admin = await verifyAdminRequest(request);

  if (!admin) {
    return NextResponse.json(
      { ok: false, message: "No autorizado." },
      { status: 403 }
    );
  }

  const mode = normalizeDataSourceMode(
    request.cookies.get(DATA_SOURCE_COOKIE)?.value
  );

  return NextResponse.json({ ok: true, mode });
}

export async function POST(request: NextRequest) {
  const admin = await verifyAdminRequest(request);

  if (!admin) {
    return NextResponse.json(
      { ok: false, message: "No autorizado." },
      { status: 403 }
    );
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Solicitud invalida." },
      { status: 400 }
    );
  }

  const mode = normalizeDataSourceMode(
    (payload as { mode?: string } | null)?.mode
  );

  const response = NextResponse.json({ ok: true, mode });
  response.cookies.set({
    name: DATA_SOURCE_COOKIE,
    value: mode,
    path: "/",
    sameSite: "lax",
    httpOnly: false,
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
