"use client";

import { useEffect, useRef } from "react";
import { animate, stagger } from "animejs";
import { cn } from "@/lib/utils";

interface AnimatedSectionProps {
  children: React.ReactNode;
  className?: string;
  /** Animate children as staggered list when `staggerChildren` is true */
  staggerChildren?: boolean;
  /** CSS selector for children to stagger (default: ":scope > *") */
  childSelector?: string;
  delay?: number;
}

export function AnimatedSection({
  children,
  className,
  staggerChildren = false,
  childSelector = ":scope > *",
  delay = 0,
}: AnimatedSectionProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (staggerChildren) {
      const targets = el.querySelectorAll(childSelector);
      if (targets.length === 0) return;

      animate(targets, {
        opacity: [0, 1],
        translateY: [36, 0],
        duration: 650,
        delay: stagger(90, { start: delay }),
        ease: "outExpo",
      });
    } else {
      animate(el, {
        opacity: [0, 1],
        translateY: [28, 0],
        duration: 700,
        delay,
        ease: "outExpo",
      });
    }
  }, [staggerChildren, childSelector, delay]);

  return (
    <div ref={ref} className={cn("opacity-0", className)}>
      {children}
    </div>
  );
}

/** HUD-style reveal — clips from left to right */
export function HudReveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    animate(el, {
      clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"],
      opacity: [0.5, 1],
      duration: 800,
      delay,
      ease: "outQuart",
    });
  }, [delay]);

  return (
    <div
      ref={ref}
      style={{ clipPath: "inset(0 100% 0 0)", opacity: 0 }}
      className={className}
    >
      {children}
    </div>
  );
}
