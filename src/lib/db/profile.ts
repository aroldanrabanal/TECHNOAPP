import { adminDb } from "@/lib/firebase/admin";
import {
  buildMusicalDNA,
  isHabitualSlot,
  type HabitualSlot,
  type MusicalDNA,
} from "@/lib/musical-dna";

export interface ProfileSnapshot {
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

export interface SocialUserCard {
  uid: string;
  photoURL: string;
  username: string;
  fullName: string;
  favoriteTechnoStyles: string[];
  requestStatus: "none" | "pending" | "friends";
}

export interface IncomingFriendRequest {
  fromUid: string;
  fromUsername: string;
  fromPhotoURL: string;
  createdAt?: string;
}

export interface FriendCard {
  uid: string;
  username: string;
  photoURL: string;
}

function toNonEmptyString(value: unknown): string {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : "";
}

function isMissingIndexError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? (error as { code?: unknown }).code : undefined;
  const details = "details" in error ? String((error as { details?: unknown }).details ?? "") : "";
  return (code === 9 || code === "9") && details.toLowerCase().includes("requires an index");
}

function normalizeStyles(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter((item) => item.length > 0)
    )
  ).slice(0, 8);
}

function normalizeVenues(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter((item) => item.length > 0)
    )
  ).slice(0, 6);
}

function normalizeOnboardingStep(value: unknown): number {
  if (typeof value !== "number" || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(3, Math.floor(value)));
}

function normalizeMusicalDNA(value: unknown): MusicalDNA | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<MusicalDNA>;

  if (
    typeof candidate.archetype !== "string" ||
    typeof candidate.score !== "number" ||
    !candidate.styleVector ||
    !candidate.venueAffinity ||
    !candidate.slotWeight ||
    !Array.isArray(candidate.badges)
  ) {
    return null;
  }

  return {
    archetype: candidate.archetype,
    score: candidate.score,
    styleVector: candidate.styleVector as Record<string, number>,
    venueAffinity: candidate.venueAffinity as Record<string, number>,
    slotWeight: candidate.slotWeight as { early: number; peak: number; closing: number },
    badges: candidate.badges.filter((badge): badge is string => typeof badge === "string"),
  };
}

function deriveUsername({
  storedUsername,
  email,
  displayName,
}: {
  storedUsername: string;
  email: string;
  displayName: string;
}): string {
  if (storedUsername) return storedUsername;

  const fromEmail = email.split("@")[0]?.trim() ?? "";
  if (fromEmail) return fromEmail.toLowerCase();

  if (!displayName) return "usuario";

  return displayName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 24) || "usuario";
}

async function countQueryResults(query: FirebaseFirestore.Query): Promise<number> {
  try {
    const snapshot = await query.count().get();
    return Number(snapshot.data().count ?? 0);
  } catch {
    const snapshot = await query.get();
    return snapshot.size;
  }
}

export async function getProfileSnapshot(uid: string): Promise<ProfileSnapshot> {
  const userRef = adminDb.collection("users").doc(uid);
  /* Espejo de eventos guardados (me interesa + voy) */
  const interestedEventsCount = await countQueryResults(
    userRef.collection("interestedEvents")
  ).catch((error) => {
    if (isMissingIndexError(error)) {
      return 0;
    }
    throw error;
  });

  const [userDoc, friendsCount] = await Promise.all([
    userRef.get(),
    countQueryResults(userRef.collection("friends")),
  ]);

  const data = userDoc.data() ?? {};
  const displayName = toNonEmptyString(data.displayName);
  const fullName = toNonEmptyString(data.fullName) || displayName;
  const email = toNonEmptyString(data.email);
  const photoURL = toNonEmptyString(data.photoURL);
  const username = deriveUsername({
    storedUsername: toNonEmptyString(data.username),
    email,
    displayName,
  });

  return {
    uid,
    photoURL,
    username,
    fullName,
    email,
    friendsCount,
    interestedEventsCount,
    favoriteTechnoStyles: normalizeStyles(data.favoriteTechnoStyles),
    favoriteVenues: normalizeVenues(data.favoriteVenues),
    habitualSlot: isHabitualSlot(data.habitualSlot) ? data.habitualSlot : null,
    onboardingCompleted: Boolean(data.onboardingCompleted),
    onboardingStep: normalizeOnboardingStep(data.onboardingStep),
    musicalDNA: normalizeMusicalDNA(data.musicalDNA),
  };
}

export async function setFavoriteTechnoStyles(uid: string, styles: string[]): Promise<string[]> {
  const normalized = normalizeStyles(styles);
  await adminDb.collection("users").doc(uid).set(
    {
      favoriteTechnoStyles: normalized,
      updatedAt: new Date(),
    },
    { merge: true }
  );
  return normalized;
}

