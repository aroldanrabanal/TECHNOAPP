"use client";

const PROFILE_STORAGE_KEY = "technoapp.demo.profile";
const INTEREST_STORAGE_KEY = "technoapp.demo.interests";

export interface DemoProfileSnapshot {
  uid: string;
  photoURL: string;
  username: string;
  fullName: string;
  email: string;
  friendsCount: number;
  interestedEventsCount: number;
  favoriteTechnoStyles: string[];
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
    interestedEventsCount: getLocalInterestIds().length,
    favoriteTechnoStyles: stored?.favoriteTechnoStyles ?? [],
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

  window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function getLocalProfile(): DemoProfileSnapshot | null {
  if (typeof window === "undefined") return null;
  return parseJson<DemoProfileSnapshot>(window.localStorage.getItem(PROFILE_STORAGE_KEY));
}
