"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { CalendarDays, Check, ChevronsUpDown, Filter, RotateCcw, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import type { VenueItem } from "@/lib/types";
import { Calendar } from "@/components/ui/calendar";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface FilterBarProps {
  venues: Array<Pick<VenueItem, "slug" | "name">>;
  styles: string[];
  selectedVenues: string[];
  selectedStyles: string[];
  selectedFrom?: string;
}

interface FilterControlsProps {
  inDrawer?: boolean;
  venues: Array<Pick<VenueItem, "slug" | "name">>;
  styles: string[];
  selectedVenues: string[];
  selectedStyles: string[];
  selectedFrom?: string;
  onVenuesChange: (values: string[]) => void;
  onStylesChange: (values: string[]) => void;
  onFromChange: (value?: string) => void;
  onClearDraft: () => void;
  onApplyDraft: () => void;
  applyDisabled: boolean;
}

interface MultiSearchSelectOption {
  value: string;
  label: string;
}

interface MultiSearchSelectProps {
  options: MultiSearchSelectOption[];
  selectedValues: string[];
  placeholder: string;
  emptyMessage: string;
  searchPlaceholder: string;
  onChange: (values: string[]) => void;
}

function parseDateOnly(value?: string): Date | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function formatDateOnly(value: Date): string {
  return format(value, "yyyy-MM-dd");
}

