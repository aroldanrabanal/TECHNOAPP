import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { EventStyleBadge } from "@/components/event-style-badge";
import { InterestButton } from "@/components/interest-button";
import { getEventById } from "@/lib/db/events";

interface EventDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  await connection();

  const { id } = await params;
  const event = await getEventById(id);

  if (!event) {
    notFound();
  }

  const eventDate = new Date(event.date);
  const formattedDate = Number.isNaN(eventDate.getTime())
    ? event.date
    : eventDate.toLocaleString("es-ES", {
        year: "numeric",
        month: "long",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });

  return (
    <main className="techno-grid mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-5 px-5 py-8 sm:px-8 lg:px-12">
      <Link
        href="/events"
        className="w-fit rounded-full border border-cyan-300/35 bg-cyan-300/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.25em] text-cyan-100 transition hover:bg-cyan-300/20"
      >
        Volver al feed
      </Link>

      <header className="neon-panel rounded-[2rem] p-6 sm:p-8">
        <div className="space-y-4">
          <EventStyleBadge style={event.aiTechnoStyle} />
          <h1 className="text-4xl font-black uppercase leading-none tracking-[-0.06em] sm:text-6xl">
            {event.title}
          </h1>
        </div>
        <p className="mt-4 font-mono text-xs uppercase tracking-[0.18em] text-cyan-100/80 sm:text-sm">
          {formattedDate} - {event.venue || "Venue TBA"}
        </p>
      </header>

      <InterestButton
        eventId={event.id}
        initialInterestedCount={event.interestedCount ?? 0}
      />

      <section className="neon-panel rounded-[1.75rem] p-5 sm:p-6">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-fuchsia-100">
          Descripcion
        </h2>
        <p className="text-sm leading-7 text-muted-foreground sm:text-base">
          {event.description}
        </p>
      </section>

      <section className="neon-panel rounded-[1.75rem] p-5 sm:p-6">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-fuchsia-100">
          DJs
        </h2>
        {event.djs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay DJs listados.</p>
        ) : (
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {event.djs.map((dj) => (
              <li
                key={dj}
                className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 font-semibold"
              >
                {dj}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div>
        <a
          href={event.raLink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-full justify-center rounded-full bg-primary px-6 py-3 text-sm font-bold uppercase tracking-[0.25em] text-primary-foreground shadow-[0_0_28px_oklch(0.78_0.22_329_/_45%)] transition hover:scale-[1.01] sm:w-auto"
        >
          Comprar Entradas en RA
        </a>
      </div>
    </main>
  );
}
