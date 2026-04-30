import { adminDb } from "@/lib/firebase/admin";

interface UserBasic {
  uid: string;
  username: string;
  photoURL: string;
}

export interface ChatListItem {
  chatId: string;
  friend: UserBasic;
  lastMessageText: string;
  lastMessageAt?: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  senderUid: string;
  createdAt?: string;
}

function toNonEmptyString(value: unknown): string {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : "";
}

function toIsoDate(value: unknown): string | undefined {
  if (!value || typeof value !== "object") return undefined;
  if ("toDate" in value && typeof (value as { toDate?: unknown }).toDate === "function") {
    return ((value as FirebaseFirestore.Timestamp).toDate() ?? new Date()).toISOString();
  }
  return undefined;
}

function makeChatId(a: string, b: string): string {
  return [a, b].sort((x, y) => x.localeCompare(y)).join("__");
}

async function getUserBasic(uid: string): Promise<UserBasic> {
  const userDoc = await adminDb.collection("users").doc(uid).get();
  const data = userDoc.data() ?? {};
  return {
    uid,
    username: toNonEmptyString(data.username) || "usuario",
    photoURL: toNonEmptyString(data.photoURL),
  };
}

export async function createOrGetChat(currentUid: string, friendUid: string): Promise<{ chatId: string }> {
  if (!friendUid || friendUid === currentUid) {
    throw new Error("INVALID_FRIEND_UID");
  }

  const [friendLink, currentUser, friendUser] = await Promise.all([
    adminDb.collection("users").doc(currentUid).collection("friends").doc(friendUid).get(),
    getUserBasic(currentUid),
    getUserBasic(friendUid),
  ]);

  if (!friendLink.exists) {
    throw new Error("NOT_FRIENDS");
  }

  const chatId = makeChatId(currentUid, friendUid);
  const chatRef = adminDb.collection("chats").doc(chatId);
  const chatDoc = await chatRef.get();
  if (!chatDoc.exists) {
    await chatRef.set(
      {
        participantUids: [currentUid, friendUid].sort((a, b) => a.localeCompare(b)),
        participants: {
          [currentUid]: currentUser,
          [friendUid]: friendUser,
        },
        createdAt: new Date(),
        updatedAt: new Date(),
        lastMessageText: "",
        lastMessageAt: null,
      },
      { merge: true }
    );
  }
  return { chatId };
}

export async function listUserChats(currentUid: string): Promise<ChatListItem[]> {
  const snapshot = await adminDb
    .collection("chats")
    .where("participantUids", "array-contains", currentUid)
    .limit(100)
    .get();

  return snapshot.docs
    .map((doc) => {
      const data = doc.data() ?? {};
      const participantUids = Array.isArray(data.participantUids)
        ? (data.participantUids as unknown[]).map((item) => String(item))
        : [];
      const friendUid = participantUids.find((uid) => uid !== currentUid);
      if (!friendUid) return null;
      const participants = (data.participants ?? {}) as Record<string, unknown>;
      const friendData = (participants[friendUid] ?? {}) as Record<string, unknown>;

      return {
        chatId: doc.id,
        friend: {
          uid: friendUid,
          username: toNonEmptyString(friendData.username) || "usuario",
          photoURL: toNonEmptyString(friendData.photoURL),
        },
        lastMessageText: toNonEmptyString(data.lastMessageText),
        lastMessageAt: toIsoDate(data.lastMessageAt),
      };
    })
    .filter((item): item is ChatListItem => Boolean(item))
    .sort((a, b) => (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""));
}

async function validateChatParticipant(chatId: string, currentUid: string) {
  const chatRef = adminDb.collection("chats").doc(chatId);
  const chatDoc = await chatRef.get();
  if (!chatDoc.exists) {
    throw new Error("CHAT_NOT_FOUND");
  }
  const data = chatDoc.data() ?? {};
  const participantUids = Array.isArray(data.participantUids)
    ? (data.participantUids as unknown[]).map((item) => String(item))
    : [];
  if (!participantUids.includes(currentUid)) {
    throw new Error("CHAT_FORBIDDEN");
  }
  return { chatRef };
}

export async function getChatMessages(chatId: string, currentUid: string): Promise<ChatMessage[]> {
  await validateChatParticipant(chatId, currentUid);
  const snapshot = await adminDb
    .collection("chats")
    .doc(chatId)
    .collection("messages")
    .orderBy("createdAt", "asc")
    .limit(200)
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data() ?? {};
    return {
      id: doc.id,
      text: toNonEmptyString(data.text),
      senderUid: toNonEmptyString(data.senderUid),
      createdAt: toIsoDate(data.createdAt),
    };
  });
}

export async function sendChatMessage(chatId: string, currentUid: string, text: string): Promise<void> {
  const normalizedText = text.trim();
  if (!normalizedText) {
    throw new Error("EMPTY_MESSAGE");
  }
  if (normalizedText.length > 2000) {
    throw new Error("MESSAGE_TOO_LONG");
  }

  const { chatRef } = await validateChatParticipant(chatId, currentUid);
  const now = new Date();
  await Promise.all([
    chatRef.collection("messages").add({
      text: normalizedText,
      senderUid: currentUid,
      createdAt: now,
    }),
    chatRef.set(
      {
        lastMessageText: normalizedText.slice(0, 220),
        lastMessageAt: now,
        updatedAt: now,
      },
      { merge: true }
    ),
  ]);
}
