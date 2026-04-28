"use client";

import { useMemo, useState } from "react";

import { GlitchText } from "@/components/glitch-text";
import { Calendar } from "@/components/ui/calendar";
import { mockInterestedEvents } from "@/lib/mocks/interested-events";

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
  const eventsByDay = useMemo(() => {
    const grouped = new Map<string, typeof mockInterestedEvents>();

    for (const event of mockInterestedEvents) {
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
  }, []);

  const interestedDays = useMemo(
    () => Array.from(eventsByDay.keys()).map((dayKey) => dateFromKey(dayKey)),
    [eventsByDay]
  );

  const [selectedDate, setSelectedDate] = useState<Date>(
    interestedDays[0] ?? new Date()
  );

  const selectedDateKey = toDateKey(selectedDate);
  const selectedEvents = eventsByDay.get(selectedDateKey) ?? [];

  return (
    <main className="relative min-h-screen">
      <div className="mx-auto flex w-full max-w-screen-xl flex-col px-4 py-12 sm:px-6 lg:px-8">
        <GlitchText as="h1" text="CALENDARIO" className="text-4xl font-black sm:text-5xl" />

        <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-[#00e5ff99]">
          Eventos interesados (mock para pruebas)
        </p>

        <div className="neon-panel mt-8 w-full max-w-md rounded-2xl p-4">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(date) => {
              if (date) setSelectedDate(date);
            }}
            modifiers={{ interested: interestedDays }}
            modifiersClassNames={{
              interested:
                "relative after:absolute after:bottom-1 after:left-1/2 after:h-1.5 after:w-1.5 after:-translate-x-1/2 after:rounded-full after:bg-[#ff00aa]",
            }}
            className="mx-auto"
            classNames={{
              caption_label: "text-[#00e5ff] uppercase tracking-[0.12em]",
              weekday: "text-[#00e5ff88]",
              day: "text-white",
            }}
          />
        </div>

        <section className="mt-8">
          <h2
            className="text-xl font-black uppercase tracking-[-0.02em] text-white"
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            {formatDayTitle(selectedDate)}
          </h2>

          {selectedEvents.length === 0 ? (
            <p className="neon-panel mt-4 rounded-xl p-4 font-mono text-sm text-[#00e5ff88]">
              No tienes eventos marcados como interesados para este dia.
            </p>
          ) : (
            <div className="mt-4 grid gap-4">
              {selectedEvents.map((event) => (
                <article
                  key={event.id}
                  className="neon-panel rounded-xl border border-[#00e5ff22] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3
                      className="text-lg font-black uppercase tracking-[-0.02em] text-white"
                      style={{ fontFamily: "var(--font-orbitron)" }}
                    >
                      {event.title}
                    </h3>
                    <span className="hud-badge hud-badge-magenta">
                      {formatEventTime(event.date)}h
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-xs uppercase tracking-[0.16em] text-[#00e5ff99]">
                    {event.venue}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-[#ffffffaa]">
                    {event.description}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
