"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";

import type { EventItem } from "@/lib/types";
import { EventStyleBadge } from "@/components/event-style-badge";
import { hoverLift, hoverReset } from "@/lib/animations";

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  const eventDate = new Date(event.date);
  const formattedDate = Number.isNaN(eventDate.getTime())
    ? event.date
    : eventDate.toLocaleDateString("es-ES", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        timeZone: "Europe/Prague",
      });

  const handleMouseEnter = () => {
    const el = cardRef.current;
    if (!el) return;
    hoverLift(el);
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    hoverReset(el);
  };

  return (
    <article
      ref={cardRef}
      className="neon-panel corner-accent card-glow-border group cursor-pointer rounded-[1.75rem] p-5"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="relative mb-4 h-44 overflow-hidden rounded-2xl border border-[#00e5ff15] bg-[#040416]">
        {!imgLoaded && <div className="skeleton absolute inset-0 bg-[#0d0d30]" />}
        {event.imageUrl ? (
          <Image
            src={event.imageUrl}
            alt={event.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
            className={`object-cover transition-all duration-500 group-hover:scale-[1.06] ${
              imgLoaded ? "opacity-100" : "opacity-0"
            }`}
            loading="lazy"
            onLoad={() => setImgLoaded(true)}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.2em] text-[#00e5ff66]">
            No image
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030314cc] via-transparent to-transparent" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,229,255,0.02) 3px, rgba(0,229,255,0.02) 4px)",
          }}
        />
        <div className="absolute left-3 top-3">
          <span className="hud-badge hud-badge-cyan">{formattedDate}</span>
        </div>
      </div>

      {/* Top row */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h2
            className="text-xl font-black uppercase leading-tight tracking-[-0.04em] text-white truncate"
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            {event.title}
          </h2>
          <p
            className="font-mono text-xs uppercase tracking-[0.18em]"
            style={{ color: "#00e5ff99" }}
          >
            {event.venue || "Venue TBA"}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(event.aiTechnoStyles ?? []).map((s) => (
            <EventStyleBadge key={s} style={s} />
          ))}
        </div>
      </div>

      {/* Description */}
      <p className="mt-4 line-clamp-3 text-sm leading-6 text-[#ffffff66]">
        {event.description}
      </p>

      {/* Interest count */}
      <div className="mt-4 flex items-center gap-2">
        <span className="hud-badge hud-badge-magenta">
          <span className="inline-block w-1 h-1 rounded-full bg-[#ff00aa] animate-pulse" />
          {event.interestedCount ?? 0} interesados
        </span>
      </div>

      {/* Actions */}
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <Link
          href={`/events/${event.id}`}
          className="cyber-btn flex-1 text-center"
          style={{ clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)" }}
        >
          Ver detalle
        </Link>
        <a
          href={event.raLink}
          target="_blank"
          rel="noreferrer"
          className="cyber-btn cyber-btn-primary flex-1 text-center"
          style={{ clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)" }}
        >
          Comprar entradas
        </a>
      </div>
    </article>
  );
}
