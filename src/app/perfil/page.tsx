"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { GlitchText } from "@/components/glitch-text";
import { useAuth } from "@/hooks/use-auth";
import { upsertLocalProfileFromAuthUser } from "@/lib/local-storage/demo-profile";
import { isProfileLocalOnly } from "@/lib/runtime-flags";
import { TECHNO_STYLE_OPTIONS } from "@/lib/techno-styles";

interface ProfileResponse {
  ok: boolean;
  message?: string;
  profile?: {
    uid: string;
    photoURL: string;
    username: string;
    fullName: string;
    email: string;
    friendsCount: number;
    interestedEventsCount: number;
    favoriteTechnoStyles: string[];
  };
}

interface WeeklyAgendaResponse {
  ok: boolean;
  message?: string;
  events?: Array<{
    id: string;
    title: string;
    venue: string;
    date: string;
    endDate?: string;
    status: "going" | "interested";
  }>;
  conflicts?: Array<{ eventIds: [string, string] }>;
}

type WeeklyAgendaEvent = NonNullable<WeeklyAgendaResponse["events"]>[number];

interface AgendaRow extends WeeklyAgendaEvent {
  hasConflict: boolean;
}

function formatDayKey(dateIso: string): string {
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function buildConflictIdSet(
  conflicts: NonNullable<WeeklyAgendaResponse["conflicts"]> | undefined
): Set<string> {
  const out = new Set<string>();
  if (!Array.isArray(conflicts)) return out;
  for (const c of conflicts) {
    const [a, b] = c?.eventIds ?? [];
    if (a) out.add(a);
    if (b) out.add(b);
  }
  return out;
}

export default function PerfilPage() {
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState<ProfileResponse["profile"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [agendaEvents, setAgendaEvents] = useState<AgendaRow[]>([]);
  const [loadingAgenda, setLoadingAgenda] = useState(false);
  const [savingStyles, setSavingStyles] = useState(false);
  const [styleSearch, setStyleSearch] = useState("");

  const filteredStyleOptions = useMemo(() => {
    const query = styleSearch.trim().toLowerCase();
    if (!query) return TECHNO_STYLE_OPTIONS;
    return TECHNO_STYLE_OPTIONS.filter((style) => style.toLowerCase().includes(query));
  }, [styleSearch]);

  useEffect(() => {
    if (!user) return;

    let ignore = false;
    const currentUser = user;

    async function loadProfile() {
      if (isProfileLocalOnly) {
        const localProfile = upsertLocalProfileFromAuthUser({
          uid: currentUser.uid,
          displayName: currentUser.displayName,
          email: currentUser.email,
          photoURL: currentUser.photoURL,
        });
        if (!ignore) {
          setProfile(localProfile);
          setLoadingProfile(false);
        }
        return;
      }

      try {
        setLoadingProfile(true);
        setError(null);
        const token = await currentUser.getIdToken();
        const response = await fetch("/api/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await response.json()) as ProfileResponse;

        if (ignore) return;

        if (!response.ok || !data.profile) {
          throw new Error(data.message ?? "No se pudo cargar el perfil.");
        }

        setProfile(data.profile);
      } catch {
        if (!ignore) {
          setError("No se pudo cargar el perfil.");
        }
      } finally {
        if (!ignore) {
          setLoadingProfile(false);
        }
      }
    }

    loadProfile();

    return () => {
      ignore = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;

    let ignore = false;
    const currentUser = user;

    async function loadWeeklyAgenda() {
      try {
        setLoadingAgenda(true);
        const token = await currentUser.getIdToken();
        const response = await fetch("/api/agenda/week", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await response.json()) as WeeklyAgendaResponse;
        if (ignore) return;
        if (!response.ok || !Array.isArray(data.events)) {
          return;
        }

        const conflictIds = buildConflictIdSet(data.conflicts);
        const rows: AgendaRow[] = [...data.events]
          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
          .map((event) => ({
            ...event,
            hasConflict: conflictIds.has(event.id),
          }));

        setAgendaEvents(rows);
      } finally {
        if (!ignore) {
          setLoadingAgenda(false);
        }
      }
    }

    void loadWeeklyAgenda();

    return () => {
      ignore = true;
    };
  }, [user]);

  const agendaByDay = useMemo(() => {
    const groups = new Map<string, AgendaRow[]>();
    for (const event of agendaEvents) {
      const day = formatDayKey(event.date);
      if (!day) continue;
      const dayEvents = groups.get(day) ?? [];
      dayEvents.push(event);
      groups.set(day, dayEvents);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [agendaEvents]);

  const toggleStyle = async (style: string) => {
    if (!user || !profile) return;
    const currentUser = user;
    const current = new Set(profile.favoriteTechnoStyles ?? []);
    if (current.has(style)) {
      current.delete(style);
    } else {
      current.add(style);
    }
    const nextStyles = Array.from(current);
    setProfile({ ...profile, favoriteTechnoStyles: nextStyles });

    if (isProfileLocalOnly) {
      return;
    }

    try {
      setSavingStyles(true);
      const token = await currentUser.getIdToken();
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ favoriteTechnoStyles: nextStyles }),
      });
      if (!response.ok) {
        throw new Error("No se pudo guardar.");
      }
    } catch {
      setError("No se pudieron guardar los estilos favoritos.");
    } finally {
      setSavingStyles(false);
    }
  };

  if (!loading && !user) {
    return (
      <main className="relative min-h-screen">
        <div className="mx-auto flex w-full max-w-screen-xl flex-col px-4 py-12 sm:px-6 lg:px-8">
          <GlitchText as="h1" text="PERFIL" className="text-4xl font-black sm:text-5xl" />
          <div className="neon-panel mt-8 rounded-2xl p-6">
            <p className="font-mono text-sm uppercase tracking-[0.18em] text-[#00e5ff99]">
              Inicia sesion para ver tus datos.
            </p>
            <Link href="/login" className="cyber-btn mt-5 inline-flex">
              Ir a login
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen">
      <div className="mx-auto flex w-full max-w-screen-xl flex-col px-4 py-12 sm:px-6 lg:px-8">
        <GlitchText as="h1" text="PERFIL" className="text-4xl font-black sm:text-5xl" />

        <div className="neon-panel mt-8 rounded-2xl p-6">
          {loading || loadingProfile ? (
            <p className="font-mono text-sm uppercase tracking-[0.18em] text-[#00e5ff99]">
              Cargando perfil...
            </p>
          ) : null}

          {!loading && !loadingProfile && error ? (
            <p className="font-mono text-sm uppercase tracking-[0.18em] text-[#ff77cf]">{error}</p>
          ) : null}

          {!loading && !loadingProfile && !error && profile ? (
            <div className="grid gap-6 md:grid-cols-[180px_1fr]">
              <div className="flex flex-col items-center gap-4">
                {profile.photoURL ? (
                  <Image
                    src={profile.photoURL}
                    alt="Foto de perfil"
                    width={144}
                    height={144}
                    className="rounded-full border border-[#00e5ff66] object-cover"
                  />
                ) : (
                  <div
                    className="flex h-36 w-36 items-center justify-center rounded-full border border-[#00e5ff66] bg-[#00e5ff14] text-3xl font-black text-[#00e5ff]"
                    style={{ fontFamily: "var(--font-orbitron)" }}
                  >
                    {(profile.fullName || profile.username || "U").slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#00e5ff33] bg-[#00e5ff0d] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff99]">
                    Nombre de usuario
                  </p>
                  <p className="mt-1 text-base font-bold text-white">@{profile.username}</p>
                </div>

                <div className="rounded-xl border border-[#00e5ff33] bg-[#00e5ff0d] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff99]">
                    Nombre y apellidos
                  </p>
                  <p className="mt-1 text-base font-bold text-white">{profile.fullName || "-"}</p>
                </div>

                <div className="rounded-xl border border-[#00e5ff33] bg-[#00e5ff0d] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff99]">
                    Email
                  </p>
                  <p className="mt-1 text-base font-bold text-white">{profile.email || "-"}</p>
                </div>

                <div className="rounded-xl border border-[#00e5ff33] bg-[#00e5ff0d] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff99]">
                    Numero de amigos
                  </p>
                  <p className="mt-1 text-base font-bold text-white">{profile.friendsCount}</p>
                </div>

                <div className="rounded-xl border border-[#00e5ff33] bg-[#00e5ff0d] p-4 sm:col-span-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff99]">
                    Eventos guardados
                  </p>
                  <p className="mt-1 text-base font-bold text-white">
                    {profile.interestedEventsCount}
                  </p>
                </div>

                <div className="rounded-xl border border-[#00e5ff33] bg-[#00e5ff0d] p-4 sm:col-span-2">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff99]">
                    Estilos techno favoritos
                  </p>
                  <div className="mt-3">
                    <input
                      type="search"
                      value={styleSearch}
                      onChange={(event) => setStyleSearch(event.target.value)}
                      placeholder="Buscar estilo..."
                      className="w-full rounded-lg border border-[#00e5ff44] bg-[#05131c] px-3 py-2 font-mono text-xs text-white placeholder:text-[#00e5ff66] focus:border-[#00e5ff88] focus:outline-none"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {filteredStyleOptions.map((style) => {
                      const active = profile.favoriteTechnoStyles?.includes(style);
                      return (
                        <button
                          key={style}
                          type="button"
                          onClick={() => void toggleStyle(style)}
                          className={`rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                            active
                              ? "border border-[#ff00aa88] bg-[#ff00aa26] text-[#ffd7f3]"
                              : "border border-[#00e5ff44] bg-[#00e5ff12] text-[#99f0ff]"
                          }`}
                        >
                          {style}
                        </button>
                      );
                    })}
                  </div>
                  {filteredStyleOptions.length === 0 ? (
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.15em] text-[#00e5ff8a]">
                      No hay estilos que coincidan con la busqueda.
                    </p>
                  ) : null}
                  {savingStyles && (
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.15em] text-[#00e5ff8a]">
                      Guardando estilos...
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {!loading && !loadingProfile && !error && profile ? (
          <div className="neon-panel mt-6 rounded-2xl p-6">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00e5ff99]">
              Mi agenda de la semana
            </p>
            {loadingAgenda ? (
              <p className="mt-3 font-mono text-xs uppercase tracking-[0.16em] text-[#00e5ff88]">
                Cargando agenda...
              </p>
            ) : agendaByDay.length === 0 ? (
              <p className="mt-3 font-mono text-xs uppercase tracking-[0.16em] text-[#00e5ff88]">
                Sin eventos guardados en la semana actual (lun–dom).
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {agendaByDay.map(([day, events]) => {
                  const hasDayConflict = events.some((event) => event.hasConflict);
                  return (
                    <div key={day} className="rounded-xl border border-[#00e5ff33] bg-[#00e5ff0d] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#99f0ff]">{day}</p>
                        {hasDayConflict ? (
                          <span className="rounded-full border border-[#ff00aa88] bg-[#ff00aa22] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#ffd5f2]">
                            Conflicto horario
                          </span>
                        ) : null}
                      </div>
                      <ul className="mt-3 space-y-2">
                        {events.map((event) => (
                          <li
                            key={event.id}
                            className="rounded-lg border border-[#00e5ff2f] bg-[#031522] p-3 text-sm text-white"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold">{event.title}</span>
                              <span
                                className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] ${
                                  event.status === "going"
                                    ? "border border-[#00ffaa66] bg-[#00ffaa22] text-[#c8fff0]"
                                    : "border border-[#00e5ff66] bg-[#00e5ff22] text-[#c8f7ff]"
                                }`}
                              >
                                {event.status === "going" ? "Voy" : "Me interesa"}
                              </span>
                              {event.hasConflict ? (
                                <span className="rounded-full border border-[#ff00aa88] bg-[#ff00aa22] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#ffd5f2]">
                                  Solapa
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#9fdde8]">
                              {event.venue}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </main>
  );
}
