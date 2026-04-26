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
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-10">
      <Link href="/events" className="text-sm underline">
        Volver al feed
      </Link>

      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{event.title}</h1>
        <p className="text-muted-foreground">
          {formattedDate} - {event.venue || "Venue TBA"}
        </p>
        <EventStyleBadge style={event.aiTechnoStyle} />
      </header>

      <InterestButton
        eventId={event.id}
        initialInterestedCount={event.interestedCount ?? 0}
      />

      <section className="rounded-xl border p-4">
        <h2 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">
          Descripcion
        </h2>
        <p className="text-sm leading-6">{event.description}</p>
      </section>

      <section className="rounded-xl border p-4">
        <h2 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">
          DJs
        </h2>
        {event.djs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay DJs listados.</p>
        ) : (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {event.djs.map((dj) => (
              <li key={dj}>{dj}</li>
            ))}
          </ul>
        )}
      </section>

      <div>
        <a
          href={event.raLink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex rounded-md bg-primary px-4 py-2 text-primary-foreground"
        >
          Comprar Entradas en RA
        </a>
      </div>
    </main>
  );
}
