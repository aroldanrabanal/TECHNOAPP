import { adminDb } from "@/lib/firebase/admin";

export interface ProfileSnapshot {
  uid: string;
  photoURL: string;
  username: string;
  fullName: string;
  email: string;
  friendsCount: number;
  interestedEventsCount: number;
}

function toNonEmptyString(value: unknown): string {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : "";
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
  const [userDoc, friendsCount, interestedEventsCount] = await Promise.all([
    userRef.get(),
    countQueryResults(userRef.collection("friends")),
    countQueryResults(
      adminDb
        .collectionGroup("attendees")
        .where("userId", "==", uid)
        .where("status", "==", "interested")
    ),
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
  };
}
