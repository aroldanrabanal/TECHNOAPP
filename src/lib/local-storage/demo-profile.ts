"use client";

import { buildMusicalDNA, type HabitualSlot, type MusicalDNA } from "@/lib/musical-dna";

const PROFILE_STORAGE_KEY = "technoapp.demo.profile";
const INTEREST_STORAGE_KEY = "technoapp.demo.interests";
const ATTENDANCE_STORAGE_KEY = "technoapp.demo.attendance";

export interface DemoProfileSnapshot {
  uid: string;
  photoURL: string;
  username: string;
  fullName: string;
  email: string;
  friendsCount: number;
  interestedEventsCount: number;
  favoriteTechnoStyles: string[];
  favoriteVenues: string[];
  habitualSlot: HabitualSlot | null;
  onboardingCompleted: boolean;
  onboardingStep: number;
  musicalDNA: MusicalDNA | null;
}

function parseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function toUsername(email?: string | null, displayName?: string | null): string {
  const fromEmail = (email ?? "").trim().split("@")[0]?.trim();
  if (fromEmail) return fromEmail.toLowerCase();

  const safeName = (displayName ?? "").trim();
  if (!safeName) return "usuario";

  return (
    safeName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 24) || "usuario"
  );
}

export function getLocalInterestIds(): string[] {
  if (typeof window === "undefined") return [];
  const parsed = parseJson<string[]>(window.localStorage.getItem(INTEREST_STORAGE_KEY));
  return Array.isArray(parsed) ? parsed : [];
}

export function isInterestedInEvent(eventId: string): boolean {
  return getLocalInterestIds().includes(eventId);
}

export function setInterestedInEvent(eventId: string, interested: boolean): void {
  if (typeof window === "undefined") return;
  const next = new Set(getLocalInterestIds());
  if (interested) {
    next.add(eventId);
  } else {
    next.delete(eventId);
  }
  window.localStorage.setItem(INTEREST_STORAGE_KEY, JSON.stringify(Array.from(next)));
}

export function getAttendanceMap(): Record<string, "interested" | "going"> {
  if (typeof window === "undefined") return {};
  const parsed = parseJson<Record<string, "interested" | "going">>(
    window.localStorage.getItem(ATTENDANCE_STORAGE_KEY)
  );
  if (!parsed || typeof parsed !== "object") return {};
  const entries = Object.entries(parsed).filter(([, value]) => value === "interested" || value === "going");
  return Object.fromEntries(entries);
}

export function getEventAttendanceStatus(eventId: string): "interested" | "going" | null {
  const map = getAttendanceMap();
  return map[eventId] ?? null;
}

export function setEventAttendanceStatus(
  eventId: string,
  status: "interested" | "going" | null
): void {
  if (typeof window === "undefined") return;
  const map = getAttendanceMap();
  if (status === null) {
    delete map[eventId];
  } else {
    map[eventId] = status;
  }
  window.localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(map));
}

/** Eventos con "me interesa" o "voy" (demo) */
export function countSavedDemoEvents(): number {
  const fromAttendance = new Set(Object.keys(getAttendanceMap()));
  for (const id of getLocalInterestIds()) {
    fromAttendance.add(id);
  }
  return fromAttendance.size;
}

export function upsertLocalProfileFromAuthUser(user: {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
}): DemoProfileSnapshot {
  const stored = getLocalProfile();
  const next: DemoProfileSnapshot = {
    uid: user.uid,
    photoURL: user.photoURL ?? stored?.photoURL ?? "",
    username: stored?.username || toUsername(user.email, user.displayName),
    fullName: user.displayName ?? stored?.fullName ?? "",
    email: user.email ?? stored?.email ?? "",
    friendsCount: stored?.friendsCount ?? 0,
    interestedEventsCount: countSavedDemoEvents(),
    favoriteTechnoStyles: stored?.favoriteTechnoStyles ?? [],
    favoriteVenues: stored?.favoriteVenues ?? [],
    habitualSlot: stored?.habitualSlot ?? null,
    onboardingCompleted: stored?.onboardingCompleted ?? false,
    onboardingStep: stored?.onboardingStep ?? 0,
    musicalDNA: stored?.musicalDNA ?? null,
  };

  if (typeof window !== "undefined") {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  }

  return next;
}

export function setLocalFavoriteTechnoStyles(styles: string[]): DemoProfileSnapshot | null {
  const profile = getLocalProfile();
  if (!profile || typeof window === "undefined") return profile;

  const next: DemoProfileSnapshot = {
    ...profile,
    favoriteTechnoStyles: Array.from(
      new Set(
        styles
          .map((style) => style.trim())
          .filter((style) => style.length > 0)
      )
    ),
  };
  const hasDNASource = next.favoriteTechnoStyles.length > 0 || next.favoriteVenues.length > 0 || Boolean(next.habitualSlot);
  next.musicalDNA = hasDNASource
    ? buildMusicalDNA({
        favoriteTechnoStyles: next.favoriteTechnoStyles,
        favoriteVenues: next.favoriteVenues,
        habitualSlot: next.habitualSlot ?? undefined,
      })
    : null;

  window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function setLocalOnboardingProfile(input: {
  favoriteTechnoStyles: string[];
  favoriteVenues: string[];
  habitualSlot: HabitualSlot;
  onboardingStep?: number;
}): DemoProfileSnapshot | null {
  const profile = getLocalProfile();
  if (!profile || typeof window === "undefined") return profile;

  const favoriteTechnoStyles = Array.from(
    new Set(
      input.favoriteTechnoStyles
        .map((style) => style.trim())
        .filter((style) => style.length > 0)
    )
  ).slice(0, 8);
  const favoriteVenues = Array.from(
    new Set(
      input.favoriteVenues
        .map((venue) => venue.trim())
        .filter((venue) => venue.length > 0)
    )
  ).slice(0, 6);
  const onboardingStep = typeof input.onboardingStep === "number" ? Math.max(0, Math.min(3, input.onboardingStep)) : 3;
  const musicalDNA = buildMusicalDNA({
    favoriteTechnoStyles,
    favoriteVenues,
    habitualSlot: input.habitualSlot,
  });

  const next: DemoProfileSnapshot = {
    ...profile,
    favoriteTechnoStyles,
    favoriteVenues,
    habitualSlot: input.habitualSlot,
    onboardingCompleted: true,
    onboardingStep,
    musicalDNA,
  };

  window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function getLocalProfile(): DemoProfileSnapshot | null {
  if (typeof window === "undefined") return null;
  return parseJson<DemoProfileSnapshot>(window.localStorage.getItem(PROFILE_STORAGE_KEY));
}
