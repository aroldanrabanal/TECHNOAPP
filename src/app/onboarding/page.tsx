"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { GlitchText } from "@/components/glitch-text";
import { useAuth } from "@/hooks/use-auth";
import {
  setLocalOnboardingProfile,
  upsertLocalProfileFromAuthUser,
} from "@/lib/local-storage/demo-profile";
import { isProfileLocalOnly } from "@/lib/runtime-flags";
import { TECHNO_STYLE_OPTIONS } from "@/lib/techno-styles";
import { isHabitualSlot, type HabitualSlot } from "@/lib/musical-dna";

interface ProfileResponse {
  ok: boolean;
  message?: string;
  profile?: {
    favoriteTechnoStyles: string[];
    favoriteVenues?: string[];
    habitualSlot?: HabitualSlot | null;
    onboardingCompleted?: boolean;
  };
}

interface VenuesResponse {
  ok: boolean;
  message?: string;
  venues?: Array<{ slug: string; name: string }>;
}

const SLOT_OPTIONS: Array<{ id: HabitualSlot; label: string; caption: string }> = [
  { id: "early", label: "Early", caption: "Apertura y warm-up" },
  { id: "peak", label: "Peak", caption: "Hora alta y energia maxima" },
  { id: "closing", label: "Closing", caption: "Ultimas horas y viaje profundo" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [styleSearch, setStyleSearch] = useState("");
  const [venueSearch, setVenueSearch] = useState("");
  const [favoriteStyles, setFavoriteStyles] = useState<string[]>([]);
  const [favoriteVenues, setFavoriteVenues] = useState<string[]>([]);
  const [habitualSlot, setHabitualSlot] = useState<HabitualSlot | null>(null);
  const [venues, setVenues] = useState<Array<{ slug: string; name: string }>>([]);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingVenues, setLoadingVenues] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredStyles = useMemo(() => {
    const query = styleSearch.trim().toLowerCase();
    if (!query) return TECHNO_STYLE_OPTIONS;
    return TECHNO_STYLE_OPTIONS.filter((style) => style.toLowerCase().includes(query));
  }, [styleSearch]);

  const filteredVenues = useMemo(() => {
    const query = venueSearch.trim().toLowerCase();
    if (!query) return venues;
    return venues.filter((venue) => venue.name.toLowerCase().includes(query));
  }, [venueSearch, venues]);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/register");
    }
  }, [loading, router, user]);

  useEffect(() => {
    if (!user) return;
    const currentUser = user;
    let ignore = false;

    async function bootstrap() {
      setError(null);
      setLoadingProfile(true);
      setLoadingVenues(true);

      try {
        const venuesPromise = fetch("/api/venues")
          .then(async (response) => {
            if (!response.ok) return [] as Array<{ slug: string; name: string }>;
            const data = (await response.json()) as VenuesResponse;
            return data.venues ?? [];
          })
          .catch(() => [] as Array<{ slug: string; name: string }>);

        if (isProfileLocalOnly) {
          const local = upsertLocalProfileFromAuthUser({
            uid: currentUser.uid,
            displayName: currentUser.displayName,
            email: currentUser.email,
            photoURL: currentUser.photoURL,
          });
          const availableVenues = await venuesPromise;

          if (!ignore) {
            setFavoriteStyles(local.favoriteTechnoStyles ?? []);
            setFavoriteVenues(local.favoriteVenues ?? []);
            setHabitualSlot(local.habitualSlot ?? null);
            setVenues(availableVenues);
            if (local.onboardingCompleted) {
              router.replace("/events");
            }
          }
        } else {
          const token = await currentUser.getIdToken();
          const [profileResponse, venuesResponse] = await Promise.all([
            fetch("/api/profile", {
              headers: { Authorization: `Bearer ${token}` },
            }),
            venuesPromise,
          ]);

          const profileData = (await profileResponse.json()) as ProfileResponse;

          if (!ignore) {
            if (profileData.profile?.onboardingCompleted) {
              router.replace("/events");
              return;
            }
            setFavoriteStyles(profileData.profile?.favoriteTechnoStyles ?? []);
            setFavoriteVenues(profileData.profile?.favoriteVenues ?? []);
            setHabitualSlot(
              isHabitualSlot(profileData.profile?.habitualSlot)
                ? profileData.profile.habitualSlot
                : null
            );
            setVenues(venuesResponse);
          }
        }
      } catch {
        if (!ignore) {
          setError("No se pudo inicializar el onboarding.");
        }
      } finally {
        if (!ignore) {
          setLoadingProfile(false);
          setLoadingVenues(false);
        }
      }
    }

    bootstrap();

    return () => {
      ignore = true;
    };
  }, [router, user]);

  const toggleValue = (current: string[], value: string, max: number): string[] => {
    const set = new Set(current);
    if (set.has(value)) {
      set.delete(value);
    } else if (set.size < max) {
      set.add(value);
    }
    return Array.from(set);
  };

  const goNext = () => {
    setError(null);
    if (currentStep === 1 && favoriteStyles.length === 0) {
      setError("Selecciona al menos un estilo techno.");
      return;
    }
    if (currentStep === 2 && favoriteVenues.length === 0) {
      setError("Selecciona al menos una venue favorita.");
      return;
    }
    if (currentStep === 3 && !habitualSlot) {
      setError("Selecciona tu horario habitual.");
      return;
    }
    setCurrentStep((prev) => Math.min(3, prev + 1));
  };

  const goBack = () => {
    setError(null);
    setCurrentStep((prev) => Math.max(1, prev - 1));
  };

  const completeOnboarding = async () => {
    if (!user || !habitualSlot) return;
    try {
      setSaving(true);
      setError(null);

      if (isProfileLocalOnly) {
        setLocalOnboardingProfile({
          favoriteTechnoStyles: favoriteStyles,
          favoriteVenues,
          habitualSlot,
          onboardingStep: 3,
        });
      } else {
        const token = await user.getIdToken();
        const response = await fetch("/api/profile", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            favoriteTechnoStyles: favoriteStyles,
            favoriteVenues,
            habitualSlot,
            onboardingCompleted: true,
            onboardingStep: 3,
          }),
        });
        if (!response.ok) {
          throw new Error("No se pudo guardar onboarding.");
        }
      }

      router.replace("/events");
    } catch {
      setError("No se pudo completar el onboarding.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || loadingProfile) {
    return (
      <main className="relative min-h-screen">
        <div className="mx-auto flex w-full max-w-screen-xl flex-col px-4 py-12 sm:px-6 lg:px-8">
          <GlitchText as="h1" text="ONBOARDING" className="text-4xl font-black sm:text-5xl" />
          <div className="neon-panel mt-8 rounded-2xl p-6">
            <p className="font-mono text-sm uppercase tracking-[0.18em] text-[#00e5ff99]">
              Cargando setup inicial...
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen">
      <div className="mx-auto flex w-full max-w-screen-xl flex-col px-4 py-12 sm:px-6 lg:px-8">
        <GlitchText as="h1" text="MUSICAL DNA SETUP" className="text-4xl font-black sm:text-5xl" />

        <section className="neon-panel mt-8 rounded-2xl p-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#00e5ff99]">
            Paso {currentStep} de 3
          </p>

          {currentStep === 1 ? (
            <div className="mt-5">
              <h2 className="text-xl font-bold text-white">Elige tus estilos de techno</h2>
              <p className="mt-1 font-mono text-xs uppercase tracking-[0.15em] text-[#00e5ff8a]">
                Maximo 8 estilos
              </p>
              <input
                type="search"
                value={styleSearch}
                onChange={(event) => setStyleSearch(event.target.value)}
                placeholder="Buscar estilo..."
                className="mt-4 w-full rounded-lg border border-[#00e5ff44] bg-[#05131c] px-3 py-2 font-mono text-xs text-white placeholder:text-[#00e5ff66] focus:border-[#00e5ff88] focus:outline-none"
              />
              <div className="mt-4 flex flex-wrap gap-2">
                {filteredStyles.map((style) => {
                  const active = favoriteStyles.includes(style);
                  return (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setFavoriteStyles((current) => toggleValue(current, style, 8))}
                      className={`rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                        active
                          ? "border border-[#ff00aa88] bg-[#ff00aa26] text-[#ffd7f3]"
                          : "border border-[#00e5ff44] bg-[#00e5ff12] text-[#99f0ff]"
                      }`}
                    >
                      {style}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {currentStep === 2 ? (
            <div className="mt-5">
              <h2 className="text-xl font-bold text-white">Elige tus venues favoritas</h2>
              <p className="mt-1 font-mono text-xs uppercase tracking-[0.15em] text-[#00e5ff8a]">
                Maximo 6 venues
              </p>
              <input
                type="search"
                value={venueSearch}
                onChange={(event) => setVenueSearch(event.target.value)}
                placeholder="Buscar venue..."
                className="mt-4 w-full rounded-lg border border-[#00e5ff44] bg-[#05131c] px-3 py-2 font-mono text-xs text-white placeholder:text-[#00e5ff66] focus:border-[#00e5ff88] focus:outline-none"
              />
              {loadingVenues ? (
                <p className="mt-4 font-mono text-xs uppercase tracking-[0.14em] text-[#00e5ff8a]">
                  Cargando venues...
                </p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  {filteredVenues.map((venue) => {
                    const active = favoriteVenues.includes(venue.slug);
                    return (
                      <button
                        key={venue.slug}
                        type="button"
                        onClick={() =>
                          setFavoriteVenues((current) => toggleValue(current, venue.slug, 6))
                        }
                        className={`rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition ${
                          active
                            ? "border border-[#ff00aa88] bg-[#ff00aa26] text-[#ffd7f3]"
                            : "border border-[#00e5ff44] bg-[#00e5ff12] text-[#99f0ff]"
                        }`}
                      >
                        {venue.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {currentStep === 3 ? (
            <div className="mt-5">
              <h2 className="text-xl font-bold text-white">Horario habitual</h2>
              <p className="mt-1 font-mono text-xs uppercase tracking-[0.15em] text-[#00e5ff8a]">
                Early / Peak / Closing
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {SLOT_OPTIONS.map((slot) => {
                  const active = habitualSlot === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setHabitualSlot(slot.id)}
                      className={`rounded-xl border p-4 text-left transition ${
                        active
                          ? "border-[#ff00aa88] bg-[#ff00aa1f]"
                          : "border-[#00e5ff44] bg-[#00e5ff12]"
                      }`}
                    >
                      <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#00e5ff99]">
                        {slot.label}
                      </p>
                      <p className="mt-2 text-sm text-white">{slot.caption}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {error ? (
            <p className="mt-4 font-mono text-sm uppercase tracking-[0.14em] text-[#ff77cf]">{error}</p>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={goBack}
              disabled={currentStep === 1 || saving}
              className="cyber-btn px-4 py-2 disabled:opacity-40"
            >
              Volver
            </button>

            {currentStep < 3 ? (
              <button type="button" onClick={goNext} className="cyber-btn px-4 py-2">
                Siguiente
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void completeOnboarding()}
                disabled={saving}
                className="cyber-btn px-4 py-2 disabled:opacity-40"
              >
                {saving ? "Generando DNA..." : "Generar DNA musical"}
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
