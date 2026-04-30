import { NextResponse, type NextRequest } from "next/server";

import { createOrGetChat, listUserChats } from "@/lib/db/chats";
import { adminAuth } from "@/lib/firebase/admin";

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
    const chats = await listUserChats(decoded.uid);
    return NextResponse.json({ ok: true, chats });
  } catch (error) {
    console.error("Error listing chats:", error);
    return NextResponse.json({ ok: false, message: "No se pudieron cargar chats." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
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
    const data = await createOrGetChat(decoded.uid, friendUid);
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FRIENDS") {
      return NextResponse.json({ ok: false, message: "Solo puedes abrir chats con amigos." }, { status: 403 });
    }
    if (error instanceof Error && error.message === "INVALID_FRIEND_UID") {
      return NextResponse.json({ ok: false, message: "friendUid invalido." }, { status: 400 });
    }
    console.error("Error creating chat:", error);
    return NextResponse.json({ ok: false, message: "No se pudo abrir el chat." }, { status: 500 });
  }
}
