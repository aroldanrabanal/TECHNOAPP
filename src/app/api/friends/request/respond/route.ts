import { NextResponse, type NextRequest } from "next/server";

import { adminAuth } from "@/lib/firebase/admin";
import { respondToFriendRequest } from "@/lib/db/profile";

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
    return NextResponse.json({ ok: false, message: "Inicia sesion para responder solicitudes." }, { status: 401 });
  }

  let decodedToken;
  try {
    decodedToken = await adminAuth.verifyIdToken(token);
  } catch {
    return NextResponse.json({ ok: false, message: "Sesion invalida." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Payload invalido." }, { status: 400 });
  }

  const fromUid = String((body as { fromUid?: unknown }).fromUid ?? "").trim();
  const action = String((body as { action?: unknown }).action ?? "").trim();
  if (!fromUid || (action !== "accept" && action !== "reject")) {
    return NextResponse.json({ ok: false, message: "Parametros invalidos." }, { status: 400 });
  }

  try {
    await respondToFriendRequest(decodedToken.uid, fromUid, action);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error responding friend request:", error);
    return NextResponse.json({ ok: false, message: "No se pudo responder la solicitud." }, { status: 500 });
  }
}
