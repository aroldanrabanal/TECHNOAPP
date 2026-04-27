"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

interface InterestButtonProps {
  eventId: string;
  initialInterestedCount: number;
}

interface AttendeeResponse {
  ok: boolean;
  message?: string;
  attendee?: {
    interested: boolean;
    interestedCount: number;
  };
}

export function InterestButton({
  eventId,
  initialInterestedCount,
}: InterestButtonProps) {
  const { user, loading } = useAuth();
  const [interested, setInterested] = useState(false);
  const [interestedCount, setInterestedCount] = useState(initialInterestedCount);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!user) {
      return;
    }

    const currentUser = user;
    let ignore = false;

    async function loadInterest() {
      try {
        setError(null);
        const token = await currentUser.getIdToken();
        const searchParams = new URLSearchParams({ eventId });
        const response = await fetch(`/api/attendees?${searchParams}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = (await response.json()) as AttendeeResponse;

        if (ignore) {
          return;
        }

        if (!response.ok || !data.attendee) {
          throw new Error(data.message ?? "No se pudo cargar tu interes.");
        }

        setInterested(data.attendee.interested);
        setInterestedCount(data.attendee.interestedCount);
      } catch {
        if (!ignore) {
          setError("No se pudo cargar tu interes.");
        }
      }
    }

    loadInterest();

    return () => {
      ignore = true;
    };
  }, [eventId, user]);

  const handleToggle = () => {
    if (!user) {
      return;
    }

    setError(null);
    const nextInterested = !interested;

    startTransition(async () => {
      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/attendees", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            eventId,
            interested: nextInterested,
          }),
        });
        const data = (await response.json()) as AttendeeResponse;

        if (!response.ok || !data.attendee) {
          throw new Error(data.message ?? "No se pudo guardar tu interes.");
        }

        setInterested(data.attendee.interested);
        setInterestedCount(data.attendee.interestedCount);
      } catch {
        setError("No se pudo guardar tu interes. Intenta de nuevo.");
      }
    });
  };

  if (!loading && !user) {
    return (
      <div className="neon-panel rounded-[1.75rem] p-5 sm:p-6">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.25em] text-fuchsia-100">
          {interestedCount} interesados
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Inicia sesion para marcar este evento.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-flex w-full justify-center rounded-full border border-cyan-300/40 bg-cyan-300/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.22em] text-cyan-100 transition hover:bg-cyan-300/20 sm:w-auto"
        >
          Me interesa
        </Link>
      </div>
    );
  }

  return (
    <div className="neon-panel rounded-[1.75rem] p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.25em] text-fuchsia-100">
            {interestedCount} interesados
          </p>
          <p className="text-sm text-muted-foreground">
            Guarda el evento y muestra tu interes a otros usuarios.
          </p>
        </div>
        <Button
          className="rounded-full bg-primary px-5 py-3 font-bold uppercase tracking-[0.18em] text-primary-foreground shadow-[0_0_24px_oklch(0.78_0.22_329_/_38%)]"
          onClick={handleToggle}
          disabled={loading || isPending}
        >
          <Heart
            className={interested ? "fill-current" : undefined}
            aria-hidden="true"
          />
          {interested ? "Te interesa" : "Me interesa"}
        </Button>
      </div>
      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
