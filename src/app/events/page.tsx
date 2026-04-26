import Link from "next/link";
import { connection } from "next/server";

import { EventCard } from "@/components/event-card";
import { getUpcomingEvents } from "@/lib/db/events";

export default async function EventsPage() {
  await connection();

  const events = await getUpcomingEvents(100);

  return (
    <main className="techno-grid mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-5 py-8 sm:px-8 lg:px-12">
      <header className="neon-panel rounded-[2rem] p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <p className="w-fit rounded-full border border-fuchsia-300/40 bg-fuchsia-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.4em] text-fuchsia-100">
              Tonight signal
            </p>
            <h1 className="text-4xl font-black uppercase leading-none tracking-[-0.06em] sm:text-6xl">
              Prague Techno
              <span className="neon-text block">Events</span>
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
              Eventos en vivo desde Firestore, enriquecidos con estilo techno por IA
              y actividad social de la comunidad.
            </p>
          </div>
          <Link
            href="/login"
            className="rounded-full border border-cyan-300/40 bg-cyan-300/10 px-5 py-2.5 text-center text-xs font-bold uppercase tracking-[0.3em] text-cyan-100 transition hover:bg-cyan-300/20"
          >
            Login
          </Link>
        </div>
      </header>

      {events.length === 0 ? (
        <p className="neon-panel rounded-3xl p-5 text-sm text-muted-foreground">
          Aun no hay eventos. Ejecuta el cron en `/api/cron/scrape-events`.
        </p>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </section>
      )}
    </main>
  );
}
