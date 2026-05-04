import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";

import { getAvailableStyles, getFilteredEvents, getUpcomingEvents } from "@/lib/db/events";
import { getActiveVenues } from "@/lib/db/venues";
import { GlitchText } from "@/components/glitch-text";
import { AnimatedSection } from "@/components/animated-section";
import { EventsGrid } from "@/components/events-grid";
import { EventsPagination } from "@/components/events-pagination";
import { FilterBar } from "@/components/filter-bar";
import { EventCardSkeleton } from "@/components/event-card-skeleton";
import { NeonDivider } from "@/components/neon-divider";
import { EventHighlightStat } from "@/components/event-highlight-stat";
import { EntryIntro } from "@/components/entry-intro";
import { getDataSourceModeFromCookies, isMockDataSource } from "@/lib/data-source-mode";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

interface EventsPageProps {
  searchParams?:
    | Record<string, string | string[] | undefined>
    | Promise<Record<string, string | string[] | undefined>>;
}

function isQuotaExceededError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");

  if (
    message.includes("RESOURCE_EXHAUSTED") ||
    message.toLowerCase().includes("quota exceeded")
  ) {
    return true;
  }

  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return code === 8 || code === "8" || code === "resource-exhausted";
  }

  return false;
}

function isFirebaseAdminConfigError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const normalized = message.toLowerCase();

  return (
    normalized.includes("missing firebase admin env vars") ||
    normalized.includes("firestore has already been initialized") ||
    normalized.includes("invalid credential") ||
    normalized.includes("could not load the default credentials")
  );
}

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function allParams(value: string | string[] | undefined): string[] {
  if (!value) {
    return [];
  }

  const values = Array.isArray(value) ? value : [value];
  return Array.from(
    new Set(values.map((item) => item.trim()).filter((item) => item.length > 0))
  );
}

function parseCursorTrail(value: string | undefined): string[] {
  if (!value) {
    return [];
  }

  return value
    .split("~")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function toDateOnly(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : undefined;
}

function getPragueTodayDateKey(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    return "";
  }

  return `${year}-${month}-${day}`;
}

function toEventDateKey(value: string): string {
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match?.[1] ?? "";
}

function interestedCount(event: {
  totalInterestedCount?: number;
  interestedCount?: number;
  raInterestedCount?: number;
}): number {
  return event.totalInterestedCount ?? (event.interestedCount ?? 0) + (event.raInterestedCount ?? 0);
}

