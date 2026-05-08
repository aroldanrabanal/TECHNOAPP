"use client";

import { useEffect, useRef } from "react";

import type { EventItem } from "@/lib/types";
import { EventCard } from "@/components/event-card";
import { staggerFadeUp } from "@/lib/animations";

interface EventsGridProps {
  events: EventItem[];
  useMockSource?: boolean;
}

export function EventsGrid({ events, useMockSource = false }: EventsGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;

    const cards = el.querySelectorAll("article");
    cards.forEach((card) => {
      (card as HTMLElement).style.opacity = "0";
    });

    const raf = requestAnimationFrame(() => {
      if (cards.length) {
        staggerFadeUp(cards, 80);
      }
    });

    return () => cancelAnimationFrame(raf);
  }, [events]);

  return (
    <div
      ref={gridRef}
      className="grid gap-4 sm:grid-cols-2"
    >
      {events.map((event) => (
        <EventCard key={event.id} event={event} useMockSource={useMockSource} />
      ))}
    </div>
  );
}
