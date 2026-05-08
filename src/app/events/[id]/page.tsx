import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";

import { AnimatedSection } from "@/components/animated-section";
import { EventStyleBadge } from "@/components/event-style-badge";
import { GlitchText } from "@/components/glitch-text";
import { InterestButton } from "@/components/interest-button";
import { NeonDivider } from "@/components/neon-divider";
import { getEventById } from "@/lib/db/events";
import { getDataSourceModeFromCookies, isMockDataSource } from "@/lib/data-source-mode";
import { mockEvents } from "@/lib/mocks/events";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

interface EventDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const dataSourceMode = await getDataSourceModeFromCookies();
  const useMocks = isMockDataSource(dataSourceMode, isDemoMocksEnabled);
  const { id } = await params;
  const event = await getEventById(id, useMocks);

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
        timeZone: "Europe/Prague",
      });

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <Link href="/events" className="cyber-btn inline-flex text-xs">
        ← Volver
      </Link>

      <div className="relative h-64 overflow-hidden rounded-2xl border border-[#00e5ff15] sm:h-80">
        {event.imageUrl ? (
          <Image src={event.imageUrl} alt={event.title} fill className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center bg-[#040416] text-xs uppercase tracking-[0.2em] text-[#00e5ff66]">
            No image
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#030314] via-[#030314aa] to-transparent" />
        <div className="absolute bottom-6 left-6 right-6">
          <div className="mb-3 flex flex-wrap gap-2">
            {(event.aiTechnoStyles ?? []).map((s) => (
              <EventStyleBadge key={s} style={s} />
            ))}
          </div>
          <GlitchText as="h1" text={event.title} className="text-3xl font-black sm:text-5xl" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="neon-panel corner-accent space-y-3 rounded-2xl p-5">
          <p className="hud-badge hud-badge-cyan">Fecha</p>
          <p className="font-mono text-lg text-white">{formattedDate}</p>
        </div>
        <div className="neon-panel corner-accent space-y-3 rounded-2xl p-5">
          <p className="hud-badge hud-badge-cyan">Sala</p>
          <p className="font-mono text-lg text-white">{event.venue || "Venue TBA"}</p>
        </div>
      </div>

      <AnimatedSection>
        <div className="neon-panel rounded-2xl p-6">
          <NeonDivider className="mb-6" />
          <p className="text-sm leading-7 text-[#ffffff88]">{event.description}</p>
        </div>
      </AnimatedSection>

      <InterestButton
        eventId={event.id}
        initialInterestedCount={event.interestedCount ?? 0}
        initialRaInterestedCount={event.raInterestedCount ?? 0}
        initialGoingCount={event.goingCount ?? 0}
        useMockSource={useMocks}
      />

      <section className="neon-panel rounded-2xl p-6">
        <h2 className="mb-3 font-mono text-xs uppercase tracking-[0.3em] text-[#00e5ff88]">DJs</h2>
        {event.djs.length === 0 ? (
          <p className="text-sm text-[#ffffff88]">No hay DJs listados.</p>
        ) : (
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {event.djs.map((dj) => (
              <li
                key={dj}
                className="rounded-2xl border border-[#00e5ff22] bg-[#08081f] px-4 py-3 font-semibold"
              >
                {dj}
              </li>
            ))}
          </ul>
        )}
      </section>

      <a
        href={event.raLink}
        target="_blank"
        rel="noreferrer"
        className="cyber-btn cyber-btn-primary w-full justify-center py-4 text-sm"
      >
        Comprar entradas en Resident Advisor
      </a>
    </main>
  );
}

export async function generateStaticParams() {
  if (!isDemoMocksEnabled) {
    return [];
  }

  return mockEvents.map((event) => ({ id: event.id }));
}
