import { NextResponse, type NextRequest } from "next/server";

import { adminAuth } from "@/lib/firebase/admin";
import { sendFriendRequest } from "@/lib/db/profile";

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
    return NextResponse.json({ ok: false, message: "Inicia sesion para enviar solicitudes." }, { status: 401 });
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

  const toUid = String((body as { toUid?: unknown }).toUid ?? "").trim();
  if (!toUid) {
    return NextResponse.json({ ok: false, message: "Debes indicar toUid." }, { status: 400 });
  }

  try {
    await sendFriendRequest(decodedToken.uid, toUid);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error sending friend request:", error);
    return NextResponse.json({ ok: false, message: "No se pudo enviar la solicitud." }, { status: 500 });
  }
}
