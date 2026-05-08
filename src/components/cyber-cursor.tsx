"use client";

import { useEffect, useRef, useState } from "react";

export function CyberCursor() {
  const [isEnabled, setIsEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const crossRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const updateEnabled = () => setIsEnabled(!media.matches);
    updateEnabled();
    media.addEventListener("change", updateEnabled);
    return () => media.removeEventListener("change", updateEnabled);
  }, []);

  useEffect(() => {
    if (!isEnabled) {
      document.documentElement.classList.remove("has-cyber-cursor");
      return;
    }

    document.documentElement.classList.add("has-cyber-cursor");

    let mx = 0;
    let my = 0;
    let rx = 0;
    let ry = 0;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${mx - 4}px, ${my - 4}px)`;
      }
    };

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

    const tick = () => {
      rx = lerp(rx, mx, 0.11);
      ry = lerp(ry, my, 0.11);
      if (ringRef.current) {
        ringRef.current.style.transform = `translate(${rx - 16}px, ${ry - 16}px)`;
      }
      if (crossRef.current) {
        crossRef.current.style.transform = `translate(${rx - 22}px, ${ry - 22}px)`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove);
    tick();

    return () => {
      document.documentElement.classList.remove("has-cyber-cursor");
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [isEnabled]);

  if (!isEnabled) {
    return null;
  }

  return (
    <>
      <div
        ref={dotRef}
        className="pointer-events-none fixed left-0 top-0 z-[9999] h-2 w-2 rounded-full"
        style={{
          background: "#00e5ff",
          boxShadow: "0 0 8px #00e5ff, 0 0 16px #00e5ff66",
        }}
      />
      <div
        ref={ringRef}
        className="pointer-events-none fixed left-0 top-0 z-[9998] h-8 w-8 rounded-full border"
        style={{
          borderColor: "rgba(0,229,255,0.6)",
          mixBlendMode: "screen",
          boxShadow: "0 0 12px rgba(0,229,255,0.35), inset 0 0 8px rgba(0,229,255,0.2)",
          transition: "border-color 0.15s ease, box-shadow 0.15s ease",
        }}
      />
      <div
        ref={crossRef}
        className="pointer-events-none fixed left-0 top-0 z-[9997] h-11 w-11"
        style={{ mixBlendMode: "screen" }}
      >
        <span
          className="absolute left-1/2 top-0 h-3.5 w-px -translate-x-1/2"
          style={{ background: "linear-gradient(to bottom, rgba(0,229,255,0.85), transparent)" }}
        />
        <span
          className="absolute bottom-0 left-1/2 h-3.5 w-px -translate-x-1/2"
          style={{ background: "linear-gradient(to top, rgba(0,229,255,0.85), transparent)" }}
        />
        <span
          className="absolute left-0 top-1/2 h-px w-3.5 -translate-y-1/2"
          style={{ background: "linear-gradient(to right, rgba(0,229,255,0.85), transparent)" }}
        />
        <span
          className="absolute right-0 top-1/2 h-px w-3.5 -translate-y-1/2"
          style={{ background: "linear-gradient(to left, rgba(0,229,255,0.85), transparent)" }}
        />
      </div>
    </>
  );
}
