import { useEffect, useRef } from "react";
import { staggerFadeUp } from "@/lib/animations";

export function useAnimateOnScroll(selector = "[data-animate]") {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const targets = el.querySelectorAll(selector);
          if (targets.length) {
            staggerFadeUp(targets);
          } else {
            import("@/lib/animations").then((m) => m.fadeUp(el));
          }
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [selector]);

  return ref;
}
