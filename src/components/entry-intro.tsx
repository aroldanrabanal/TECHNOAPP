"use client";

import { useEffect, useState } from "react";

const INTRO_KEY = "technoapp-entry-intro-seen";

export function EntryIntro() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadySeen = window.sessionStorage.getItem(INTRO_KEY) === "1";

    if (reduceMotion || alreadySeen) {
      return;
    }

    window.sessionStorage.setItem(INTRO_KEY, "1");
    setIsVisible(true);

    const timer = window.setTimeout(() => {
      setIsVisible(false);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, []);

  if (!isVisible) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center bg-[#030314]">
      <div
        className="absolute inset-0 opacity-80"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,229,255,0.08) 3px, rgba(0,229,255,0.08) 4px)",
        }}
      />
      <div className="text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-[#00e5ffad]">
          Bienvenido al radar
        </p>
        <h2
          className="mt-4 text-4xl font-black uppercase text-white sm:text-6xl"
          style={{
            fontFamily: "var(--font-orbitron)",
            textShadow: "0 0 32px rgba(0,229,255,0.5)",
          }}
        >
          TECHNOAPP
        </h2>
      </div>
    </div>
  );
}
