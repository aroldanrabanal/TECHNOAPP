import Link from "next/link";
import { connection } from "next/server";

import { EventCard } from "@/components/event-card";
import { getUpcomingEvents } from "@/lib/db/events";

export default async function EventsPage() {
  await connection();

  const events = await getUpcomingEvents(100);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-6 py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Prague Techno Events</h1>
        <Link href="/login" className="text-sm underline">
          Login
        </Link>
      </div>
      <p className="text-muted-foreground">
        Eventos en vivo desde Firestore, enriquecidos con estilo techno por IA.
      </p>

      {events.length === 0 ? (
        <p className="rounded-lg border p-4 text-sm text-muted-foreground">
          Aun no hay eventos. Ejecuta el cron en `/api/cron/scrape-events`.
        </p>
      ) : (
        <section className="grid gap-4">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </section>
      )}
    </main>
  );
}
