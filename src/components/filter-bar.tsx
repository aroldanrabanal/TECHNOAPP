"use client";

import { format, startOfMonth, startOfWeek } from "date-fns";
import { X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import type { VenueItem } from "@/lib/types";

interface FilterBarProps {
  venues: Array<Pick<VenueItem, "slug" | "name">>;
  styles: string[];
  selectedVenues: string[];
  selectedStyles: string[];
  selectedFrom?: string;
}

interface DatePreset {
  key: "today" | "week" | "month";
  label: string;
  value: string;
}

interface ChipProps {
  label: string;
  active: boolean;
  onClick: () => void;
  onRemove?: () => void;
}

function getPragueDateFromParts(parts: {
  year: string;
  month: string;
  day: string;
}): Date {
  return new Date(`${parts.year}-${parts.month}-${parts.day}T00:00:00`);
}

function getPragueToday(): Date {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";

  return getPragueDateFromParts({ year, month, day });
}

function toDateOnly(value: Date): string {
  return format(value, "yyyy-MM-dd");
}

function FilterChip({ label, active, onClick, onRemove }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs uppercase tracking-[0.14em] transition ${
        active
          ? "border-[#00e5ff] bg-[#00e5ff2a] text-[#d8fbff]"
          : "border-[#00e5ff44] bg-[#030314d1] text-[#88e8f2] hover:border-[#00e5ff88] hover:text-[#d8fbff]"
      }`}
    >
      <span>{label}</span>
      {active && onRemove ? (
        <span
          role="button"
          aria-label={`Quitar filtro ${label}`}
          className="inline-flex items-center"
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
        >
          <X className="size-3.5" />
        </span>
      ) : null}
    </button>
  );
}

export function FilterBar({
  venues,
  styles,
  selectedVenues,
  selectedStyles,
  selectedFrom,
}: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const today = getPragueToday();
  const datePresets: DatePreset[] = [
    { key: "today", label: "Hoy", value: toDateOnly(today) },
    { key: "week", label: "Esta semana", value: toDateOnly(startOfWeek(today, { weekStartsOn: 1 })) },
    { key: "month", label: "Este mes", value: toDateOnly(startOfMonth(today)) },
  ];

  const hasActiveFilters =
    selectedVenues.length > 0 || selectedStyles.length > 0 || Boolean(selectedFrom);

  const applyParams = (updates: Record<string, string | string[] | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    params.delete("cursors");

    for (const [key, value] of Object.entries(updates)) {
      if (!value || (Array.isArray(value) && value.length === 0)) {
        params.delete(key);
        if (key === "from") {
          params.delete("date");
          params.delete("to");
        }
        continue;
      }

      if (Array.isArray(value)) {
        params.delete(key);
        for (const item of value) {
          const normalized = item.trim();
          if (normalized) {
            params.append(key, normalized);
          }
        }
        continue;
      }

      if (key === "from") {
        params.delete("date");
        params.delete("to");
      }
      params.set(key, value);
    }

    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const toggleVenue = (slug: string) => {
    const next = selectedVenues.includes(slug)
      ? selectedVenues.filter((value) => value !== slug)
      : [...selectedVenues, slug];
    applyParams({ venue: next.length > 0 ? next : null });
  };

  const toggleStyle = (style: string) => {
    const next = selectedStyles.includes(style)
      ? selectedStyles.filter((value) => value !== style)
      : [...selectedStyles, style];
    applyParams({ style: next.length > 0 ? next : null });
  };

  const toggleDatePreset = (presetValue: string) => {
    applyParams({ from: selectedFrom === presetValue ? null : presetValue });
  };

  const clearFilters = () => {
    applyParams({ venue: null, style: null, from: null });
  };

  return (
    <div className="sticky top-3 z-30">
      <div className="rounded-2xl border border-[#00e5ff2b] bg-[#040417de] px-3 py-3 backdrop-blur">
        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {datePresets.map((preset) => (
            <FilterChip
              key={preset.key}
              label={preset.label}
              active={selectedFrom === preset.value}
              onClick={() => toggleDatePreset(preset.value)}
              onRemove={() => applyParams({ from: null })}
            />
          ))}

          {styles.map((style) => (
            <FilterChip
              key={`style-${style}`}
              label={style}
              active={selectedStyles.includes(style)}
              onClick={() => toggleStyle(style)}
              onRemove={() => toggleStyle(style)}
            />
          ))}

          {venues.map((venue) => (
            <FilterChip
              key={`venue-${venue.slug}`}
              label={venue.name}
              active={selectedVenues.includes(venue.slug)}
              onClick={() => toggleVenue(venue.slug)}
              onRemove={() => toggleVenue(venue.slug)}
            />
          ))}

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-9 shrink-0 items-center rounded-full border border-[#ff00aa6d] bg-[#ff00aa1a] px-3 text-xs uppercase tracking-[0.14em] text-[#ff7ad0] transition hover:border-[#ff00aa] hover:text-[#ffd1ef]"
            >
              Limpiar filtros
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
