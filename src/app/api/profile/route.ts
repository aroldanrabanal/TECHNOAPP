import { NextResponse, type NextRequest } from "next/server";

import { getProfileSnapshot, updateProfilePreferences } from "@/lib/db/profile";
import { isHabitualSlot } from "@/lib/musical-dna";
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
        favoriteTechnoStyles: [],
        favoriteVenues: [],
        habitualSlot: null,
        onboardingCompleted: false,
        onboardingStep: 0,
        musicalDNA: null,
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

  const payloadObject = payload as {
    favoriteTechnoStyles?: unknown;
    favoriteVenues?: unknown;
    habitualSlot?: unknown;
    onboardingCompleted?: unknown;
    onboardingStep?: unknown;
  };
  const favoriteTechnoStyles = Array.isArray(payloadObject.favoriteTechnoStyles)
    ? payloadObject.favoriteTechnoStyles.map(String)
    : undefined;
  const favoriteVenues = Array.isArray(payloadObject.favoriteVenues)
    ? payloadObject.favoriteVenues.map(String)
    : undefined;
  const habitualSlot = isHabitualSlot(payloadObject.habitualSlot)
    ? payloadObject.habitualSlot
    : undefined;
  const onboardingCompleted =
    typeof payloadObject.onboardingCompleted === "boolean"
      ? payloadObject.onboardingCompleted
      : undefined;
  const onboardingStep =
    typeof payloadObject.onboardingStep === "number" ? payloadObject.onboardingStep : undefined;

  if (
    favoriteTechnoStyles === undefined &&
    favoriteVenues === undefined &&
    habitualSlot === undefined &&
    onboardingCompleted === undefined &&
    onboardingStep === undefined
  ) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Debes enviar al menos uno de: favoriteTechnoStyles, favoriteVenues, habitualSlot, onboardingCompleted u onboardingStep.",
      },
      { status: 400 }
    );
  }

  try {
    const updatedProfile = await updateProfilePreferences(
      decodedToken.uid,
      {
        favoriteTechnoStyles,
        favoriteVenues,
        habitualSlot,
        onboardingCompleted,
        onboardingStep,
      }
    );
    return NextResponse.json({ ok: true, profile: updatedProfile });
  } catch (error) {
    console.error("Error updating profile:", error);
    return NextResponse.json(
      { ok: false, message: "No se pudo actualizar el perfil." },
      { status: 500 }
    );
  }
}