export default async function EventsPage({ searchParams }: EventsPageProps) {
  const dataSourceMode = await getDataSourceModeFromCookies();
  const useMocks = isMockDataSource(dataSourceMode, isDemoMocksEnabled);
  const resolvedSearchParams = ((await searchParams) ?? {}) as Record<
    string,
    string | string[] | undefined
  >;
  const selectedVenues = allParams(resolvedSearchParams.venue);
  const selectedStyles = allParams(resolvedSearchParams.style);
  const selectedFrom =
    toDateOnly(firstParam(resolvedSearchParams.from)) ??
    toDateOnly(firstParam(resolvedSearchParams.date));
  const cursorTrail = parseCursorTrail(firstParam(resolvedSearchParams.cursors));
  const cursor = cursorTrail.at(-1);
  const currentPage = cursorTrail.length + 1;
  const pageSize = 12;

  const runQueries = (forceMocks: boolean) =>
    Promise.allSettled([
      getFilteredEvents(
        {
          venueSlugs: selectedVenues,
          styles: selectedStyles,
          from: selectedFrom,
        },
        pageSize,
        cursor,
        forceMocks
      ),
      getActiveVenues(forceMocks),
      getAvailableStyles(400, forceMocks),
      getUpcomingEvents(400, forceMocks),
    ]);

  let [eventsResult, venuesResult, stylesResult, upcomingResult] = await runQueries(useMocks);
  const hasAdminConfigFailure = [eventsResult, venuesResult, stylesResult, upcomingResult].some(
    (result) => result.status === "rejected" && isFirebaseAdminConfigError(result.reason)
  );

  if (hasAdminConfigFailure && !useMocks) {
    [eventsResult, venuesResult, stylesResult, upcomingResult] = await runQueries(true);
  }

  if (eventsResult.status === "rejected" && !isQuotaExceededError(eventsResult.reason)) {
    throw eventsResult.reason;
  }
  if (venuesResult.status === "rejected" && !isQuotaExceededError(venuesResult.reason)) {
    throw venuesResult.reason;
  }
  if (stylesResult.status === "rejected" && !isQuotaExceededError(stylesResult.reason)) {
    throw stylesResult.reason;
  }
  if (upcomingResult.status === "rejected" && !isQuotaExceededError(upcomingResult.reason)) {
    throw upcomingResult.reason;
  }

  const eventsPage =
    eventsResult.status === "fulfilled"
      ? eventsResult.value
      : { events: [], nextCursor: null };
  const venues = venuesResult.status === "fulfilled" ? venuesResult.value : [];
  const styles = stylesResult.status === "fulfilled" ? stylesResult.value : [];
  const upcomingEvents = upcomingResult.status === "fulfilled" ? upcomingResult.value : [];
  const hasQuotaFallback =
    (eventsResult.status === "rejected" && isQuotaExceededError(eventsResult.reason)) ||
    (venuesResult.status === "rejected" && isQuotaExceededError(venuesResult.reason)) ||
    (stylesResult.status === "rejected" && isQuotaExceededError(stylesResult.reason)) ||
    (upcomingResult.status === "rejected" && isQuotaExceededError(upcomingResult.reason));
  const hasMockFallback = hasAdminConfigFailure && !useMocks;

  const pagedEvents = eventsPage.events;
  const hasNextPage = Boolean(eventsPage.nextCursor);
  const pragueToday = getPragueTodayDateKey();
  const todaysCandidates = upcomingEvents.filter((event) => toEventDateKey(event.date) === pragueToday);
  const nearestFutureDateKey =
    todaysCandidates.length > 0
      ? pragueToday
      : upcomingEvents
          .map((event) => toEventDateKey(event.date))
          .find((dateKey) => dateKey.length > 0) ?? "";
  const featuredPool =
    todaysCandidates.length > 0
      ? todaysCandidates
      : upcomingEvents.filter((event) => toEventDateKey(event.date) === nearestFutureDateKey);
  const featuredEvents = [...featuredPool]
    .sort((a, b) => {
      const byInterested = interestedCount(b) - interestedCount(a);
      if (byInterested !== 0) return byInterested;
      return a.date.localeCompare(b.date);
    })
    .slice(0, 2);

  const buildPageHref = (page: number, nextPageCursor?: string | null): string => {
    const params = new URLSearchParams();

    for (const venue of selectedVenues) {
      params.append("venue", venue);
    }
    for (const style of selectedStyles) {
      params.append("style", style);
    }
    if (selectedFrom) params.set("from", selectedFrom);
    const nextTrail =
      page > currentPage
        ? [...cursorTrail, nextPageCursor].filter((value): value is string => Boolean(value))
        : cursorTrail.slice(0, -1);

    if (nextTrail.length > 0) {
      params.set("cursors", nextTrail.join("~"));
    }

    const query = params.toString();
    return query ? `/events?${query}` : "/events";
  };

  return (
    <main className="relative min-h-screen">
      <EntryIntro />
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-32 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(0,229,255,0.18) 0%, transparent 68%)" }}
        />
        <div
          className="absolute top-1/3 -left-20 h-80 w-80 rounded-full blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(255,0,170,0.14) 0%, transparent 70%)" }}
        />
      </div>

      <div className="mx-auto max-w-screen-xl px-4 py-8 sm:px-6 lg:px-8">
        <AnimatedSection className="events-hero-shell relative overflow-hidden rounded-[2rem] border border-[#00e5ff1f] px-6 py-8 sm:px-8 sm:py-10">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(0,229,255,0.08),transparent_45%,rgba(255,0,170,0.08))]" />
          <div className="relative grid gap-8 lg:grid-cols-[1.2fr_auto] lg:items-end">
            <div>
              <p className="events-hero-kicker font-mono text-[11px] uppercase tracking-[0.28em] text-[#00e5ff8c]">
                Prague underground selection
              </p>
              <GlitchText as="h1" text="EVENTOS" className="mt-2 text-5xl font-black sm:text-7xl" />
              <NeonDivider className="mt-4 max-w-md" />
              <p className="events-hero-copy mt-5 max-w-2xl font-mono text-xs uppercase tracking-[0.17em] text-[#d7fbffba] sm:text-sm">
                Curacion rave en tiempo real: abre una noche, filtra por sala o estilo y entra
                directo al lineup que vale la pena.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <span className="hud-badge hud-badge-cyan">{pagedEvents.length} resultados</span>
              <span className="hud-badge hud-badge-magenta">
                pagina {currentPage}
              </span>
              {/*
              <Link href="/login" className="cyber-btn">
                Acceso miembro
              </Link>
              */}
            </div>
          </div>
        </AnimatedSection>

        {(hasQuotaFallback || hasMockFallback) && (
          <div className="mt-6 rounded-xl border border-[#ff00aa55] bg-[#ff00aa1a] px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] text-[#ff77cf]">
            {hasMockFallback
              ? "Modo degradado: Firebase no esta configurado en el servidor. Mostrando datos de demostracion."
              : "Modo degradado: cuota de Firestore excedida. Mostrando datos parciales."}
          </div>
        )}

        <AnimatedSection delay={120} className="mt-6">
          <section className="relative overflow-hidden rounded-[1.6rem] border border-[#ff00aa29] px-5 py-5 sm:px-6">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(105deg, rgba(255,0,170,0.08), transparent 40%, rgba(0,229,255,0.08))",
              }}
            />
            <div className="relative grid gap-4 md:grid-cols-[auto_1fr_auto] md:items-center">
              <span className="hud-badge hud-badge-magenta w-fit">live radar</span>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#e9f8ffbe]">
                {pagedEvents.length > 0
                  ? `On fire ahora: ${pagedEvents
                      .slice(0, 3)
                      .map((event) => event.title)
                      .join(" • ")}`
                  : "Actualiza el radar para descubrir nuevos eventos"}
              </p>
              <Link href="/events" className="cyber-btn w-fit">
                Explorar todo
              </Link>
            </div>
          </section>
        </AnimatedSection>

        <div className="mt-8 grid gap-7 lg:grid-cols-[320px_1fr] xl:gap-10">
          <aside className="space-y-4">
            <div className="hidden lg:block">
              <Suspense fallback={null}>
                <FilterBar
                  venues={venues.map((venue) => ({ slug: venue.slug, name: venue.name }))}
                  styles={styles}
                  selectedVenues={selectedVenues}
                  selectedStyles={selectedStyles}
                  selectedFrom={selectedFrom}
                />
              </Suspense>
            </div>

            <div className="neon-panel hidden rounded-3xl p-5 lg:block">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff80]">
                Radar operativo
              </p>
              <p className="mt-3 text-2xl font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                {venues.length}
              </p>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#ffffff73]">
                salas activas
              </p>
              <div className="my-4 h-px bg-gradient-to-r from-transparent via-[#00e5ff52] to-transparent" />
              <p className="text-xl font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                {styles.length}
              </p>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#ffffff73]">
                estilos detectados
              </p>
            </div>

            <div className="hidden rounded-3xl border border-[#00e5ff26] bg-[#040419c2] p-5 lg:block">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ff00aa9e]">
                Energy meter
              </p>
              <h3
                className="mt-2 text-2xl font-black uppercase text-white"
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                Tonight is
                <br />
                <span className="text-[#00e5ff]">Stacked</span>
              </h3>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#101038]">
                <div
                  className="h-full w-[82%] rounded-full"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(255,0,170,0.8), rgba(0,229,255,0.95))",
                    boxShadow: "0 0 18px rgba(0,229,255,0.45)",
                  }}
                />
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9fdde8bb]">
                Intensidad estimada: alta
              </p>
            </div>
          </aside>

          <section className="min-w-0">
            <div className="mb-5 lg:hidden">
              <Suspense fallback={null}>
                <FilterBar
                  venues={venues.map((venue) => ({ slug: venue.slug, name: venue.name }))}
                  styles={styles}
                  selectedVenues={selectedVenues}
                  selectedStyles={selectedStyles}
                  selectedFrom={selectedFrom}
                />
              </Suspense>
            </div>

            {pagedEvents.length === 0 ? (
              <AnimatedSection delay={200}>
                <div className="neon-panel rounded-3xl p-7">
                  <p className="font-mono text-sm uppercase tracking-[0.14em] text-[#00e5ff87]">
                    Sin coincidencias. Ajusta filtros o actualiza datos desde{" "}
                    <code className="text-[#ff00aa]">/api/cron/scrape-events</code>.
                  </p>
                </div>
              </AnimatedSection>
            ) : (
              <div className="space-y-6">
                {featuredEvents.length > 0 && (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {featuredEvents.map((event, index) => (
                      <Link
                        key={`featured-${event.id}`}
                        href={`/events/${event.id}`}
                        className="group relative block h-72 overflow-hidden rounded-3xl border border-[#00e5ff26]"
                      >
                        {event.imageUrl ? (
                          <Image
                            src={event.imageUrl}
                            alt={event.title}
                            fill
                            className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                          />
                        ) : (
                          <div
                            className="absolute inset-0"
                            style={{
                              background:
                                index % 2 === 0
                                  ? "radial-gradient(ellipse at 20% 35%, rgba(255,0,170,0.45), rgba(123,0,255,0.58), #030314)"
                                  : "radial-gradient(ellipse at 80% 35%, rgba(0,229,255,0.4), rgba(123,0,255,0.55), #030314)",
                            }}
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#030314f2] via-[#03031488] to-transparent" />
                        <div className="absolute left-5 top-5">
                          <span className="hud-badge hud-badge-magenta">Tonight&apos;s Pick</span>
                        </div>
                        <div className="absolute right-5 bottom-5 left-5">
                          <h3
                            className="text-2xl font-black leading-tight text-white uppercase"
                            style={{ fontFamily: "var(--font-orbitron)" }}
                          >
                            {event.title}
                          </h3>
                          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#00e5ffb7]">
                            {event.venue}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#00e5ff20] bg-[#05051ab8] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff88]">
                      Evento destacado
                    </p>
                    <EventHighlightStat
                      fallbackTitle={pagedEvents[0]?.title ?? "TBA"}
                      candidates={featuredPool}
                    />
                  </div>
                  <div className="rounded-2xl border border-[#00e5ff20] bg-[#05051ab8] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff88]">
                      Total filtrados
                    </p>
                    <p
                      className="mt-2 text-2xl font-black text-white"
                      style={{ fontFamily: "var(--font-orbitron)" }}
                    >
                      {pagedEvents.length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#00e5ff20] bg-[#05051ab8] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff88]">
                      Hook
                    </p>
                    <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#e4f7ffb9]">
                      Haz flip en cada card para descubrir lineup y lore.
                    </p>
                  </div>
                </div>

                <Suspense
                  fallback={
                    <div className="grid gap-4 sm:grid-cols-2">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <EventCardSkeleton key={i} />
                      ))}
                    </div>
                  }
                >
                  <EventsGrid events={pagedEvents} />
                </Suspense>

                <div className="neon-panel rounded-2xl p-4">
                  <EventsPagination
                    currentPage={currentPage}
                    hasNextPage={hasNextPage}
                    buildPageHref={buildPageHref}
                    nextCursor={eventsPage.nextCursor}
                  />
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
