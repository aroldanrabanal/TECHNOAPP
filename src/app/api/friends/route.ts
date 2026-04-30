import { NextResponse, type NextRequest } from "next/server";

import { adminAuth } from "@/lib/firebase/admin";
import { getFriendCards, removeFriend } from "@/lib/db/profile";

function getBearerToken(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }
  return authorization.slice("Bearer ".length).trim();
}

async function verifyRequestUser(request: NextRequest) {
  const token = getBearerToken(request);
  if (!token) return null;
  try {
    return await adminAuth.verifyIdToken(token);
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const decoded = await verifyRequestUser(request);
  if (!decoded) {
    return NextResponse.json({ ok: false, message: "Sesion invalida." }, { status: 401 });
  }

  try {
    const friends = await getFriendCards(decoded.uid);
    return NextResponse.json({ ok: true, friends });
  } catch (error) {
    console.error("Error loading friends:", error);
    return NextResponse.json({ ok: false, message: "No se pudieron cargar amigos." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const decoded = await verifyRequestUser(request);
  if (!decoded) {
    return NextResponse.json({ ok: false, message: "Sesion invalida." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Payload invalido." }, { status: 400 });
  }

  const friendUid = String((body as { friendUid?: unknown }).friendUid ?? "").trim();
  if (!friendUid) {
    return NextResponse.json({ ok: false, message: "Debes indicar friendUid." }, { status: 400 });
  }

  try {
    await removeFriend(decoded.uid, friendUid);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error removing friend:", error);
    return NextResponse.json({ ok: false, message: "No se pudo eliminar amigo." }, { status: 500 });
  }
}
