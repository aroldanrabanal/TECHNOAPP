"use client";

import { Heart } from "lucide-react";
import { useRef } from "react";
import { animate } from "animejs";

import { Button } from "@/components/ui/button";
import { useEventInterest } from "@/hooks/use-event-interest";
import { useSoftLoginGate } from "@/hooks/use-soft-login-gate";

interface InterestButtonProps {
  eventId: string;
  initialInterestedCount: number;
  initialRaInterestedCount?: number;
  initialGoingCount?: number;
  useMockSource?: boolean;
}

export function InterestButton({
  eventId,
  initialInterestedCount,
  initialRaInterestedCount = 0,
  initialGoingCount = 0,
  useMockSource = false,
}: InterestButtonProps) {
  const { guardAction } = useSoftLoginGate();
  const {
    user,
    loading,
    interested,
    going,
    interestedCount,
    goingCount,
    error,
    isSaving,
    setAttendance,
  } = useEventInterest({
    eventId,
    initialInterestedCount,
    initialRaInterestedCount,
    initialGoingCount,
    useMockSource,
  });
  const btnRef = useRef<HTMLButtonElement>(null);

  const handleToggle = async (status: "going" | "interested") => {
    if (btnRef.current) {
      animate(btnRef.current, {
        scale: [1, 1.12, 0.95, 1],
        duration: 380,
        ease: "outBack",
      });
    }

    await guardAction(
      async () => {
        const currentStatus = going ? "going" : interested ? "interested" : null;
        const nextStatus = currentStatus === status ? null : status;
        await setAttendance(nextStatus);
      },
      { key: "event-interest", payload: { eventId } }
    );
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
        <p className="mt-1 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#00e5ffcc]">
          {goingCount} van
        </p>
        <p className="mt-2 text-sm text-[#00e5ff66] font-mono">
          Inicia sesión para marcar si vas o te interesa.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="cyber-btn inline-flex"
            style={{ clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)" }}
            onClick={() =>
              void guardAction(
                async () => {
                  await setAttendance("going");
                },
                { key: "event-interest", payload: { eventId } }
              )
            }
          >
            Voy
          </button>
          <button
            type="button"
            className="cyber-btn inline-flex"
            style={{ clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)" }}
            onClick={() =>
              void guardAction(
                async () => {
                  await setAttendance("interested");
                },
                { key: "event-interest", payload: { eventId } }
              )
            }
          >
            Me interesa
          </button>
        </div>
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
          <p className="mt-1 font-mono text-xs font-bold uppercase tracking-[0.2em] text-[#00e5ffcc]">
            {goingCount} van
          </p>
          <p className="text-sm text-[#00e5ff66] font-mono mt-1">
            Elige una opción: voy o me interesa.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            ref={btnRef}
            className={`cyber-btn rounded-none ${going ? "cyber-btn-primary" : ""}`}
            style={{
              clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)",
              fontFamily: "var(--font-orbitron)",
            }}
            onClick={() => void handleToggle("going")}
            disabled={loading || isSaving}
          >
            VOY
          </Button>
          <Button
            className={`cyber-btn rounded-none ${interested ? "cyber-btn-primary" : ""}`}
            style={{
              clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)",
              fontFamily: "var(--font-orbitron)",
              ...(interested
                ? {}
                : { color: "#ff00aa", borderColor: "#ff00aa", boxShadow: "0 0 12px #ff00aa44" }),
            }}
            onClick={() => void handleToggle("interested")}
            disabled={loading || isSaving}
          >
            <Heart
              className={interested ? "fill-current" : undefined}
              aria-hidden="true"
            />
            ME INTERESA
          </Button>
        </div>
      </div>
      {error ? (
        <p className="mt-3 text-sm font-mono" style={{ color: "#ff4444" }}>
          &gt; ERROR: {error}
        </p>
      ) : null}
    </div>
  );
}