function MultiSearchSelect({
  options,
  selectedValues,
  placeholder,
  emptyMessage,
  searchPlaceholder,
  onChange,
}: MultiSearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selectedSet = useMemo(() => new Set(selectedValues), [selectedValues]);

  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return options;
    }
    return options.filter((option) =>
      option.label.toLowerCase().includes(normalized)
    );
  }, [options, query]);

  const selectedLabels = options
    .filter((option) => selectedSet.has(option.value))
    .map((option) => option.label);
  const selectedSummary =
    selectedLabels.length === 0
      ? placeholder
      : selectedLabels.length === 1
        ? selectedLabels[0]
        : `${selectedLabels[0]} +${selectedLabels.length - 1}`;

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger className="flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-[#00e5ff33] bg-[#030314aa] px-3 text-left text-sm text-white">
          <span className="min-w-0 flex-1 truncate" title={selectedLabels.join(", ")}>
            {selectedSummary}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-[#00e5ff99]" />
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] border border-[#00e5ff33] bg-[#08081f] p-2">
          <div className="space-y-2">
            <div className="relative">
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-md border border-[#00e5ff33] bg-[#030314aa] px-3 pr-8 text-sm text-white outline-none placeholder:text-[#00e5ff66] focus:border-[#00e5ff99]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-2 text-[#00e5ff99] hover:text-[#00e5ff]"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>

            <div className="max-h-56 space-y-1 overflow-auto pr-1">
              {filteredOptions.length === 0 ? (
                <p className="px-2 py-2 text-xs text-[#00e5ff88]">{emptyMessage}</p>
              ) : (
                filteredOptions.map((option) => {
                  const isSelected = selectedSet.has(option.value);

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        onChange(
                          isSelected
                            ? selectedValues.filter((value) => value !== option.value)
                            : [...selectedValues, option.value]
                        )
                      }
                      className="flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-sm text-white transition hover:bg-[#00e5ff14]"
                    >
                      <span className="truncate">{option.label}</span>
                      {isSelected ? <Check className="size-4 text-[#00e5ff]" /> : null}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {selectedLabels.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selectedLabels.map((label) => {
            const option = options.find((item) => item.label === label);
            if (!option) {
              return null;
            }
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange(selectedValues.filter((value) => value !== option.value))}
                className="inline-flex items-center gap-1 rounded-full border border-[#00e5ff55] bg-[#00e5ff14] px-2 py-0.5 text-[11px] text-[#7df7ff]"
              >
                <span className="max-w-[160px] truncate">{option.label}</span>
                <X className="size-3" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function FilterControls({
  inDrawer = false,
  venues,
  styles,
  selectedVenues,
  selectedStyles,
  selectedFrom,
  onVenuesChange,
  onStylesChange,
  onFromChange,
  onClearDraft,
  onApplyDraft,
  applyDisabled,
}: FilterControlsProps) {
  const venueOptions = useMemo(
    () => venues.map((venue) => ({ value: venue.slug, label: venue.name })),
    [venues]
  );
  const styleOptions = useMemo(
    () => styles.map((style) => ({ value: style, label: style })),
    [styles]
  );

  return (
    <div className={`space-y-4 ${inDrawer ? "pb-2" : ""}`}>
      <div className="rounded-xl border border-[#00e5ff1f] bg-[#030316b0] px-3 py-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#00e5ff9e]">
          Refina tu noche: sala + estilo + fecha
        </p>
      </div>
      <div className="grid gap-3">
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00e5ff99]">
            Sala
          </p>
          <MultiSearchSelect
            options={venueOptions}
            selectedValues={selectedVenues}
            placeholder="Todas las salas"
            emptyMessage="No hay salas para esa búsqueda."
            searchPlaceholder="Buscar sala..."
            onChange={onVenuesChange}
          />
        </div>

        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00e5ff99]">
            Estilo
          </p>
          <MultiSearchSelect
            options={styleOptions}
            selectedValues={selectedStyles}
            placeholder="Todos los estilos"
            emptyMessage="No hay estilos para esa búsqueda."
            searchPlaceholder="Buscar estilo..."
            onChange={onStylesChange}
          />
        </div>

        <div className="space-y-1.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00e5ff99]">
            Desde
          </p>

          <Popover>
            <PopoverTrigger className="flex h-9 w-full items-center justify-start gap-2 rounded-lg border border-[#00e5ff33] bg-[#030314aa] px-3 text-left text-sm text-white">
              <CalendarDays className="size-4 text-[#00e5ff]" />
              {selectedFrom ? (
                <span>{selectedFrom}</span>
              ) : (
                <span className="text-[#00e5ff88]">Seleccionar fecha mínima</span>
              )}
            </PopoverTrigger>
            <PopoverContent className="w-auto border border-[#00e5ff33] bg-[#08081f] p-2">
              <Calendar
                mode="single"
                selected={parseDateOnly(selectedFrom)}
                weekStartsOn={1}
                onSelect={(date) => onFromChange(date ? formatDateOnly(date) : undefined)}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#00e5ff14] pt-3">
        <button
          type="button"
          className="cyber-btn h-8 px-3 text-[10px] tracking-[0.14em]"
          onClick={onClearDraft}
        >
          <RotateCcw className="size-3.5" />
          Limpiar
        </button>
        <button
          type="button"
          className="cyber-btn h-8 px-3 text-[10px] tracking-[0.14em] disabled:cursor-not-allowed disabled:opacity-50"
          onClick={onApplyDraft}
          disabled={applyDisabled}
        >
          Aplicar
        </button>
      </div>
    </div>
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(false);
  const [draftVenues, setDraftVenues] = useState(selectedVenues);
  const [draftStyles, setDraftStyles] = useState(selectedStyles);
  const [draftFrom, setDraftFrom] = useState(selectedFrom);
  const activeFiltersCount = [
    ...selectedVenues,
    ...selectedStyles,
    selectedFrom,
  ].filter(Boolean).length;

  const applyParams = (updates: Record<string, string | string[] | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");

    for (const [key, value] of Object.entries(updates)) {
      if (!value) {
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
          const normalizedItem = item.trim();
          if (normalizedItem) {
            params.append(key, normalizedItem);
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

  const resetFilters = () => {
    router.push(pathname, { scroll: false });
  };

  useEffect(() => {
    setDraftVenues(selectedVenues);
    setDraftStyles(selectedStyles);
    setDraftFrom(selectedFrom);
  }, [selectedFrom, selectedStyles, selectedVenues]);

  const hasSameValues = (left: string[], right: string[]) => {
    if (left.length !== right.length) return false;
    const leftSorted = [...left].sort();
    const rightSorted = [...right].sort();
    return leftSorted.every((value, index) => value === rightSorted[index]);
  };

  const hasDraftChanges =
    !hasSameValues(draftVenues, selectedVenues) ||
    !hasSameValues(draftStyles, selectedStyles) ||
    draftFrom !== selectedFrom;

  const applyDraft = () => {
    applyParams({
      venue: draftVenues.length > 0 ? draftVenues : null,
      style: draftStyles.length > 0 ? draftStyles : null,
      from: draftFrom ?? null,
    });
    setMobileOpen(false);
  };

  const clearDraft = () => {
    setDraftVenues([]);
    setDraftStyles([]);
    setDraftFrom(undefined);
  };

  const desktopActiveFiltersCount = [draftVenues, draftStyles, draftFrom]
    .flat()
    .filter(Boolean).length;

  return (
    <>
      <div className="sticky top-3 z-30 md:hidden">
        <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
          <div className="neon-panel rounded-2xl border border-[#00e5ff2a] p-2">
            <DrawerTrigger className="cyber-btn relative w-full justify-center transition-all duration-300">
              <Filter className="size-4" />
              Filtros
              {activeFiltersCount > 0 && (
                <span
                  className="absolute -right-2 -top-2 flex h-5 w-5 animate-pulse items-center justify-center rounded-full bg-[#ff00aa] text-[10px] font-bold text-white"
                  style={{ fontFamily: "var(--font-orbitron)" }}
                >
                  {activeFiltersCount}
                </span>
              )}
            </DrawerTrigger>
          </div>
          <DrawerContent className="border-t border-[#00e5ff33] bg-[#050518f2]">
            <DrawerHeader>
              <DrawerTitle>Filtros de eventos</DrawerTitle>
            </DrawerHeader>
            <div className="px-4">
              <FilterControls
                inDrawer
                venues={venues}
                styles={styles}
                selectedVenues={draftVenues}
                selectedStyles={draftStyles}
                selectedFrom={draftFrom}
                onVenuesChange={setDraftVenues}
                onStylesChange={setDraftStyles}
                onFromChange={setDraftFrom}
                onClearDraft={clearDraft}
                onApplyDraft={applyDraft}
                applyDisabled={!hasDraftChanges}
              />
            </div>
            <DrawerFooter>
              <DrawerClose className="cyber-btn w-full justify-center">
                Cerrar
              </DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </div>

      <div className="sticky top-4 z-20 hidden md:block space-y-2">
        <div className="rounded-3xl border border-[#00e5ff29] bg-[#030316cf] p-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#00e5ff87]">
            Discovery filters
          </p>
          <h3
            className="mt-2 text-lg font-black uppercase text-white"
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            Encuentra tu
            <br />
            <span className="text-[#00e5ff]">evento ideal</span>
          </h3>

          <button
            type="button"
            className="cyber-btn relative mt-4 w-full justify-center"
            onClick={() => setDesktopOpen((current) => !current)}
          >
            <Filter className="size-4" />
            {desktopOpen ? "Ocultar filtros" : "Mostrar filtros"}
            {desktopActiveFiltersCount > 0 && (
              <span
                className="absolute -right-2 -top-2 flex h-5 w-5 animate-pulse items-center justify-center rounded-full bg-[#ff00aa] text-[10px] font-bold text-white"
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                {desktopActiveFiltersCount}
              </span>
            )}
          </button>
        </div>

        {desktopOpen ? (
          <div className="neon-panel rounded-3xl border border-[#00e5ff2b] p-4">
            <FilterControls
              venues={venues}
              styles={styles}
              selectedVenues={draftVenues}
              selectedStyles={draftStyles}
              selectedFrom={draftFrom}
              onVenuesChange={setDraftVenues}
              onStylesChange={setDraftStyles}
              onFromChange={setDraftFrom}
              onClearDraft={clearDraft}
              onApplyDraft={applyDraft}
              applyDisabled={!hasDraftChanges}
            />
          </div>
        ) : null}
      </div>
    </>
  );
}
