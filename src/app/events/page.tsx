import Link from "next/link";
import { Suspense } from "react";

import { getAvailableStyles, getFilteredEvents } from "@/lib/db/events";
import { getActiveVenues } from "@/lib/db/venues";
import { GlitchText } from "@/components/glitch-text";
import { AnimatedSection } from "@/components/animated-section";
import { EventsGrid } from "@/components/events-grid";
import { EventsPagination } from "@/components/events-pagination";
import { FilterBar } from "@/components/filter-bar";
import { EventCardSkeleton } from "@/components/event-card-skeleton";
import { NeonDivider } from "@/components/neon-divider";

interface EventsPageProps {
  searchParams?: Record<string, string | string[] | undefined>;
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

function toDateOnly(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : undefined;
}

function toPageNumber(value: string | undefined): number {
  if (!value) {
    return 1;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export default async function EventsPage({ searchParams }: EventsPageProps) {
  const resolvedSearchParams = searchParams ?? {};
  const selectedVenues = allParams(resolvedSearchParams.venue);
  const selectedStyles = allParams(resolvedSearchParams.style);
  const selectedFrom =
    toDateOnly(firstParam(resolvedSearchParams.from)) ??
    toDateOnly(firstParam(resolvedSearchParams.date));
  const currentPage = toPageNumber(firstParam(resolvedSearchParams.page));
  const pageSize = 12;

  const [eventsResult, venuesResult, stylesResult] = await Promise.allSettled([
    getFilteredEvents(
      {
        venueSlugs: selectedVenues,
        styles: selectedStyles,
        from: selectedFrom,
      },
      currentPage * pageSize + 1
    ),
    getActiveVenues(),
    getAvailableStyles(),
  ]);

  if (eventsResult.status === "rejected" && !isQuotaExceededError(eventsResult.reason)) {
    throw eventsResult.reason;
  }
  if (venuesResult.status === "rejected" && !isQuotaExceededError(venuesResult.reason)) {
    throw venuesResult.reason;
  }
  if (stylesResult.status === "rejected" && !isQuotaExceededError(stylesResult.reason)) {
    throw stylesResult.reason;
  }

  const fetchedEvents = eventsResult.status === "fulfilled" ? eventsResult.value : [];
  const venues = venuesResult.status === "fulfilled" ? venuesResult.value : [];
  const styles = stylesResult.status === "fulfilled" ? stylesResult.value : [];
  const hasQuotaFallback =
    (eventsResult.status === "rejected" && isQuotaExceededError(eventsResult.reason)) ||
    (venuesResult.status === "rejected" && isQuotaExceededError(venuesResult.reason)) ||
    (stylesResult.status === "rejected" && isQuotaExceededError(stylesResult.reason));

  const startIndex = (currentPage - 1) * pageSize;
  const pagedEvents = fetchedEvents.slice(startIndex, startIndex + pageSize);
  const hasNextPage = fetchedEvents.length > startIndex + pageSize;

  const buildPageHref = (page: number): string => {
    const params = new URLSearchParams();

    for (const venue of selectedVenues) {
      params.append("venue", venue);
    }
    for (const style of selectedStyles) {
      params.append("style", style);
    }
    if (selectedFrom) params.set("from", selectedFrom);
    if (page > 1) params.set("page", String(page));

    const query = params.toString();
    return query ? `/events?${query}` : "/events";
  };

  return (
    <main className="relative min-h-screen">
      <div className="mx-auto max-w-screen-xl px-4 py-10 sm:px-6 lg:px-8">
        <AnimatedSection className="mb-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <GlitchText as="h1" text="EVENTOS" className="text-4xl font-black sm:text-5xl" />
              <NeonDivider className="mt-3" />
            </div>
            <div className="flex items-center gap-3">
              <span className="hud-badge hud-badge-cyan hidden sm:inline-flex">
                {fetchedEvents.length} eventos
              </span>
              <Link href="/login" className="cyber-btn hidden sm:inline-flex">
                Login
              </Link>
            </div>
          </div>
        </AnimatedSection>

        {hasQuotaFallback && (
          <div className="mb-6 rounded-xl border border-[#ff00aa55] bg-[#ff00aa1a] px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] text-[#ff77cf]">
            Modo degradado: cuota de Firestore excedida. Mostrando datos parciales.
          </div>
        )}

        <div className="lg:grid lg:grid-cols-[300px_1fr] lg:gap-8 xl:gap-10">
          <aside className="hidden lg:block">
            <div className="sticky top-6">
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
          </aside>

          <section className="min-w-0 space-y-6">
            <div className="lg:hidden">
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
                <p className="neon-panel rounded-3xl p-5 font-mono text-sm text-[#00e5ff66]">
                  <span className="text-[#00e5ff]">&gt;</span> No events found. Run the cron at{" "}
                  <code className="text-[#ff00aa]">/api/cron/scrape-events</code>
                </p>
              </AnimatedSection>
            ) : (
              <>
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
                <EventsPagination
                  currentPage={currentPage}
                  hasNextPage={hasNextPage}
                  buildPageHref={buildPageHref}
                />
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
