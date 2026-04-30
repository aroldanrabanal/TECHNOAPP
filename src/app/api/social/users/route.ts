import { NextResponse, type NextRequest } from "next/server";

import { adminAuth } from "@/lib/firebase/admin";
import { getSocialUserCards } from "@/lib/db/profile";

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
    return NextResponse.json({ ok: false, message: "Inicia sesion para usar social." }, { status: 401 });
  }

  let decodedToken;
  try {
    decodedToken = await adminAuth.verifyIdToken(token);
  } catch {
    return NextResponse.json({ ok: false, message: "Sesion invalida." }, { status: 401 });
  }

  try {
    const users = await getSocialUserCards(decodedToken.uid);
    return NextResponse.json({ ok: true, users });
  } catch (error) {
    console.error("Error loading social users:", error);
    return NextResponse.json({ ok: false, message: "No se pudieron cargar usuarios." }, { status: 500 });
  }
}
