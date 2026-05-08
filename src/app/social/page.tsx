"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { Check, Search, UserMinus, UserPlus, X } from "lucide-react";

import { GlitchText } from "@/components/glitch-text";
import { useAuth } from "@/hooks/use-auth";

interface SocialUser {
  uid: string;
  photoURL: string;
  username: string;
  fullName: string;
  favoriteTechnoStyles: string[];
  requestStatus: "none" | "pending" | "friends";
}

interface IncomingRequest {
  fromUid: string;
  fromUsername: string;
  fromPhotoURL: string;
  createdAt?: string;
}

interface FriendItem {
  uid: string;
  username: string;
  photoURL: string;
}

const previewUsers: Array<{
  id: string;
  username: string;
  fullName: string;
  styles: string[];
}> = [
  {
    id: "preview-1",
    username: "acidpulse",
    fullName: "Nina V.",
    styles: ["Acid", "Hard Groove"],
  },
  {
    id: "preview-2",
    username: "warehousekid",
    fullName: "Tom R.",
    styles: ["Industrial", "Peak Time"],
  },
  {
    id: "preview-3",
    username: "praguenights",
    fullName: "Lucie M.",
    styles: ["Hypnotic", "Minimal"],
  },
  {
    id: "preview-4",
    username: "vinylsignal",
    fullName: "Alex K.",
    styles: ["Detroit", "Raw Techno"],
  },
];

