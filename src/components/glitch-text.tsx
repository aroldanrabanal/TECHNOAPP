"use client";

import { useEffect, useRef } from "react";
import { animate } from "animejs";
import { cn } from "@/lib/utils";

interface GlitchTextProps {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3" | "span" | "p";
  triggerOnMount?: boolean;
  loopGlitch?: boolean;
  color?: "cyan" | "magenta";
}

export function GlitchText({
  text,
  className,
  as: Tag = "span",
  triggerOnMount = true,
  loopGlitch = false,
  color = "cyan",
}: GlitchTextProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !triggerOnMount) return;

    /* Initial entrance — text reveals char by char via opacity + skew */
    animate(el, {
      opacity: [0, 1],
      skewX: ["-4deg", "0deg"],
      translateY: [10, 0],
      duration: 600,
      ease: "outExpo",
    });

    if (!loopGlitch) return;

    /* Periodic glitch shake */
    const scheduleGlitch = () => {
      const delay = 2800 + Math.random() * 4000;
      return setTimeout(() => {
        if (!ref.current) return;
        animate(ref.current, {
          translateX: [0, -3, 3, -2, 2, 0],
          translateY: [0, 1, -1, 0],
          skewX: [0, -1, 1, 0],
          duration: 280,
          ease: "linear",
          onComplete: () => {
            timer = scheduleGlitch();
          },
        });
      }, delay);
    };

    let timer = scheduleGlitch();

    return () => clearTimeout(timer);
  }, [triggerOnMount, loopGlitch]);

  return (
    <Tag
      ref={ref as React.RefObject<never>}
      data-text={text}
      className={cn(
        "inline-block",
        color === "cyan" ? "neon-text" : "neon-text-magenta",
        className
      )}
    >
      {text}
    </Tag>
  );
}
