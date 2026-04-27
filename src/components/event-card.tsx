import Link from "next/link";

import type { EventItem } from "@/lib/types";
import { EventStyleBadge } from "@/components/event-style-badge";

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const eventDate = new Date(event.date);
  const formattedDate = Number.isNaN(eventDate.getTime())
    ? event.date
    : eventDate.toLocaleDateString("es-ES", {
        year: "numeric",
        month: "short",
        day: "2-digit",
      });

  return (
    <article className="neon-panel group rounded-[1.75rem] p-5 transition duration-300 hover:-translate-y-1 hover:border-cyan-300/45 hover:shadow-[0_0_45px_oklch(0.83_0.19_194_/_18%)]">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-black uppercase leading-tight tracking-[-0.04em] text-white">
            {event.title}
          </h2>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-cyan-100/80">
            {formattedDate} - {event.venue || "Venue TBA"}
          </p>
        </div>
        <EventStyleBadge style={event.aiTechnoStyle} />
      </div>

      <p className="mt-4 line-clamp-3 text-sm leading-6 text-muted-foreground">
        {event.description}
      </p>

      <p className="mt-4 w-fit rounded-full border border-fuchsia-300/25 bg-fuchsia-300/10 px-3 py-1 font-mono text-xs uppercase tracking-[0.18em] text-fuchsia-100">
        {event.interestedCount ?? 0} interesados
      </p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Link
          href={`/events/${event.id}`}
          className="rounded-full border border-cyan-300/40 bg-cyan-300/10 px-4 py-2 text-center text-xs font-bold uppercase tracking-[0.22em] text-cyan-100 transition hover:bg-cyan-300/20"
        >
          Ver detalle
        </Link>
        <a
          href={event.raLink}
          target="_blank"
          rel="noreferrer"
          className="rounded-full bg-primary px-4 py-2 text-center text-xs font-bold uppercase tracking-[0.22em] text-primary-foreground shadow-[0_0_22px_oklch(0.78_0.22_329_/_35%)] transition hover:scale-[1.02]"
        >
          Comprar Entradas
        </a>
      </div>
    </article>
  );
}
