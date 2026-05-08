"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { animate } from "animejs";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { GlitchText } from "@/components/glitch-text";
import { AnimatedSection, HudReveal } from "@/components/animated-section";
import { getClientAuth } from "@/lib/firebase/client";
import { upsertLocalProfileFromAuthUser } from "@/lib/local-storage/demo-profile";
import { isProfileLocalOnly } from "@/lib/runtime-flags";

const TERMINAL_LINES = [
  "> INITIALIZING SECURE TUNNEL...",
  "> CONNECTING TO UNDERGROUND NETWORK...",
  "> AUTHENTICATING NODE...",
  "> ACCESS TERMINAL READY",
];

interface ProfileResponse {
  ok: boolean;
  profile?: {
    onboardingCompleted?: boolean;
  };
}

export default function LoginPage() {
  const router = useRouter();
  const { signInWithGoogle, loading, user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [terminalLines, setTerminalLines] = useState<string[]>([]);
  const btnRef = useRef<HTMLDivElement>(null);

  const getDestinationAfterSignIn = async () => {
    const currentUser = getClientAuth().currentUser;
    if (!currentUser) return "/events";

    if (isProfileLocalOnly) {
      const profile = upsertLocalProfileFromAuthUser({
        uid: currentUser.uid,
        displayName: currentUser.displayName,
        email: currentUser.email,
        photoURL: currentUser.photoURL,
      });
      return profile.onboardingCompleted ? "/events" : "/onboarding";
    }

    const token = await currentUser.getIdToken();
    const response = await fetch("/api/profile", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return "/onboarding";

    const data = (await response.json()) as ProfileResponse;
    return data.profile?.onboardingCompleted ? "/events" : "/onboarding";
  };

  /* Typewriter terminal boot sequence */
  useEffect(() => {
    let lineIdx = 0;
    let charIdx = 0;
    let timer: ReturnType<typeof setTimeout>;

    function typeNext() {
      if (lineIdx >= TERMINAL_LINES.length) return;
      const currentLine = TERMINAL_LINES[lineIdx].slice(0, charIdx + 1);
      setTerminalLines((prev) => {
        const next = [...prev];
        next[lineIdx] = currentLine;
        return next;
      });
      charIdx++;
      if (charIdx < TERMINAL_LINES[lineIdx].length) {
        timer = setTimeout(typeNext, 28 + Math.random() * 18);
      } else {
        lineIdx++;
        charIdx = 0;
        timer = setTimeout(typeNext, 220);
      }
    }

    timer = setTimeout(typeNext, 400);
    return () => clearTimeout(timer);
  }, []);

  const handleLogin = async () => {
    if (btnRef.current) {
      animate(btnRef.current, {
        scale: [1, 0.96, 1.02, 1],
        duration: 300,
        ease: "outBack",
      });
    }
    try {
      setError(null);
      await signInWithGoogle();
      const destination = await getDestinationAfterSignIn();
      router.push(destination);
    } catch {
      setError("No se pudo iniciar sesión con Google. Intenta de nuevo.");
    }
  };

  return (
    <main className="techno-grid mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-5 py-10 sm:px-8">
      <AnimatedSection delay={0}>
        <section className="neon-panel corner-accent rounded-[2rem] p-6 sm:p-8">

          <HudReveal delay={100}>
            <span className="hud-badge hud-badge-cyan">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#00e5ff] animate-pulse" />
              Access booth
            </span>
          </HudReveal>

          <div className="mt-5 space-y-1">
            <h1 className="text-4xl leading-none sm:text-5xl">Iniciar</h1>
            <GlitchText
              text="Sesion"
              as="h1"
              className="block text-4xl sm:text-5xl leading-none"
              loopGlitch
            />
          </div>

          {/* Terminal boot sequence */}
          <div
            className="mt-6 rounded-xl p-4 font-mono text-[11px] leading-5 space-y-0.5"
            style={{
              background: "rgba(0,229,255,0.04)",
              border: "1px solid rgba(0,229,255,0.12)",
            }}
          >
            {TERMINAL_LINES.map((line, i) => (
              <p
                key={line}
                className="terminal-cursor"
                style={{
                  color:
                    i === terminalLines.length - 1
                      ? "#00e5ff"
                      : "#00e5ff55",
                  display: terminalLines[i] !== undefined ? "block" : "none",
                }}
              >
                {terminalLines[i] ?? ""}
              </p>
            ))}
          </div>

          <p className="mt-5 text-sm leading-6 text-[#00e5ff66] font-mono sm:text-base">
            Entra con Google para guardar tus eventos y asistentes en tiempo real.
          </p>

          <div ref={btnRef} className="mt-6">
            <Button
              className="w-full cyber-btn cyber-btn-primary rounded-none"
              style={{
                clipPath: "polygon(14px 0%, 100% 0%, calc(100% - 14px) 100%, 0% 100%)",
                height: "3rem",
                fontFamily: "var(--font-orbitron)",
              }}
              onClick={handleLogin}
              disabled={loading}
            >
              {loading ? "VERIFICANDO..." : "CONTINUAR CON GOOGLE"}
            </Button>
          </div>

          {user ? (
            <p className="mt-4 text-sm text-[#00ff41] font-mono">
              <span className="text-[#00ff41]">&gt;</span> Sesión activa: {user.displayName ?? user.email}
            </p>
          ) : null}

          {error ? (
            <p className="mt-4 text-sm font-mono" style={{ color: "#ff4444" }}>
              <span style={{ color: "#ff0000" }}>&gt;</span> ERROR: {error}
            </p>
          ) : null}
        </section>
      </AnimatedSection>
    </main>
  );
}