export interface ProfilePreferencesInput {
  favoriteTechnoStyles?: string[];
  favoriteVenues?: string[];
  habitualSlot?: HabitualSlot;
  onboardingCompleted?: boolean;
  onboardingStep?: number;
}

export async function updateProfilePreferences(
  uid: string,
  input: ProfilePreferencesInput
): Promise<{
  favoriteTechnoStyles: string[];
  favoriteVenues: string[];
  habitualSlot: HabitualSlot | null;
  onboardingCompleted: boolean;
  onboardingStep: number;
  musicalDNA: MusicalDNA | null;
}> {
  const current = await getProfileSnapshot(uid);
  const favoriteTechnoStyles = input.favoriteTechnoStyles
    ? normalizeStyles(input.favoriteTechnoStyles)
    : current.favoriteTechnoStyles;
  const favoriteVenues = input.favoriteVenues
    ? normalizeVenues(input.favoriteVenues)
    : current.favoriteVenues;
  const habitualSlot =
    input.habitualSlot !== undefined
      ? input.habitualSlot
      : current.habitualSlot ?? undefined;
  const onboardingCompleted =
    typeof input.onboardingCompleted === "boolean"
      ? input.onboardingCompleted
      : current.onboardingCompleted;
  const onboardingStep =
    typeof input.onboardingStep === "number"
      ? normalizeOnboardingStep(input.onboardingStep)
      : current.onboardingStep;

  const hasDNASourceData =
    favoriteTechnoStyles.length > 0 || favoriteVenues.length > 0 || Boolean(habitualSlot);
  const musicalDNA = hasDNASourceData
    ? buildMusicalDNA({
        favoriteTechnoStyles,
        favoriteVenues,
        habitualSlot: habitualSlot ?? undefined,
      })
    : null;

  await adminDb
    .collection("users")
    .doc(uid)
    .set(
      {
        favoriteTechnoStyles,
        favoriteVenues,
        habitualSlot: habitualSlot ?? null,
        onboardingCompleted,
        onboardingStep,
        musicalDNA,
        updatedAt: new Date(),
      },
      { merge: true }
    );

  return {
    favoriteTechnoStyles,
    favoriteVenues,
    habitualSlot: habitualSlot ?? null,
    onboardingCompleted,
    onboardingStep,
    musicalDNA,
  };
}

export async function getSocialUserCards(currentUid: string): Promise<SocialUserCard[]> {
  const snapshot = await adminDb.collection("users").limit(300).get();

  const users = snapshot.docs
    .map((doc) => {
      const data = doc.data();
      const uid = String(data.uid ?? doc.id);
      if (!uid || uid === currentUid) return null;
      const displayName = toNonEmptyString(data.displayName);
      return {
        uid,
        photoURL: toNonEmptyString(data.photoURL),
        username: deriveUsername({
          storedUsername: toNonEmptyString(data.username),
          email: toNonEmptyString(data.email),
          displayName,
        }),
        fullName: toNonEmptyString(data.fullName) || displayName,
        favoriteTechnoStyles: normalizeStyles(data.favoriteTechnoStyles),
      };
    })
    .filter((user): user is NonNullable<typeof user> => Boolean(user));

  const relationshipChecks = users.map(async (user) => {
    const [friendDoc, pendingRequestDoc] = await Promise.all([
      adminDb
        .collection("users")
        .doc(currentUid)
        .collection("friends")
        .doc(user.uid)
        .get(),
      adminDb
        .collection("users")
        .doc(user.uid)
        .collection("friendRequests")
        .doc(currentUid)
        .get(),
    ]);

    let requestStatus: SocialUserCard["requestStatus"] = "none";
    if (friendDoc.exists) {
      requestStatus = "friends";
    } else if (pendingRequestDoc.exists) {
      requestStatus = "pending";
    }

    return { ...user, requestStatus };
  });

  const withStatus = await Promise.all(relationshipChecks);
  return withStatus.sort((a, b) => a.username.localeCompare(b.username));
}

