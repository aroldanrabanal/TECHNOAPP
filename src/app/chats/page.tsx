"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { MessageSquareText, Search } from "lucide-react";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

import { GlitchText } from "@/components/glitch-text";
import { useAuth } from "@/hooks/use-auth";
import { getClientDb } from "@/lib/firebase/client";

interface FriendItem {
  uid: string;
  username: string;
  photoURL: string;
}

interface ChatMessage {
  id: string;
  text: string;
  senderUid: string;
  createdAt?: string;
}

function buildChatId(a: string, b: string) {
  return [a, b].sort((x, y) => x.localeCompare(y)).join("__");
}

export default function ChatsPage() {
  const { user, loading } = useAuth();
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [friendsQuery, setFriendsQuery] = useState("");
  const [selectedFriendUid, setSelectedFriendUid] = useState<string | null>(null);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const db = getClientDb();
    setLoadingFriends(true);
    setError(null);
    const friendsRef = collection(db, "users", user.uid, "friends");
    const unsubscribe = onSnapshot(
      friendsRef,
      (snapshot) => {
        const nextFriends = snapshot.docs
          .map((doc) => {
            const data = doc.data() ?? {};
            return {
              uid: String(data.uid ?? doc.id),
              username:
                typeof data.username === "string" && data.username.trim()
                  ? data.username.trim()
                  : "usuario",
              photoURL:
                typeof data.photoURL === "string" && data.photoURL.trim()
                  ? data.photoURL.trim()
                  : "",
            };
          })
          .filter((friend) => friend.uid)
          .sort((a, b) => a.username.localeCompare(b.username));

        setFriends(nextFriends);
        setSelectedFriendUid((current) => {
          if (nextFriends.length === 0) return null;
          if (current && nextFriends.some((friend) => friend.uid === current)) {
            return current;
          }
          return nextFriends[0].uid;
        });
        setLoadingFriends(false);
      },
      () => {
        setLoadingFriends(false);
        setError("No se pudo cargar tu lista de amigos.");
      }
    );
    return () => unsubscribe();
  }, [user]);

  const filteredFriends = useMemo(() => {
    const normalized = friendsQuery.trim().toLowerCase();
    if (!normalized) return friends;
    return friends.filter((friend) => friend.username.toLowerCase().includes(normalized));
  }, [friends, friendsQuery]);

  const selectedFriend = filteredFriends.find((friend) => friend.uid === selectedFriendUid) ?? null;
  const selectedFriendFromAll = friends.find((friend) => friend.uid === selectedFriendUid) ?? null;

  useEffect(() => {
    if (!user || !selectedFriendUid) {
      setActiveChatId(null);
      setMessages([]);
      return;
    }
    const currentUser = user;
    const currentFriendUid = selectedFriendUid;
    let ignore = false;

    async function connectChat() {
      try {
        const db = getClientDb();
        setError(null);
        if (!ignore) setLoadingMessages(true);
        const selected = selectedFriendFromAll;
        if (!selected) {
          throw new Error("No se pudo abrir el chat.");
        }
        const chatId = buildChatId(currentUser.uid, currentFriendUid);
        const chatRef = doc(db, "chats", chatId);
        const existingChat = await getDoc(chatRef);
        if (!existingChat.exists()) {
          const userName =
            typeof currentUser.displayName === "string" && currentUser.displayName.trim()
              ? currentUser.displayName.trim()
              : "usuario";
          await setDoc(chatRef, {
            participantUids: [currentUser.uid, selected.uid].sort((a, b) => a.localeCompare(b)),
            participants: {
              [currentUser.uid]: {
                uid: currentUser.uid,
                username: userName,
                photoURL: currentUser.photoURL ?? "",
              },
              [selected.uid]: {
                uid: selected.uid,
                username: selected.username,
                photoURL: selected.photoURL ?? "",
              },
            },
            lastMessageText: "",
            lastMessageAt: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (!ignore) setActiveChatId(chatId);
      } catch (cause) {
        if (!ignore) {
          setError(cause instanceof Error ? cause.message : "No se pudo abrir el chat.");
          setActiveChatId(null);
          setMessages([]);
        }
      } finally {
        if (!ignore) {
          setLoadingMessages(false);
        }
      }
    }

    void connectChat();
    return () => {
      ignore = true;
    };
  }, [user, selectedFriendUid, selectedFriendFromAll]);

  useEffect(() => {
    if (!user || !activeChatId) {
      setMessages([]);
      return;
    }
    setLoadingMessages(true);
    setError(null);
    const db = getClientDb();
    const messagesQuery = query(
      collection(db, "chats", activeChatId, "messages"),
      orderBy("createdAt", "asc"),
      limit(200)
    );
    const unsubscribe = onSnapshot(
      messagesQuery,
      (snapshot) => {
        const nextMessages: ChatMessage[] = snapshot.docs.map((doc) => {
          const data = doc.data() ?? {};
          const rawCreatedAt = data.createdAt;
          const createdAt =
            rawCreatedAt && typeof rawCreatedAt === "object" && "toDate" in rawCreatedAt
              ? (rawCreatedAt as { toDate: () => Date }).toDate().toISOString()
              : undefined;
          return {
            id: doc.id,
            text: typeof data.text === "string" ? data.text : "",
            senderUid: typeof data.senderUid === "string" ? data.senderUid : "",
            createdAt,
          };
        });
        setMessages(nextMessages);
        setLoadingMessages(false);
      },
      () => {
        setLoadingMessages(false);
        setError("No se pudieron cargar mensajes.");
      }
    );
    return () => unsubscribe();
  }, [user, activeChatId]);

  const sendMessage = async () => {
    if (!user || !activeChatId || !draft.trim() || sending) return;
    const db = getClientDb();
    const nextText = draft.trim();
    setDraft("");
    try {
      setSending(true);
      const chatRef = doc(db, "chats", activeChatId);
      await addDoc(collection(db, "chats", activeChatId, "messages"), {
        text: nextText,
        senderUid: user.uid,
        createdAt: serverTimestamp(),
      });
      await updateDoc(chatRef, {
        lastMessageText: nextText.slice(0, 220),
        lastMessageAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      setDraft(nextText);
      setError("No se pudo enviar el mensaje.");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="relative min-h-screen">
      <div className="mx-auto flex w-full max-w-screen-xl flex-col px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <section className="relative overflow-hidden rounded-[2rem] border border-[#00e5ff28] px-4 py-7 sm:px-8">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(0,229,255,0.08),transparent_45%,rgba(255,0,170,0.08))]" />
          <div className="relative">
            <GlitchText as="h1" text="CHATS" className="text-3xl font-black sm:text-6xl" />
            <p className="mt-3 max-w-2xl font-mono text-xs uppercase tracking-[0.18em] text-[#d4f9ffbe] sm:text-sm">
              Tu red en vivo: selecciona un amigo y abre la sala de conversacion.
            </p>
          </div>
        </section>

        {loading || loadingFriends ? (
          <p className="mt-6 font-mono text-xs uppercase tracking-[0.16em] text-[#00e5ff8f]">
            Cargando chats...
          </p>
        ) : null}

        {!loading && !user ? (
          <p className="neon-panel mt-6 rounded-2xl p-5 font-mono text-sm uppercase tracking-[0.16em] text-[#00e5ff8f]">
            Inicia sesion para ver tus chats con amigos.
          </p>
        ) : null}

        {error ? (
          <p className="mt-6 rounded-xl border border-[#ff00aa55] bg-[#ff00aa1a] px-4 py-3 font-mono text-xs uppercase tracking-[0.14em] text-[#ff77cf]">
            {error}
          </p>
        ) : null}

        {!loading && user ? (
          <section className="mt-6 grid gap-4 lg:mt-8 lg:grid-cols-[340px_1fr]">
            <aside className="neon-panel rounded-2xl border border-[#00e5ff22] p-4">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#00e5ff9f]">
                Tus amigos
              </h2>
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#00e5ff2d] bg-[#031428b5] px-3 py-2">
                <Search className="h-4 w-4 text-[#00e5ff9a]" />
                <input
                  value={friendsQuery}
                  onChange={(event) => setFriendsQuery(event.target.value)}
                  placeholder="Buscar amigo..."
                  className="w-full border-none bg-transparent font-mono text-sm text-white outline-none placeholder:text-[#7cc8d3]"
                />
              </div>
              <div className="mt-4 space-y-2">
                {filteredFriends.length === 0 ? (
                  <p className="rounded-xl border border-[#00e5ff24] bg-[#031428b5] px-4 py-3 font-mono text-xs uppercase tracking-[0.15em] text-[#9deffd]">
                    No hay amigos para mostrar.
                  </p>
                ) : (
                  filteredFriends.map((friend) => {
                    const isActive = friend.uid === selectedFriendUid;
                    return (
                      <button
                        key={friend.uid}
                        type="button"
                        onClick={() => setSelectedFriendUid(friend.uid)}
                        className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${
                          isActive
                            ? "border-[#00e5ff80] bg-[#00e5ff1f]"
                            : "border-[#00e5ff24] bg-[#031428b5] hover:border-[#00e5ff4a]"
                        }`}
                      >
                        {friend.photoURL ? (
                          <Image
                            src={friend.photoURL}
                            alt={`Foto de ${friend.username}`}
                            width={40}
                            height={40}
                            className="rounded-full border border-[#00e5ff66] object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#00e5ff66] bg-[#00e5ff16] font-black text-[#00e5ff]">
                            {friend.username.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                            @{friend.username}
                          </p>
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#00e5ff8a]">
                            Amigo
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            <div className="neon-panel relative overflow-hidden rounded-2xl border border-[#ff00aa2c] p-4 sm:p-5">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,0,170,0.13),transparent_55%)]" />
              <div className="relative">
                {!selectedFriend ? (
                  <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-[#00e5ff3a] bg-[#03142890] p-8 text-center sm:min-h-[420px]">
                    <MessageSquareText className="h-10 w-10 text-[#00e5ff8e]" />
                    <p className="mt-4 font-mono text-xs uppercase tracking-[0.16em] text-[#9deffd]">
                      Selecciona un amigo para abrir el chat.
                    </p>
                  </div>
                ) : (
                  <>
                    <header className="flex items-center gap-3 rounded-xl border border-[#00e5ff2f] bg-[#031428b5] px-3 py-2">
                      {selectedFriend.photoURL ? (
                        <Image
                          src={selectedFriend.photoURL}
                          alt={`Foto de ${selectedFriend.username}`}
                          width={40}
                          height={40}
                          className="rounded-full border border-[#00e5ff66] object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#00e5ff66] bg-[#00e5ff16] font-black text-[#00e5ff]">
                          {selectedFriend.username.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                          @{selectedFriend.username}
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#00e5ff8a]">
                          Conexion activa
                        </p>
                      </div>
                    </header>

                    <div className="mt-4 max-h-[48vh] min-h-[280px] space-y-3 overflow-y-auto rounded-xl border border-[#00e5ff2a] bg-[#020e1fb8] p-3 sm:max-h-[52vh] sm:min-h-[330px]">
                      {loadingMessages && messages.length === 0 ? (
                        <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#9deffd]">
                          Cargando conversacion...
                        </p>
                      ) : null}
                      {messages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${message.senderUid === user?.uid ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-xl border px-3 py-2 font-mono text-xs tracking-[0.04em] ${
                              message.senderUid === user?.uid
                                ? "border-[#00e5ff5c] bg-[#00e5ff1e] text-[#d8fbff]"
                                : "border-[#ff00aa50] bg-[#ff00aa1b] text-[#ffd4f2]"
                            }`}
                          >
                            {message.text}
                          </div>
                        </div>
                      ))}
                      {!loadingMessages && messages.length === 0 ? (
                        <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#9deffd]">
                          Aun no hay mensajes. Rompe el hielo.
                        </p>
                      ) : null}
                    </div>

                    <footer className="mt-4 rounded-xl border border-[#00e5ff2f] bg-[#031428b5] p-3">
                      <div className="flex items-center gap-2">
                        <input
                          value={draft}
                          onChange={(event) => setDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              void sendMessage();
                            }
                          }}
                          placeholder="Escribe un mensaje..."
                          className="w-full rounded-lg border border-[#00e5ff3a] bg-[#021123] px-3 py-2 font-mono text-sm text-white placeholder:text-[#7cc8d3] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void sendMessage()}
                          disabled={!draft.trim() || sending}
                          className="cyber-btn cyber-btn-primary px-3 py-2 text-[10px] disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          Enviar
                        </button>
                      </div>
                    </footer>
                  </>
                )}
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
