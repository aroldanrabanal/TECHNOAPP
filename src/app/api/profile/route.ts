import { NextResponse, type NextRequest } from "next/server";

import { getProfileSnapshot, setFavoriteTechnoStyles } from "@/lib/db/profile";
import { adminAuth } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";

function isQuotaExceededError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");

  if (
    message.includes("RESOURCE_EXHAUSTED") ||
    message.toLowerCase().includes("quota exceeded")
  ) {
    return true;
  }

  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return code === 8 || code === "8" || code === "resource-exhausted";
  }

  return false;
}

function toUsername(email?: string, name?: string) {
  const safeEmail = (email ?? "").trim();
  const fromEmail = safeEmail.split("@")[0]?.trim();

  if (fromEmail) {
    return fromEmail.toLowerCase();
  }

  const safeName = (name ?? "").trim();
  if (!safeName) {
    return "usuario";
  }

  return (
    safeName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 24) || "usuario"
  );
}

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
      { ok: false, message: "Inicia sesion para ver tu perfil." },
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

  try {
    const profile = await getProfileSnapshot(decodedToken.uid);
    return NextResponse.json({ ok: true, profile });
  } catch (error) {
    if (isQuotaExceededError(error)) {
      const fallbackProfile = {
        uid: decodedToken.uid,
        photoURL: decodedToken.picture ?? "",
        username: toUsername(decodedToken.email, decodedToken.name),
        fullName: decodedToken.name ?? "",
        email: decodedToken.email ?? "",
        friendsCount: 0,
        interestedEventsCount: 0,
      };

      return NextResponse.json({
        ok: true,
        degraded: true,
        message: "Firestore con cuota excedida. Mostrando perfil parcial.",
        profile: fallbackProfile,
      });
    }

    console.error("Error loading profile:", error);
    return NextResponse.json(
      { ok: false, message: "No se pudo cargar el perfil." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const token = getBearerToken(request);
  if (!token) {
    return NextResponse.json(
      { ok: false, message: "Inicia sesion para editar tu perfil." },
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

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Payload invalido." },
      { status: 400 }
    );
  }

  const favoriteTechnoStyles = Array.isArray((payload as { favoriteTechnoStyles?: unknown }).favoriteTechnoStyles)
    ? ((payload as { favoriteTechnoStyles: unknown[] }).favoriteTechnoStyles as unknown[])
    : null;

  if (!favoriteTechnoStyles) {
    return NextResponse.json(
      { ok: false, message: "Debes enviar favoriteTechnoStyles." },
      { status: 400 }
    );
  }

  try {
    const savedStyles = await setFavoriteTechnoStyles(
      decodedToken.uid,
      favoriteTechnoStyles.map(String)
    );
    return NextResponse.json({ ok: true, favoriteTechnoStyles: savedStyles });
  } catch (error) {
    console.error("Error updating profile:", error);
    return NextResponse.json(
      { ok: false, message: "No se pudo actualizar el perfil." },
      { status: 500 }
    );
  }
}
