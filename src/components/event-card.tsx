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
    <article className="rounded-xl border p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{event.title}</h2>
          <p className="text-sm text-muted-foreground">
            {formattedDate} - {event.venue || "Venue TBA"}
          </p>
        </div>
        <EventStyleBadge style={event.aiTechnoStyle} />
      </div>

      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
        {event.description}
      </p>

      <p className="mt-3 text-sm font-medium">
        {event.interestedCount ?? 0} interesados
      </p>

      <div className="mt-4 flex gap-3">
        <Link
          href={`/events/${event.id}`}
          className="rounded-md border px-3 py-1.5 text-sm"
        >
          Ver detalle
        </Link>
        <a
          href={event.raLink}
          target="_blank"
          rel="noreferrer"
          className="rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground"
        >
          Comprar Entradas
        </a>
      </div>
    </article>
  );
}