export async function sendFriendRequest(fromUid: string, toUid: string): Promise<void> {
  if (!toUid || toUid === fromUid) {
    throw new Error("Invalid friend request target.");
  }

  const [alreadyFriend, existingRequest] = await Promise.all([
    adminDb.collection("users").doc(fromUid).collection("friends").doc(toUid).get(),
    adminDb.collection("users").doc(toUid).collection("friendRequests").doc(fromUid).get(),
  ]);

  if (alreadyFriend.exists || existingRequest.exists) {
    return;
  }

  const fromProfile = await adminDb.collection("users").doc(fromUid).get();
  const fromData = fromProfile.data() ?? {};
  const displayName = toNonEmptyString(fromData.displayName);
  const payload = {
    fromUid,
    fromUsername: deriveUsername({
      storedUsername: toNonEmptyString(fromData.username),
      email: toNonEmptyString(fromData.email),
      displayName,
    }),
    fromPhotoURL: toNonEmptyString(fromData.photoURL),
    status: "pending",
    createdAt: new Date(),
  };

  await adminDb
    .collection("users")
    .doc(toUid)
    .collection("friendRequests")
    .doc(fromUid)
    .set(payload, { merge: true });
}

export async function getIncomingFriendRequests(uid: string): Promise<IncomingFriendRequest[]> {
  const snapshot = await adminDb
    .collection("users")
    .doc(uid)
    .collection("friendRequests")
    .get();

  const requests: IncomingFriendRequest[] = [];
  for (const doc of snapshot.docs) {
      const data = doc.data() ?? {};
      const fromUid = String(data.fromUid ?? doc.id);
      if (!fromUid) continue;
      const createdAtRaw = data.createdAt;
      const createdAt =
        createdAtRaw && typeof createdAtRaw === "object" && "toDate" in createdAtRaw
          ? (createdAtRaw as FirebaseFirestore.Timestamp).toDate().toISOString()
          : undefined;
      requests.push({
        fromUid,
        fromUsername: toNonEmptyString(data.fromUsername) || "usuario",
        fromPhotoURL: toNonEmptyString(data.fromPhotoURL),
        createdAt,
      });
    }
  return requests.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

export async function respondToFriendRequest(
  currentUid: string,
  fromUid: string,
  action: "accept" | "reject"
): Promise<void> {
  const requestRef = adminDb
    .collection("users")
    .doc(currentUid)
    .collection("friendRequests")
    .doc(fromUid);

  const requestDoc = await requestRef.get();
  if (!requestDoc.exists) {
    return;
  }

  if (action === "accept") {
    const [currentUserDoc, fromUserDoc] = await Promise.all([
      adminDb.collection("users").doc(currentUid).get(),
      adminDb.collection("users").doc(fromUid).get(),
    ]);
    const currentUserData = currentUserDoc.data() ?? {};
    const fromUserData = fromUserDoc.data() ?? {};

    const currentDisplayName = toNonEmptyString(currentUserData.displayName);
    const fromDisplayName = toNonEmptyString(fromUserData.displayName);

    await Promise.all([
      adminDb
        .collection("users")
        .doc(currentUid)
        .collection("friends")
        .doc(fromUid)
        .set(
          {
            uid: fromUid,
            username: deriveUsername({
              storedUsername: toNonEmptyString(fromUserData.username),
              email: toNonEmptyString(fromUserData.email),
              displayName: fromDisplayName,
            }),
            photoURL: toNonEmptyString(fromUserData.photoURL),
            createdAt: new Date(),
          },
          { merge: true }
        ),
      adminDb
        .collection("users")
        .doc(fromUid)
        .collection("friends")
        .doc(currentUid)
        .set(
          {
            uid: currentUid,
            username: deriveUsername({
              storedUsername: toNonEmptyString(currentUserData.username),
              email: toNonEmptyString(currentUserData.email),
              displayName: currentDisplayName,
            }),
            photoURL: toNonEmptyString(currentUserData.photoURL),
            createdAt: new Date(),
          },
          { merge: true }
        ),
    ]);
  }

  await requestRef.delete();
}

export async function getFriendCards(uid: string): Promise<FriendCard[]> {
  const snapshot = await adminDb
    .collection("users")
    .doc(uid)
    .collection("friends")
    .get();

  return snapshot.docs
    .map((doc) => {
      const data = doc.data() ?? {};
      const friendUid = String(data.uid ?? doc.id);
      if (!friendUid) return null;
      return {
        uid: friendUid,
        username: toNonEmptyString(data.username) || "usuario",
        photoURL: toNonEmptyString(data.photoURL),
      };
    })
    .filter((item): item is FriendCard => Boolean(item))
    .sort((a, b) => a.username.localeCompare(b.username));
}

export async function removeFriend(uid: string, friendUid: string): Promise<void> {
  if (!friendUid || friendUid === uid) {
    return;
  }

  await Promise.all([
    adminDb.collection("users").doc(uid).collection("friends").doc(friendUid).delete(),
    adminDb.collection("users").doc(friendUid).collection("friends").doc(uid).delete(),
  ]);
}
