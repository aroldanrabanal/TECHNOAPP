"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition, useRef } from "react";
import { animate } from "animejs";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import {
  isInterestedInEvent,
  setInterestedInEvent,
} from "@/lib/local-storage/demo-profile";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

interface InterestButtonProps {
  eventId: string;
  initialInterestedCount: number;
  initialRaInterestedCount?: number;
  useMockSource?: boolean;
}

interface AttendeeResponse {
  ok: boolean;
  message?: string;
  attendee?: {
    interested: boolean;
    interestedCount: number;
    raInterestedCount: number;
    totalInterestedCount: number;
  };
}

export function InterestButton({
  eventId,
  initialInterestedCount,
  initialRaInterestedCount = 0,
  useMockSource = false,
}: InterestButtonProps) {
  const { user, loading } = useAuth();
  const [interested, setInterested] = useState(false);
  const [interestedCount, setInterestedCount] = useState(initialInterestedCount);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!user) return;

    const currentUser = user;
    let ignore = false;

    async function loadInterest() {
      if (useMockSource || isDemoMocksEnabled) {
        const localInterested = isInterestedInEvent(eventId);
        if (ignore) return;
        setInterested(localInterested);
        setInterestedCount(
          Math.max(
            0,
            initialInterestedCount + (localInterested ? 1 : 0)
          )
        );
        return;
      }

      try {
        setError(null);
        const token = await currentUser.getIdToken();
        const searchParams = new URLSearchParams({
          eventId,
          interestedCount: String(initialInterestedCount),
          raInterestedCount: String(initialRaInterestedCount),
        });
        const response = await fetch(`/api/attendees?${searchParams}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await response.json()) as AttendeeResponse;

        if (ignore) return;

        if (!response.ok || !data.attendee) {
          throw new Error(data.message ?? "No se pudo cargar tu interés.");
        }

        setInterested(data.attendee.interested);
        setInterestedCount(data.attendee.totalInterestedCount);
      } catch {
        if (!ignore) setError("No se pudo cargar tu interés.");
      }
    }

    loadInterest();
    return () => { ignore = true; };
  }, [eventId, initialInterestedCount, initialRaInterestedCount, useMockSource, user]);

  const handleToggle = () => {
    if (!user) return;
    const currentUser = user;

    setError(null);
    const nextInterested = !interested;

    if (btnRef.current) {
      animate(btnRef.current, {
        scale: [1, 1.12, 0.95, 1],
        duration: 380,
        ease: "outBack",
      });
    }

    startTransition(async () => {
      try {
        if (useMockSource || isDemoMocksEnabled) {
          setInterestedInEvent(eventId, nextInterested);
          setInterested(nextInterested);
          setInterestedCount(Math.max(0, initialInterestedCount + (nextInterested ? 1 : 0)));
          return;
        }

        const token = await currentUser.getIdToken();
        const response = await fetch("/api/attendees", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ eventId, interested: nextInterested }),
        });
        const data = (await response.json()) as AttendeeResponse;

        if (!response.ok || !data.attendee) {
          throw new Error(data.message ?? "No se pudo guardar tu interés.");
        }

        setInterested(data.attendee.interested);
        setInterestedCount(data.attendee.totalInterestedCount);
      } catch {
        setError("No se pudo guardar tu interés. Intenta de nuevo.");
      }
    });
  };

  if (!loading && !user) {
    return (
      <div className="neon-panel corner-accent rounded-[1.75rem] p-5 sm:p-6">
        <p
          className="font-mono text-xs font-bold uppercase tracking-[0.25em]"
          style={{ color: "#ff00aa", textShadow: "0 0 8px #ff00aa66" }}
        >
          {interestedCount} interesados
        </p>
        <p className="mt-2 text-sm text-[#00e5ff66] font-mono">
          Inicia sesión para marcar este evento.
        </p>
        <Link
          href="/login"
          className="cyber-btn mt-4 inline-flex"
          style={{ clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)" }}
        >
          Me interesa
        </Link>
      </div>
    );
  }

  return (
    <div className="neon-panel corner-accent rounded-[1.75rem] p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p
            className="font-mono text-xs font-bold uppercase tracking-[0.25em]"
            style={{ color: "#ff00aa", textShadow: "0 0 8px #ff00aa66" }}
          >
            {interestedCount} interesados
          </p>
          <p className="text-sm text-[#00e5ff66] font-mono mt-1">
            Guarda el evento y muestra tu interés a otros usuarios.
          </p>
        </div>
        <Button
          ref={btnRef}
          className={`cyber-btn rounded-none ${interested ? "cyber-btn-primary" : ""}`}
          style={{
            clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)",
            fontFamily: "var(--font-orbitron)",
            ...(interested
              ? {}
              : { color: "#ff00aa", borderColor: "#ff00aa", boxShadow: "0 0 12px #ff00aa44" }),
          }}
          onClick={handleToggle}
          disabled={loading || isPending}
        >
          <Heart
            className={interested ? "fill-current" : undefined}
            aria-hidden="true"
          />
          {interested ? "TE INTERESA" : "ME INTERESA"}
        </Button>
      </div>
      {error ? (
        <p className="mt-3 text-sm font-mono" style={{ color: "#ff4444" }}>
          &gt; ERROR: {error}
        </p>
      ) : null}
    </div>
  );
}