export default function SocialPage() {
  const { user, loading } = useAuth();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<SocialUser[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<IncomingRequest[]>([]);
  const [friends, setFriends] = useState<FriendItem[]>([]);
  const [friendsQuery, setFriendsQuery] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const currentUser = user;
    let ignore = false;

    async function loadUsers() {
      try {
        setLoadingUsers(true);
        setError(null);
        const token = await currentUser.getIdToken();
        const [usersResponse, requestsResponse, friendsResponse] = await Promise.all([
          fetch("/api/social/users", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("/api/friends/requests", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch("/api/friends", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        const data = (await usersResponse.json()) as {
          ok: boolean;
          users?: SocialUser[];
          message?: string;
        };
        const requestsData = (await requestsResponse.json()) as {
          ok: boolean;
          requests?: IncomingRequest[];
          message?: string;
        };
        const friendsData = (await friendsResponse.json()) as {
          ok: boolean;
          friends?: FriendItem[];
          message?: string;
        };
        if (ignore) return;
        if (!usersResponse.ok || !data.users) {
          throw new Error(data.message ?? "No se pudieron cargar usuarios.");
        }
        if (!requestsResponse.ok || !requestsData.requests) {
          throw new Error(requestsData.message ?? "No se pudieron cargar solicitudes.");
        }
        if (!friendsResponse.ok || !friendsData.friends) {
          throw new Error(friendsData.message ?? "No se pudieron cargar amigos.");
        }
        setUsers(data.users);
        setIncomingRequests(requestsData.requests);
        setFriends(friendsData.friends);
      } catch {
        if (!ignore) {
          setError("No se pudieron cargar usuarios.");
        }
      } finally {
        if (!ignore) {
          setLoadingUsers(false);
        }
      }
    }

    void loadUsers();

    return () => {
      ignore = true;
    };
  }, [user]);

  const filteredUsers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return users;
    return users.filter((candidate) =>
      [candidate.username, candidate.fullName, ...candidate.favoriteTechnoStyles]
        .join(" ")
        .toLowerCase()
        .includes(normalized)
    );
  }, [query, users]);

  const filteredFriends = useMemo(() => {
    const normalized = friendsQuery.trim().toLowerCase();
    if (!normalized) return friends;
    return friends.filter((friend) => friend.username.toLowerCase().includes(normalized));
  }, [friends, friendsQuery]);

  const sendRequest = async (toUid: string) => {
    if (!user) return;
    const currentUser = user;
    setUsers((current) =>
      current.map((candidate) =>
        candidate.uid === toUid
          ? { ...candidate, requestStatus: "pending" }
          : candidate
      )
    );
    try {
      const token = await currentUser.getIdToken();
      await fetch("/api/friends/request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ toUid }),
      });
    } catch {
      setUsers((current) =>
        current.map((candidate) =>
          candidate.uid === toUid
            ? { ...candidate, requestStatus: "none" }
            : candidate
        )
      );
      setError("No se pudo enviar la solicitud de amistad.");
    }
  };

  const respondRequest = async (fromUid: string, action: "accept" | "reject") => {
    if (!user) return;
    const currentUser = user;
    const previous = incomingRequests;
    setIncomingRequests((current) => current.filter((request) => request.fromUid !== fromUid));
    if (action === "accept") {
      setUsers((current) =>
        current.map((candidate) =>
          candidate.uid === fromUid
            ? { ...candidate, requestStatus: "friends" }
            : candidate
        )
      );
      const accepted = incomingRequests.find((request) => request.fromUid === fromUid);
      if (accepted) {
        setFriends((current) =>
          current.some((friend) => friend.uid === fromUid)
            ? current
            : [
                ...current,
                {
                  uid: accepted.fromUid,
                  username: accepted.fromUsername,
                  photoURL: accepted.fromPhotoURL,
                },
              ]
        );
      }
    }
    try {
      const token = await currentUser.getIdToken();
      const response = await fetch("/api/friends/request/respond", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ fromUid, action }),
      });
      if (!response.ok) {
        throw new Error("No se pudo responder.");
      }
    } catch {
      setIncomingRequests(previous);
      if (action === "accept") {
        setUsers((current) =>
          current.map((candidate) =>
            candidate.uid === fromUid
              ? { ...candidate, requestStatus: "none" }
              : candidate
          )
        );
        setFriends((current) => current.filter((friend) => friend.uid !== fromUid));
      }
      setError("No se pudo responder la solicitud.");
    }
  };

  const removeFriendship = async (friendUid: string) => {
    if (!user) return;
    const currentUser = user;
    const previousFriends = friends;
    setFriends((current) => current.filter((friend) => friend.uid !== friendUid));
    setUsers((current) =>
      current.map((candidate) =>
        candidate.uid === friendUid
          ? { ...candidate, requestStatus: "none" }
          : candidate
      )
    );
    try {
      const token = await currentUser.getIdToken();
      const response = await fetch("/api/friends", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ friendUid }),
      });
      if (!response.ok) {
        throw new Error("No se pudo eliminar amigo.");
      }
    } catch {
      setFriends(previousFriends);
      setUsers((current) =>
        current.map((candidate) =>
          candidate.uid === friendUid
            ? { ...candidate, requestStatus: "friends" }
            : candidate
        )
      );
      setError("No se pudo eliminar este amigo.");
    }
  };

  return (
    <main className="relative min-h-screen">
      <div className="mx-auto flex w-full max-w-screen-xl flex-col px-4 py-10 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-[2rem] border border-[#00e5ff28] px-6 py-8 sm:px-8">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(0,229,255,0.08),transparent_45%,rgba(255,0,170,0.08))]" />
          <div className="relative">
            <GlitchText as="h1" text="SOCIAL" className="text-4xl font-black sm:text-6xl" />
            <p className="mt-3 max-w-2xl font-mono text-xs uppercase tracking-[0.18em] text-[#d4f9ffbe] sm:text-sm">
              Busca usuarios, descubre sus estilos favoritos y conecta con la comunidad techno.
            </p>
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-[#00e5ff2e] bg-[#031028ab] px-3 py-2">
              <Search className="h-4 w-4 text-[#00e5ff9a]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por usuario, nombre o estilo..."
                className="w-full border-none bg-transparent font-mono text-sm text-white outline-none placeholder:text-[#7cc8d3]"
              />
            </div>
          </div>
        </section>

        {loading || (Boolean(user) && loadingUsers) ? (
          <p className="mt-6 font-mono text-xs uppercase tracking-[0.16em] text-[#00e5ff8f]">
            Cargando comunidad...
          </p>
        ) : null}

        {!loading && !user ? (
          <section className="mt-6 rounded-3xl border border-[#00e5ff2b] bg-[#050b1ac4] p-5 sm:p-6">
            <div className="mb-5">
              <h2
                className="text-2xl font-black uppercase text-white sm:text-3xl"
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                Conecta con la escena techno de Praga
              </h2>
              <p className="mt-2 max-w-xl font-mono text-[11px] uppercase tracking-[0.14em] text-[#bff7ffb5] sm:text-xs">
                Descubre quién va a los mismos eventos que tú
              </p>
              <Link href="/login?signup=true" className="cyber-btn cyber-btn-primary mt-4 inline-flex px-5 py-2.5">
                Unirse gratis
              </Link>
            </div>

            <div className="relative">
              <div className="grid gap-3 md:grid-cols-2">
                {previewUsers.map((candidate) => (
                  <article
                    key={candidate.id}
                    className="relative overflow-hidden rounded-2xl border border-[#00e5ff1e] bg-[#071126d6] p-4"
                  >
                    <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-b from-[#02081266] via-[#02081280] to-[#020812de]" />
                    <div className="pointer-events-none absolute inset-0 z-30 backdrop-blur-[2px]" />
                    <div className="relative z-10 flex items-start gap-3 blur-[1.8px]">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#00e5ff4d] bg-[#00e5ff14] font-black text-[#80f3ff]">
                        {candidate.fullName.slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className="truncate font-black text-white"
                          style={{ fontFamily: "var(--font-orbitron)" }}
                        >
                          @{candidate.username}
                        </p>
                        <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-[#a8e9f2]">
                          {candidate.fullName}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {candidate.styles.map((style) => (
                            <span
                              key={`${candidate.id}-${style}`}
                              className="rounded-full border border-[#00e5ff3b] bg-[#00e5ff12] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[#9ff1ff]"
                            >
                              {style}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center rounded-2xl border border-[#00e5ff33]">
                <span className="hud-badge hud-badge-cyan">Vista previa bloqueada</span>
              </div>
            </div>
          </section>
        ) : null}

        {error && (
          <p className="mt-6 rounded-xl border border-[#ff00aa55] bg-[#ff00aa1a] px-4 py-3 font-mono text-xs uppercase tracking-[0.14em] text-[#ff77cf]">
            {error}
          </p>
        )}

        {!loading && user && (
          <>
            <section className="mt-8">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#00e5ff9f]">
                Mis amigos
              </h2>
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#00e5ff2d] bg-[#031428b5] px-3 py-2">
                <Search className="h-4 w-4 text-[#00e5ff9a]" />
                <input
                  value={friendsQuery}
                  onChange={(event) => setFriendsQuery(event.target.value)}
                  placeholder="Buscar entre amigos..."
                  className="w-full border-none bg-transparent font-mono text-sm text-white outline-none placeholder:text-[#7cc8d3]"
                />
              </div>

              {filteredFriends.length === 0 ? (
                <p className="mt-3 rounded-xl border border-[#00e5ff24] bg-[#031428b5] px-4 py-3 font-mono text-xs uppercase tracking-[0.15em] text-[#9deffd]">
                  Aun no tienes amigos agregados.
                </p>
              ) : (
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {filteredFriends.map((friend) => (
                    <article
                      key={friend.uid}
                      className="neon-panel rounded-xl border border-[#00e5ff22] p-4"
                    >
                      <div className="flex items-center gap-3">
                        {friend.photoURL ? (
                          <Image
                            src={friend.photoURL}
                            alt={`Foto de ${friend.username}`}
                            width={48}
                            height={48}
                            className="rounded-full border border-[#00e5ff66] object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#00e5ff66] bg-[#00e5ff16] font-black text-[#00e5ff]">
                            {friend.username.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                            @{friend.username}
                          </p>
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#00e5ff8a]">
                            En tu red
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={() => void removeFriendship(friend.uid)}
                          className="cyber-btn inline-flex items-center gap-2 text-[10px]"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                          Quitar amistad
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-8">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#ff00aa9f]">
                Solicitudes recibidas
              </h2>
              {incomingRequests.length === 0 ? (
                <p className="mt-3 rounded-xl border border-[#00e5ff24] bg-[#031428b5] px-4 py-3 font-mono text-xs uppercase tracking-[0.15em] text-[#9deffd]">
                  No tienes solicitudes pendientes.
                </p>
              ) : (
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {incomingRequests.map((request) => (
                    <article
                      key={request.fromUid}
                      className="neon-panel rounded-xl border border-[#ff00aa3c] p-4"
                    >
                      <div className="flex items-center gap-3">
                        {request.fromPhotoURL ? (
                          <Image
                            src={request.fromPhotoURL}
                            alt={`Foto de ${request.fromUsername}`}
                            width={48}
                            height={48}
                            className="rounded-full border border-[#ff00aa66] object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#ff00aa66] bg-[#ff00aa1b] font-black text-[#ff79d9]">
                            {request.fromUsername.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                            @{request.fromUsername}
                          </p>
                          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#ff9fe8b8]">
                            Quiere conectar contigo
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void respondRequest(request.fromUid, "reject")}
                          className="cyber-btn px-3 py-1.5 text-[10px]"
                        >
                          <X className="h-3.5 w-3.5" />
                          Rechazar
                        </button>
                        <button
                          type="button"
                          onClick={() => void respondRequest(request.fromUid, "accept")}
                          className="cyber-btn cyber-btn-primary px-3 py-1.5 text-[10px]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Aceptar
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-8 grid gap-4 md:grid-cols-2">
              {filteredUsers.map((candidate) => (
                <article
                  key={candidate.uid}
                  className="neon-panel rounded-2xl border border-[#00e5ff22] p-5"
                >
                  <div className="flex items-start gap-4">
                    {candidate.photoURL ? (
                      <Image
                        src={candidate.photoURL}
                        alt={`Foto de ${candidate.username}`}
                        width={64}
                        height={64}
                        className="rounded-full border border-[#00e5ff66] object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-16 w-16 items-center justify-center rounded-full border border-[#00e5ff66] bg-[#00e5ff16] font-black text-[#00e5ff]"
                        style={{ fontFamily: "var(--font-orbitron)" }}
                      >
                        {(candidate.fullName || candidate.username || "U")
                          .slice(0, 1)
                          .toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                        @{candidate.username}
                      </p>
                      <p className="truncate font-mono text-xs uppercase tracking-[0.14em] text-[#00e5ff8f]">
                        {candidate.fullName || "Usuario"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ff00aa9e]">
                      Estilos favoritos
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(candidate.favoriteTechnoStyles.length > 0
                        ? candidate.favoriteTechnoStyles
                        : ["Sin estilos definidos"]
                      ).map((style) => (
                        <span
                          key={`${candidate.uid}-${style}`}
                          className="rounded-full border border-[#00e5ff3f] bg-[#00e5ff15] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#9ef5ff]"
                        >
                          {style}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex justify-end">
                    {candidate.requestStatus === "friends" ? (
                      <span className="hud-badge hud-badge-cyan">Ya son amigos</span>
                    ) : candidate.requestStatus === "pending" ? (
                      <span className="hud-badge hud-badge-magenta">Solicitud enviada</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void sendRequest(candidate.uid)}
                        className="cyber-btn inline-flex items-center gap-2 text-[10px]"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Enviar solicitud
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
