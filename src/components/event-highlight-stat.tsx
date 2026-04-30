"use client";

import { useEffect, useMemo, useState } from "react";

import { useAuth } from "@/hooks/use-auth";
import type { EventItem } from "@/lib/types";

interface EventHighlightStatProps {
  fallbackTitle: string;
  candidates: EventItem[];
}

interface ProfileResponse {
  ok: boolean;
  profile?: {
    favoriteTechnoStyles?: string[];
  };
}

function interestedCount(event: EventItem): number {
  return event.totalInterestedCount ?? (event.interestedCount ?? 0) + (event.raInterestedCount ?? 0);
}

function commonStylesCount(event: EventItem, preferredStyles: Set<string>): number {
  if (preferredStyles.size === 0) return 0;
  return (event.aiTechnoStyles ?? []).reduce((acc, style) => {
    return acc + (preferredStyles.has(style) ? 1 : 0);
  }, 0);
}

export function EventHighlightStat({ fallbackTitle, candidates }: EventHighlightStatProps) {
  const { user } = useAuth();
  const [preferredStyles, setPreferredStyles] = useState<string[] | null>(null);

  useEffect(() => {
    let ignore = false;

    async function loadPreferredStyles() {
      if (!user) {
        setPreferredStyles(null);
        return;
      }

      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await response.json()) as ProfileResponse;

        if (ignore) return;
        if (!response.ok || !data.profile) {
          setPreferredStyles([]);
          return;
        }

        setPreferredStyles(data.profile.favoriteTechnoStyles ?? []);
      } catch {
        if (!ignore) {
          setPreferredStyles([]);
        }
      }
    }

    void loadPreferredStyles();

    return () => {
      ignore = true;
    };
  }, [user]);

  const highlightedTitle = useMemo(() => {
    if (!user || !preferredStyles || preferredStyles.length === 0 || candidates.length === 0) {
      return fallbackTitle;
    }

    const preferred = new Set(preferredStyles);
    const sorted = [...candidates].sort((a, b) => {
      const commonDiff = commonStylesCount(b, preferred) - commonStylesCount(a, preferred);
      if (commonDiff !== 0) return commonDiff;

      const interestedDiff = interestedCount(b) - interestedCount(a);
      if (interestedDiff !== 0) return interestedDiff;

      return (b.aiTechnoStyles?.length ?? 0) - (a.aiTechnoStyles?.length ?? 0);
    });

    return sorted[0]?.title ?? fallbackTitle;
  }, [candidates, fallbackTitle, preferredStyles, user]);

  return (
    <p
      className="mt-2 text-lg font-black uppercase text-white"
      style={{ fontFamily: "var(--font-orbitron)" }}
    >
      {highlightedTitle || "TBA"}
    </p>
  );
}

