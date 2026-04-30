import { NextResponse, type NextRequest } from "next/server";

import { getChatMessages, sendChatMessage } from "@/lib/db/chats";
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

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ chatId: string }> }
) {
  const decoded = await verifyRequestUser(request);
  if (!decoded) {
    return NextResponse.json({ ok: false, message: "Sesion invalida." }, { status: 401 });
  }

  const { chatId } = await context.params;
  if (!chatId) {
    return NextResponse.json({ ok: false, message: "chatId invalido." }, { status: 400 });
  }

  try {
    const messages = await getChatMessages(chatId, decoded.uid);
    return NextResponse.json({ ok: true, messages });
  } catch (error) {
    if (error instanceof Error && error.message === "CHAT_NOT_FOUND") {
      return NextResponse.json({ ok: false, message: "Chat no encontrado." }, { status: 404 });
    }
    if (error instanceof Error && error.message === "CHAT_FORBIDDEN") {
      return NextResponse.json({ ok: false, message: "Sin acceso al chat." }, { status: 403 });
    }
    console.error("Error loading messages:", error);
    return NextResponse.json({ ok: false, message: "No se pudieron cargar mensajes." }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ chatId: string }> }
) {
  const decoded = await verifyRequestUser(request);
  if (!decoded) {
    return NextResponse.json({ ok: false, message: "Sesion invalida." }, { status: 401 });
  }

  const { chatId } = await context.params;
  if (!chatId) {
    return NextResponse.json({ ok: false, message: "chatId invalido." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Payload invalido." }, { status: 400 });
  }

  const text = String((body as { text?: unknown }).text ?? "");
  if (!text.trim()) {
    return NextResponse.json({ ok: false, message: "Mensaje vacio." }, { status: 400 });
  }

  try {
    await sendChatMessage(chatId, decoded.uid, text);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "CHAT_NOT_FOUND") {
      return NextResponse.json({ ok: false, message: "Chat no encontrado." }, { status: 404 });
    }
    if (error instanceof Error && error.message === "CHAT_FORBIDDEN") {
      return NextResponse.json({ ok: false, message: "Sin acceso al chat." }, { status: 403 });
    }
    if (error instanceof Error && error.message === "EMPTY_MESSAGE") {
      return NextResponse.json({ ok: false, message: "Mensaje vacio." }, { status: 400 });
    }
    if (error instanceof Error && error.message === "MESSAGE_TOO_LONG") {
      return NextResponse.json({ ok: false, message: "Mensaje demasiado largo." }, { status: 400 });
    }
    console.error("Error sending message:", error);
    return NextResponse.json({ ok: false, message: "No se pudo enviar el mensaje." }, { status: 500 });
  }
}
