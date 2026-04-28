"use client";

import { useEffect, useRef } from "react";
import { animate } from "animejs";

interface Props {
  color?: "cyan" | "magenta";
  className?: string;
}

export function NeonDivider({ color = "cyan", className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const c = color === "cyan" ? "#00e5ff" : "#ff00aa";

  useEffect(() => {
    if (!ref.current) return;
    animate(ref.current, {
      scaleX: [0, 1],
      opacity: [0, 1],
      duration: 900,
      ease: "outExpo",
    });
  }, []);

  return (
    <div
      ref={ref}
      className={`h-px w-full origin-left ${className ?? ""}`}
      style={{
        background: `linear-gradient(90deg, ${c}, transparent)`,
        boxShadow: `0 0 10px ${c}55`,
        transform: "scaleX(0)",
        opacity: 0,
      }}
    />
  );
}
