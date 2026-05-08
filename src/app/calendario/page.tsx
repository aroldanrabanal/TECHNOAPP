"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { es } from "date-fns/locale";
import Link from "next/link";

import { GlitchText } from "@/components/glitch-text";
import { Calendar } from "@/components/ui/calendar";
import { mockInterestedEvents } from "@/lib/mocks/interested-events";
import type { EventItem } from "@/lib/types";
import { useAuth } from "@/hooks/use-auth";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

function toDateKey(dateLike: string | Date): string {
  const date = dateLike instanceof Date ? dateLike : new Date(dateLike);

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function dateFromKey(dateKey: string): Date {
  return new Date(`${dateKey}T12:00:00`);
}

function getTodayInPrague(): Date {
  return dateFromKey(toDateKey(new Date()));
}

function formatDayTitle(date: Date): string {
  return date.toLocaleDateString("es-ES", {
    timeZone: "Europe/Prague",
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatEventTime(dateValue: string): string {
  const date = new Date(dateValue);
  return date.toLocaleTimeString("es-ES", {
    timeZone: "Europe/Prague",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CalendarioPage() {
  const { user, loading } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) {
      return;
    }
    if (!user || isDemoMocksEnabled) {
      return;
    }

    let ignore = false;
    const currentUser = user;

    async function loadInterestedEvents() {
      try {
        setLoadingEvents(true);
        setEventsError(null);
        const token = await currentUser.getIdToken();
        const response = await fetch("/api/interested-events", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const payload = (await response.json()) as {
          ok: boolean;
          message?: string;
          events?: EventItem[];
        };

        if (ignore) return;

        if (!response.ok || !payload.ok || !Array.isArray(payload.events)) {
          throw new Error(payload.message ?? "No se pudo cargar el calendario.");
        }

        setEvents(payload.events);
      } catch {
        if (!ignore) {
          setEventsError("No se pudo cargar tu calendario personal.");
        }
      } finally {
        if (!ignore) {
          setLoadingEvents(false);
        }
      }
    }

    loadInterestedEvents();

    return () => {
      ignore = true;
    };
  }, [loading, user]);

  const sourceEvents = isDemoMocksEnabled ? mockInterestedEvents : events;

  const eventsByDay = useMemo(() => {
    const grouped = new Map<string, EventItem[]>();

    for (const event of sourceEvents) {
      const key = toDateKey(event.date);
      const list = grouped.get(key) ?? [];
      list.push(event);
      grouped.set(key, list);
    }

    for (const [key, list] of grouped.entries()) {
      grouped.set(
        key,
        [...list].sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
        )
      );
    }

    return grouped;
  }, [sourceEvents]);

  const interestedDays = useMemo(
    () => Array.from(eventsByDay.keys()).map((dayKey) => dateFromKey(dayKey)),
    [eventsByDay]
  );

  const today = useMemo(() => getTodayInPrague(), []);
  const todayKey = toDateKey(today);

  const [displayedMonth, setDisplayedMonth] = useState<Date>(today);
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const didAutoSelectRef = useRef(false);

  useEffect(() => {
    if (didAutoSelectRef.current) {
      return;
    }
    if (eventsByDay.size === 0) {
      return;
    }

    didAutoSelectRef.current = true;

    if (eventsByDay.has(todayKey)) {
      return;
    }

    const nextKey = Array.from(eventsByDay.keys())
      .filter((key) => key >= todayKey)
      .sort()[0];

    if (nextKey) {
      setSelectedDate(dateFromKey(nextKey));
    }
  }, [eventsByDay, todayKey]);

  const daysInDisplayedMonth = useMemo(() => {
    const year = displayedMonth.getFullYear();
    const month = displayedMonth.getMonth();
    return interestedDays.filter(
      (day) => day.getFullYear() === year && day.getMonth() === month
    );
  }, [interestedDays, displayedMonth]);

  const selectedDateKey = toDateKey(selectedDate);
  const selectedEvents = eventsByDay.get(selectedDateKey) ?? [];

  return (
    <main className="relative min-h-screen">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-28 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(0,229,255,0.18) 0%, transparent 70%)" }}
        />
        <div
          className="absolute right-0 bottom-0 h-[26rem] w-[26rem] rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(255,0,170,0.14) 0%, transparent 72%)" }}
        />
      </div>

      <div className="mx-auto flex w-full max-w-screen-xl flex-col px-4 py-10 sm:px-6 lg:px-8">
        <section className="relative overflow-hidden rounded-[2rem] border border-[#00e5ff26] px-6 py-8 sm:px-8">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(0,229,255,0.08),transparent_45%,rgba(255,0,170,0.08))]" />
          <div className="relative grid gap-5 lg:grid-cols-[1.2fr_auto] lg:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#00e5ff8c]">
                Event planner
              </p>
              <GlitchText as="h1" text="CALENDARIO" className="mt-2 text-4xl font-black sm:text-6xl" />
              <p className="mt-4 max-w-2xl font-mono text-xs uppercase tracking-[0.17em] text-[#dbf7ffbb] sm:text-sm">
                Diseñado para planificar tu semana rave: selecciona un día y revisa horarios,
                venues y lineup de un vistazo.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#00e5ff22] bg-[#05051bbd] p-3 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff88]">Dias activos</p>
                <p className="mt-1 text-2xl font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                  {daysInDisplayedMonth.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#00e5ff22] bg-[#05051bbd] p-3 text-center">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff88]">Hoy</p>
                <p className="mt-1 text-lg font-black uppercase text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                  {selectedEvents.length} eventos
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[420px_1fr]">
          <div className="neon-panel rounded-[1.75rem] p-4 sm:p-5">
            <Calendar
              mode="single"
              locale={es}
              weekStartsOn={1}
              captionLayout="dropdown"
              startMonth={new Date(new Date().getFullYear() - 1, 0)}
              endMonth={new Date(new Date().getFullYear() + 1, 11)}
              month={displayedMonth}
              onMonthChange={setDisplayedMonth}
              selected={selectedDate}
              onSelect={(date) => {
                if (date) setSelectedDate(date);
              }}
              modifiers={{ interested: interestedDays }}
              modifiersClassNames={{
                interested:
                  "relative font-black text-[#ffe8fb] bg-[#ff00aa2e] border border-[#ff00aa70] shadow-[0_0_0_1px_rgba(255,0,170,0.34),0_0_24px_rgba(255,0,170,0.22)] after:absolute after:bottom-1.5 after:left-1/2 after:h-1.5 after:w-1.5 after:-translate-x-1/2 after:rounded-full after:bg-[#ff00aa]",
                today:
                  "relative font-black text-[#d9f8ff] ring-2 ring-[#00e5ff] ring-offset-2 ring-offset-[#040419] rounded-(--cell-radius)",
              }}
              className="mx-auto"
            />
          </div>

          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2
                className="text-xl font-black uppercase tracking-[-0.02em] text-white sm:text-2xl"
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                {formatDayTitle(selectedDate)}
              </h2>
              <span className="hud-badge hud-badge-cyan">
                {selectedEvents.length} en agenda
              </span>
            </div>

            {!loading && user && !loadingEvents && !eventsError && daysInDisplayedMonth.length === 0 ? (
              <div className="neon-panel mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
                <p className="font-mono text-sm text-[#00e5ff88]">
                  No hay eventos este mes — mira el siguiente
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setDisplayedMonth(
                      new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 1)
                    )
                  }
                  className="cyber-btn text-[10px]"
                >
                  Ir al siguiente mes
                </button>
              </div>
            ) : null}

            {!loading && !user ? (
              <p className="neon-panel rounded-xl p-4 font-mono text-sm text-[#00e5ff88]">
                Inicia sesion para ver tu calendario personalizado con eventos interesados.
              </p>
            ) : null}
            {loadingEvents ? (
              <p className="neon-panel rounded-xl p-4 font-mono text-sm text-[#00e5ff88]">
                Cargando eventos interesados...
              </p>
            ) : null}
            {eventsError ? (
              <p className="neon-panel rounded-xl p-4 font-mono text-sm text-[#ff77cf]">
                {eventsError}
              </p>
            ) : null}

            {!loading && user && !loadingEvents && !eventsError && selectedEvents.length === 0 ? (
              <p className="neon-panel rounded-xl p-4 font-mono text-sm text-[#00e5ff88]">
                No tienes eventos marcados como interesados para este dia.
              </p>
            ) : !loadingEvents && !eventsError ? (
              <div className="grid gap-4">
                {selectedEvents.map((event, index) => (
                  <article
                    key={event.id}
                    className="neon-panel rounded-2xl border border-[#00e5ff22] p-5"
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#00e5ff7f]">
                        slot {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="hud-badge hud-badge-magenta">
                        {formatEventTime(event.date)}h
                      </span>
                    </div>
                    <h3
                      className="text-lg font-black uppercase tracking-[-0.02em] text-white"
                      style={{ fontFamily: "var(--font-orbitron)" }}
                    >
                      {event.title}
                    </h3>
                    <p className="mt-2 font-mono text-xs uppercase tracking-[0.16em] text-[#00e5ff99]">
                      {event.venue}
                    </p>
                    <p className="mt-3 text-sm leading-6 text-[#ffffffaa]">
                      {event.description}
                    </p>
                    <div className="mt-4 flex justify-end">
                      <Link href={`/events/${event.id}`} className="cyber-btn text-[10px]">
                        Ver detalles del evento
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
