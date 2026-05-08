"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { animate, createTimeline, stagger } from "animejs";
import { ArrowRight } from "lucide-react";

import { EventStyleBadge } from "@/components/event-style-badge";
import type { EventItem } from "@/lib/types";

interface HomeClientProps {
  previewEvents: EventItem[];
  hasQuotaFallback: boolean;
}

function verticalGrid(percentages: number[]) {
  return percentages.map((pct) => (
    <div
      key={pct}
      className="pointer-events-none absolute top-0 bottom-0 w-px"
      style={{ left: `${pct}%`, background: "rgba(0,229,255,0.06)" }}
    />
  ));
}

export function HomeClient({ previewEvents, hasQuotaFallback }: HomeClientProps) {
  const [showIntro, setShowIntro] = useState(true);
  const pageRootRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef<HTMLDivElement | null>(null);
  const sceneFlashRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const heroGlowRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const heroKickerRef = useRef<HTMLParagraphElement | null>(null);
  const introTextRef = useRef<HTMLDivElement | null>(null);
  const socialsRef = useRef<HTMLDivElement | null>(null);
  const ctaCircleRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLDivElement | null>(null);
  const arrowRef = useRef<HTMLDivElement | null>(null);

  const col1Ref = useRef<HTMLDivElement | null>(null);
  const col2Ref = useRef<HTMLDivElement | null>(null);
  const col3Ref = useRef<HTMLDivElement | null>(null);

  const statementRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLDivElement | null>(null);
  const phraseRef = useRef<HTMLDivElement | null>(null);
  const eventsPreviewRef = useRef<HTMLDivElement | null>(null);
  const trustStripRef = useRef<HTMLDivElement | null>(null);
  const artifactWrapRef = useRef<HTMLDivElement | null>(null);
  const ambientLayerRef = useRef<HTMLDivElement | null>(null);
  const cursorFxRef = useRef<HTMLDivElement | null>(null);
  const sectionToneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      setShowIntro(false);
      return;
    }
    const timer = window.setTimeout(() => setShowIntro(false), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onScroll = () => {
      const hero = heroRef.current;
      const title = titleRef.current;
      const intro = introTextRef.current;
      const glow = heroGlowRef.current;
      const kicker = heroKickerRef.current;

      const progressBar = scrollProgressRef.current;
      if (progressBar) {
        const total = Math.max(
          document.documentElement.scrollHeight - window.innerHeight,
          1
        );
        const ratio = Math.min(window.scrollY / total, 1);
        progressBar.style.transform = `scaleX(${ratio})`;
      }

      if (reduceMotion) return;
      if (hero && title && intro && glow && kicker) {
        const progress = Math.min(window.scrollY / Math.max(hero.offsetHeight, 1), 1);
        animate(title, {
          rotateX: progress * 18,
          rotateY: progress * -12,
          translateY: progress * 120,
          scale: 1 - progress * 0.09,
          duration: 220,
          ease: "outQuad",
        });
        animate(glow, {
          translateY: progress * -52,
          opacity: 1 - progress * 0.52,
          duration: 220,
          ease: "outQuad",
        });
        animate(intro, {
          translateY: progress * 48,
          translateX: progress * -14,
          duration: 220,
          ease: "outQuad",
        });
        animate(kicker, {
          opacity: 1 - progress * 0.42,
          translateY: progress * 20,
          duration: 220,
          ease: "outQuad",
        });
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const fx = cursorFxRef.current;
    if (!fx) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onMove = (event: MouseEvent) => {
      const x = event.clientX;
      const y = event.clientY;
      animate(fx, {
        left: x,
        top: y,
        duration: 240,
        ease: "outQuad",
      });
    };

    const onEnter = () => {
      animate(fx, { opacity: 0.55, scale: 1, duration: 240, ease: "outQuad" });
    };
    const onLeave = () => {
      animate(fx, { opacity: 0, scale: 0.6, duration: 240, ease: "outQuad" });
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseenter", onEnter);
    window.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseenter", onEnter);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  useEffect(() => {
    const root = pageRootRef.current;
    const tone = sectionToneRef.current;
    const flash = sceneFlashRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!root || !tone) return;

    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-tone-section]"));
    if (sections.length === 0) return;

    const palettes = [
      "radial-gradient(ellipse at 50% 20%, rgba(0,229,255,0.14) 0%, rgba(3,3,20,0.2) 60%, transparent 80%)",
      "radial-gradient(ellipse at 20% 30%, rgba(255,0,170,0.14) 0%, rgba(3,3,20,0.2) 60%, transparent 80%)",
      "radial-gradient(ellipse at 80% 30%, rgba(123,0,255,0.16) 0%, rgba(3,3,20,0.2) 60%, transparent 80%)",
      "radial-gradient(ellipse at 45% 55%, rgba(0,229,255,0.12) 0%, rgba(255,0,170,0.1) 50%, transparent 80%)",
    ];

    const applyPalette = (idx: number) => {
      tone.style.background = palettes[idx % palettes.length];
      animate(tone, {
        opacity: [0.35, 0.75],
        duration: 600,
        ease: "outQuad",
      });
      if (flash && !reduceMotion) {
        animate(flash, {
          opacity: [0, 0.2, 0],
          duration: 260,
          ease: "outExpo",
        });
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = sections.indexOf(entry.target as HTMLElement);
          if (index >= 0) applyPalette(index);
        }
      },
      { threshold: 0.45 }
    );

    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = Array.from(
      document.querySelectorAll<HTMLElement>("[data-tilt-card]")
    );
    if (cards.length === 0) return;

    const detach: Array<() => void> = [];
    for (const card of cards) {
      const onMove = (event: MouseEvent) => {
        const rect = card.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = (event.clientX - cx) / (rect.width / 2);
        const dy = (event.clientY - cy) / (rect.height / 2);
        animate(card, {
          rotateY: dx * 8,
          rotateX: dy * -8,
          scale: 1.02,
          duration: 220,
          ease: "outQuad",
        });
      };
      const onLeave = () => {
        animate(card, {
          rotateY: 0,
          rotateX: 0,
          scale: 1,
          duration: 300,
          ease: "outExpo",
        });
      };
      card.style.transformStyle = "preserve-3d";
      card.addEventListener("mousemove", onMove);
      card.addEventListener("mouseleave", onLeave);
      detach.push(() => {
        card.removeEventListener("mousemove", onMove);
        card.removeEventListener("mouseleave", onLeave);
      });
    }

    return () => {
      for (const cleanup of detach) cleanup();
    };
  }, [previewEvents]);

  useEffect(() => {
    const layer = ambientLayerRef.current;
    if (!layer) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const nodes = layer.querySelectorAll("[data-ambient]");
    if (nodes.length === 0) return;

    const animations = Array.from(nodes).map((node, i) =>
      animate(node, {
        translateX: [0, i % 2 === 0 ? 40 : -40, 0],
        translateY: [0, i % 2 === 0 ? -30 : 30, 0],
        rotateZ: [0, i % 2 === 0 ? 12 : -12, 0],
        opacity: [0.18, 0.42, 0.18],
        duration: 7000 + i * 1200,
        delay: i * 150,
        loop: true,
        ease: "inOutSine",
      })
    );

    return () => {
      for (const anim of animations) anim.pause();
    };
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    const title = titleRef.current;
    const intro = introTextRef.current;
    const glow = heroGlowRef.current;
    const artifacts = artifactWrapRef.current?.querySelectorAll("[data-artifact]");
    if (!hero || !title || !intro || !glow || !artifacts || artifacts.length === 0) return;

    const scroll3dTl = createTimeline({ autoplay: false });
    scroll3dTl.add(title, {
      translateY: [0, 170],
      rotateX: [0, 22],
      rotateY: [0, -16],
      scale: [1, 0.86],
      opacity: [1, 0.28],
      duration: 1000,
    });
    scroll3dTl.add(
      intro,
      {
        translateY: [0, 90],
        translateX: [0, -24],
        rotateZ: [0, -6],
        opacity: [1, 0.2],
        duration: 1000,
      },
      0
    );
    scroll3dTl.add(
      glow,
      {
        scale: [1, 1.22],
        translateY: [0, -80],
        opacity: [1, 0.18],
        duration: 1000,
      },
      0
    );
    scroll3dTl.add(
      artifacts,
      {
        translateY: (_: unknown, i: number) => [0, i % 2 === 0 ? -140 : 120],
        translateX: (_: unknown, i: number) => [0, i % 2 === 0 ? 60 : -60],
        rotateZ: (_: unknown, i: number) => [0, i % 2 === 0 ? -28 : 28],
        scale: [0.85, 1.15],
        opacity: [0.08, 0.55, 0.06],
        duration: 1000,
        delay: stagger(50),
      },
      0
    );

    let ticking = false;
    const syncTimeline = () => {
      ticking = false;
      const progress = Math.min(window.scrollY / Math.max(hero.offsetHeight, 1), 1);
      scroll3dTl.seek(scroll3dTl.duration * progress);
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(syncTimeline);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const title = titleRef.current;
    const intro = introTextRef.current;
    const socials = socialsRef.current;
    const cta = ctaCircleRef.current;
    const hint = scrollHintRef.current;
    const arrow = arrowRef.current;
    if (!title || !intro || !socials || !cta || !hint || !arrow) return;

    const tl = createTimeline();
    tl.add(title, { opacity: [0, 1], translateY: [-40, 0], duration: 1000 }, 200);
    tl.add(intro, { opacity: [0, 1], translateX: [-20, 0], duration: 700 }, 600);
    tl.add(socials, { opacity: [0, 1], translateY: [10, 0], duration: 500 }, 800);
    tl.add(cta, { opacity: [0, 1], scale: [0.7, 1], duration: 600, ease: "outBack(1.4)" }, 900);
    tl.add(hint, { opacity: [0, 1], duration: 500 }, 1100);

    const arrowAnim = animate(arrow, {
      translateY: [0, 6, 0],
      duration: 1400,
      loop: true,
      ease: "inOutSine",
    });

    let glitchTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleGlitch = () => {
      const delay = 3000 + Math.random() * 5000;
      glitchTimer = setTimeout(() => {
        if (!titleRef.current) return;
        animate(titleRef.current, {
          translateX: [0, -3, 3, -2, 2, 0],
          skewX: [0, -1, 1, 0],
          duration: 250,
          ease: "linear",
          onComplete: scheduleGlitch,
        });
      }, delay);
    };
    scheduleGlitch();

    return () => {
      arrowAnim.pause();
      if (glitchTimer) clearTimeout(glitchTimer);
    };
  }, []);

  useEffect(() => {
    const cols = [col1Ref.current, col2Ref.current, col3Ref.current].filter(Boolean);
    const section = col1Ref.current?.parentElement;
    if (!section || cols.length === 0) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          animate(cols as Element[], {
            opacity: [0, 1],
            translateY: [32, 0],
            duration: 700,
            delay: stagger(120),
            ease: "outExpo",
          });
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const statement = statementRef.current;
    const image = imageRef.current;
    if (!statement || !image) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const tl = createTimeline();
          tl.add(statement, { opacity: [0, 1], translateX: [-40, 0], duration: 800 }, 0);
          tl.add(image, { opacity: [0, 1], translateX: [40, 0], duration: 800 }, 100);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(statement);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const phrase = phraseRef.current;
    if (!phrase) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          animate(phrase, {
            opacity: [0, 1],
            translateY: [60, 0],
            duration: 1000,
            ease: "outExpo",
          });
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(phrase);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const section = eventsPreviewRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const cards = section.querySelectorAll("[data-preview-card]");
          animate(cards, {
            opacity: [0, 1],
            translateY: [40, 0],
            scale: [0.96, 1],
            duration: 700,
            delay: stagger(100),
            ease: "outExpo",
          });
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [previewEvents]);

  useEffect(() => {
    const strip = trustStripRef.current;
    if (!strip) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const items = strip.querySelectorAll("[data-trust-item]");
          animate(items, {
            opacity: [0, 1],
            translateY: [18, 0],
            duration: 500,
            delay: stagger(90),
            ease: "outQuad",
          });
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(strip);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const revealItems = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]")
    );
    if (revealItems.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const target = entry.target as HTMLElement;
          animate(target, {
            opacity: [0, 1],
            translateY: [26, 0],
            filter: ["blur(6px)", "blur(0px)"],
            duration: 800,
            ease: "outExpo",
          });
          observer.unobserve(target);
        }
      },
      { threshold: 0.15 }
    );

    for (const item of revealItems) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  return (
    <main ref={pageRootRef} className="relative min-h-screen">
      {showIntro && (
        <div className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center bg-[#030314]">
          <div className="absolute inset-0 opacity-80" style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,229,255,0.08) 3px, rgba(0,229,255,0.08) 4px)" }} />
          <div className="text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.35em] text-[#00e5ffad]">
              Initializing underground signal
            </p>
            <h2
              className="mt-4 text-5xl font-black uppercase text-white sm:text-7xl"
              style={{ fontFamily: "var(--font-orbitron)", textShadow: "0 0 32px rgba(0,229,255,0.5)" }}
            >
              TECHNOAPP
            </h2>
          </div>
        </div>
      )}
      <div
        ref={sceneFlashRef}
        className="pointer-events-none fixed inset-0 z-[4]"
        style={{
          opacity: 0,
          background:
            "radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0.25) 0%, rgba(255,0,170,0.14) 32%, transparent 62%)",
        }}
      />
      <div
        ref={sectionToneRef}
        className="pointer-events-none fixed inset-0 z-[2] transition-opacity duration-500"
        style={{
          opacity: 0.55,
          background:
            "radial-gradient(ellipse at 50% 20%, rgba(0,229,255,0.14) 0%, rgba(3,3,20,0.2) 60%, transparent 80%)",
        }}
      />
      <div
        ref={cursorFxRef}
        className="pointer-events-none fixed z-[3] h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
        style={{
          opacity: 0,
          left: 0,
          top: 0,
          background:
            "radial-gradient(circle, rgba(0,229,255,0.38) 0%, rgba(123,0,255,0.28) 44%, rgba(255,0,170,0.12) 72%, transparent 100%)",
        }}
      />
      <div className="pointer-events-none fixed top-0 right-0 left-0 z-[60] h-[2px] origin-left bg-transparent">
        <div
          ref={scrollProgressRef}
          className="h-full origin-left"
          style={{
            transform: "scaleX(0)",
            background:
              "linear-gradient(90deg, #00e5ff 0%, #7b00ff 55%, #ff00aa 100%)",
            boxShadow: "0 0 14px rgba(0,229,255,0.65)",
          }}
        />
      </div>
      <div
        ref={ambientLayerRef}
        className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
      >
        <div
          data-ambient
          className="absolute top-[12%] left-[8%] h-44 w-44 rounded-full blur-3xl"
          style={{ background: "rgba(0,229,255,0.22)" }}
        />
        <div
          data-ambient
          className="absolute top-[30%] right-[9%] h-56 w-56 rounded-full blur-3xl"
          style={{ background: "rgba(255,0,170,0.18)" }}
        />
        <div
          data-ambient
          className="absolute bottom-[14%] left-[40%] h-64 w-64 rounded-full blur-3xl"
          style={{ background: "rgba(123,0,255,0.2)" }}
        />
      </div>
      <section
        data-tone-section
        ref={heroRef}
        className="relative min-h-[92svh] overflow-hidden md:h-screen"
        style={{ perspective: "1200px" }}
      >
        <div className="absolute inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 80% 60% at 50% 30%, rgba(123,0,255,0.35) 0%, rgba(255,0,170,0.15) 40%, #030314 75%)",
            }}
          />
          <div
            ref={heroGlowRef}
            className="pointer-events-none absolute -top-10 left-1/2 h-[38vh] w-[38vh] -translate-x-1/2 rounded-full blur-3xl"
            style={{
              background: "radial-gradient(circle, rgba(0,229,255,0.28) 0%, rgba(123,0,255,0.14) 45%, transparent 80%)",
            }}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.08) 3px, rgba(0,0,0,0.08) 4px)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 100% 100% at 50% 50%, transparent 40%, rgba(3,3,20,0.85) 100%)",
            }}
          />
        </div>

        <div ref={artifactWrapRef} className="pointer-events-none absolute inset-0 hidden md:block">
          <div
            data-artifact
            className="absolute top-[16%] left-[12%] h-28 w-28 rounded-full border"
            style={{
              borderColor: "rgba(0,229,255,0.35)",
              boxShadow: "0 0 35px rgba(0,229,255,0.24)",
              background: "radial-gradient(circle, rgba(0,229,255,0.14) 0%, transparent 72%)",
              opacity: 0.08,
            }}
          />
          <div
            data-artifact
            className="absolute top-[24%] right-[13%] h-20 w-40 border"
            style={{
              borderColor: "rgba(255,0,170,0.28)",
              clipPath: "polygon(12% 0%, 100% 0%, 88% 100%, 0% 100%)",
              background: "linear-gradient(90deg, rgba(255,0,170,0.16), transparent)",
              boxShadow: "0 0 28px rgba(255,0,170,0.2)",
              opacity: 0.08,
            }}
          />
          <div
            data-artifact
            className="absolute bottom-[23%] left-[20%] h-px w-56"
            style={{
              background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.65), transparent)",
              boxShadow: "0 0 18px rgba(0,229,255,0.38)",
              opacity: 0.08,
            }}
          />
          <div
            data-artifact
            className="absolute right-[18%] bottom-[20%] h-28 w-28"
            style={{
              border: "1px solid rgba(123,0,255,0.35)",
              transform: "rotate(45deg)",
              boxShadow: "0 0 24px rgba(123,0,255,0.32)",
              opacity: 0.08,
            }}
          />
          <div
            data-artifact
            className="absolute top-[49%] left-[52%] h-16 w-16 -translate-x-1/2 rounded-full"
            style={{
              border: "1px dashed rgba(255,255,255,0.22)",
              boxShadow: "0 0 16px rgba(255,255,255,0.2)",
              opacity: 0.08,
            }}
          />
          <div
            data-artifact
            className="absolute top-[44%] left-[26%] h-8 w-64"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(255,0,170,0.42), transparent)",
              filter: "blur(0.5px)",
              opacity: 0.06,
              transform: "rotate(-8deg)",
            }}
          />
          <div
            data-artifact
            className="absolute top-[58%] right-[21%] h-10 w-56"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(0,229,255,0.42), transparent)",
              opacity: 0.06,
              transform: "rotate(12deg)",
            }}
          />
        </div>

        <div className="hidden md:block">{verticalGrid([20, 38, 62, 80])}</div>

        <div ref={introTextRef} className="absolute left-6 top-1/3 hidden max-w-[140px] md:block" style={{ opacity: 0 }}>
          <p className="font-mono text-[11px] leading-5 text-[#00e5ff55]">
            <span className="text-3xl leading-none font-black text-[#00e5ff]" style={{ fontFamily: "var(--font-orbitron)" }}>
              D
            </span>
            onde el underground
            <br />
            de Praga cobra
            <br />
            vida cada noche.
          </p>
        </div>

        <div ref={socialsRef} className="absolute bottom-32 left-6 hidden flex-col gap-3 md:flex" style={{ opacity: 0 }}>
          {["RA", "IG", "TW"].map((s) => (
            <span key={s} className="cursor-default font-mono text-[10px] text-[#00e5ff33] transition-colors hover:text-[#00e5ff]">
              {s}
            </span>
          ))}
        </div>

        <div className="absolute inset-0 flex flex-col items-center justify-center px-4 py-10 sm:py-0">
          <p
            ref={heroKickerRef}
            className="mb-4 rounded-full border px-4 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-[#00e5ff]"
            style={{
              borderColor: "rgba(0,229,255,0.24)",
              background: "rgba(8,8,31,0.5)",
            }}
          >
            Prague Rave Signal · Live Pulse
          </p>
          <h1
            ref={titleRef}
            className="select-none text-center font-black leading-none tracking-[-0.04em] uppercase"
            style={{
              fontFamily: "var(--font-orbitron)",
              fontSize: "clamp(2.8rem, 18vw, 14rem)",
              color: "white",
              textShadow: "0 0 80px rgba(0,229,255,0.3), 0 0 160px rgba(123,0,255,0.2)",
              opacity: 0,
            }}
          >
            TECHNO
            <br />
            <span style={{ color: "#00e5ff", textShadow: "0 0 40px #00e5ff, 0 0 80px rgba(0,229,255,0.5)" }}>APP</span>
          </h1>

          <p
            data-reveal
            className="mt-5 max-w-2xl text-center font-mono text-xs uppercase tracking-[0.18em] text-[#d6f8ffb3] sm:text-sm"
            style={{ opacity: 0 }}
          >
            ENTRA EN LA ESCENA ANTES QUE EL RESTO. EVENTOS CURADOS, SALAS TOP Y NOCHE
            REAL EN PRAGA EN UN SOLO FLUJO.
          </p>

          <div ref={ctaCircleRef} className="relative mt-7 flex max-w-md flex-wrap items-center justify-center gap-3 sm:mt-8 sm:max-w-none sm:gap-4" style={{ opacity: 0 }}>
            <Link href="/events" className="cyber-btn cyber-btn-primary px-10 py-3 text-sm">
              Explorar Eventos
            </Link>
            <Link href="/login" className="cyber-btn px-7 py-3 text-sm">
              Crear Cuenta
            </Link>
            <div
              className="hidden h-24 w-24 flex-col items-center justify-center rounded-full border sm:flex"
              style={{
                background: "rgba(255,255,255,0.95)",
                borderColor: "rgba(0,229,255,0.3)",
                boxShadow: "0 0 40px rgba(0,229,255,0.3), 0 0 80px rgba(123,0,255,0.2)",
              }}
            >
              <span className="text-[10px] font-bold text-[#030314]" style={{ fontFamily: "var(--font-orbitron)" }}>
                Drop
              </span>
              <span className="text-lg leading-tight font-black text-[#030314]" style={{ fontFamily: "var(--font-orbitron)" }}>
                Ready
              </span>
            </div>
          </div>

          <div
            data-reveal
            className="mt-6 flex max-w-md flex-wrap items-center justify-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-[#00e5ff88] sm:max-w-none"
            style={{ opacity: 0 }}
          >
            <span className="hud-badge hud-badge-cyan">Eventos curados</span>
            <span className="hud-badge hud-badge-magenta">Alertas rapidas</span>
            <span className="hud-badge hud-badge-cyan">Comunidad local</span>
          </div>
        </div>

        <div
          ref={scrollHintRef}
          className="absolute right-6 bottom-8 hidden flex-col items-center gap-2 rounded-xl border px-4 py-3 md:flex"
          style={{
            opacity: 0,
            borderColor: "rgba(0,229,255,0.25)",
            background: "rgba(8,8,31,0.55)",
            boxShadow: "0 0 24px rgba(0,229,255,0.16)",
            backdropFilter: "blur(10px)",
          }}
        >
          <span className="font-mono text-xs uppercase tracking-[0.28em] text-[#00e5ffaa]" style={{ fontFamily: "var(--font-orbitron)" }}>
            Scroll to Explore
          </span>
          <div ref={arrowRef} className="text-2xl leading-none text-[#00e5ffcc]">
            ↓
          </div>
        </div>
      </section>

      <section
        data-tone-section
        className="relative border-t border-[#00e5ff12] border-b border-[#00e5ff12] py-6 sm:py-7"
      >
        <div ref={trustStripRef} className="mx-auto grid max-w-screen-xl grid-cols-2 gap-3 px-4 sm:gap-4 sm:px-6 md:grid-cols-4">
          {[
            { label: "Eventos publicados", value: "120+" },
            { label: "Salas monitorizadas", value: "35" },
            { label: "Actualizacion", value: "Diaria" },
            { label: "Curacion", value: "Manual + AI" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border p-4 text-center"
              style={{
                opacity: 0,
                borderColor: "rgba(0,229,255,0.12)",
                background: "linear-gradient(180deg, rgba(8,8,31,0.65), rgba(8,8,31,0.35))",
              }}
              data-trust-item
            >
              <p className="text-2xl font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                {item.value}
              </p>
              <p className="mt-1 font-mono text-[10px] tracking-[0.18em] uppercase text-[#00e5ff88]">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section data-tone-section className="relative overflow-hidden border-t border-[#00e5ff0f] py-14 sm:py-20">
        {verticalGrid([33, 66])}
        <div className="mx-auto max-w-screen-xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-0 divide-y divide-[#00e5ff0f] md:grid-cols-3 md:divide-y-0 md:divide-x">
            <div
              ref={col1Ref}
              className="py-10 md:px-10 md:py-0"
              style={{ opacity: 0 }}
            >
              <h2 className="font-black leading-tight uppercase" style={{ fontFamily: "var(--font-orbitron)", fontSize: "clamp(2rem, 4vw, 3rem)" }}>
                <span
                  style={{
                    fontSize: "5rem",
                    lineHeight: 0.8,
                    color: "#00e5ff",
                    textShadow: "0 0 30px rgba(0,229,255,0.6)",
                    display: "block",
                  }}
                >
                  P
                </span>
                raga
                <br />
                Underground
              </h2>
            </div>

            <div
              ref={col2Ref}
              className="py-10 md:px-10 md:py-0"
              style={{ opacity: 0 }}
            >
              <p className="text-sm leading-7 text-[#ffffff66]">
                <span className="mr-2 float-left text-5xl leading-none font-black text-[#ff00aa]" style={{ fontFamily: "var(--font-orbitron)" }}>
                  E
                </span>
                ncontramos los mejores eventos de techno en Praga, clasificados por estilo y sala, para que nunca te pierdas una noche que recuerde.
              </p>
            </div>

            <div
              ref={col3Ref}
              className="flex flex-col justify-between py-10 md:px-10 md:py-0"
              style={{ opacity: 0 }}
            >
              <p className="text-xl leading-tight font-black text-white" style={{ fontFamily: "var(--font-orbitron)" }}>
                Se parte de
                <br />
                algo grande
              </p>
              <div className="mt-6 flex items-center gap-3">
                <Link
                  href="/login"
                  className="flex items-center gap-2 rounded-full px-5 py-2.5 text-[11px] font-bold tracking-[0.15em] uppercase transition-all"
                  style={{
                    fontFamily: "var(--font-orbitron)",
                    background: "rgba(8,8,31,0.9)",
                    border: "1px solid rgba(0,229,255,0.25)",
                    color: "#00e5ff",
                  }}
                >
                  Entrar
                </Link>
                <div className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: "#00e5ff", boxShadow: "0 0 20px rgba(0,229,255,0.5)" }}>
                  <ArrowRight className="h-4 w-4 text-[#030314]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section data-tone-section className="relative overflow-hidden border-t border-[#00e5ff0f] py-16 sm:py-24">
        <div className="mx-auto max-w-screen-xl px-4 sm:px-6">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <div ref={statementRef} style={{ opacity: 0 }}>
              <span className="font-mono text-[11px] tracking-[0.3em] text-[#00e5ff33]">01</span>
              <h2
                className="mt-4 font-black leading-[0.9] tracking-[-0.03em] uppercase"
                style={{ fontFamily: "var(--font-orbitron)", fontSize: "clamp(2.5rem, 6vw, 5rem)", color: "white" }}
              >
                NO SOLO
                <br />
                <span style={{ color: "#ff00aa", textShadow: "0 0 30px rgba(255,0,170,0.5)" }}>UN LISTADO</span>
                <br />
                DE EVENTOS
              </h2>
              <div className="mt-6 h-px w-24" style={{ background: "linear-gradient(90deg, #ff00aa, transparent)" }} />
              <p className="mt-6 max-w-sm text-sm leading-7 text-[#ffffff55]">
                Una plataforma viva que conecta la comunidad techno de Praga. Descubre salas, sigue artistas y marca los eventos que no quieres perderte.
              </p>
              <span className="mt-8 block font-mono text-[10px] tracking-[0.3em] text-[#00e5ff33]">01</span>
            </div>

            <div
              ref={imageRef}
              className="relative h-80 overflow-hidden rounded-2xl md:h-96"
              style={{ opacity: 0 }}
            >
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(ellipse at 30% 50%, rgba(255,0,170,0.4) 0%, rgba(123,0,255,0.6) 50%, #030314 100%)",
                }}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.1) 3px, rgba(0,0,0,0.1) 4px)",
                }}
              />
              <div className="absolute bottom-6 left-6">
                <span className="hud-badge hud-badge-magenta">Prague Techno</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section data-tone-section className="relative overflow-hidden border-t border-[#00e5ff0f] py-20 sm:py-32">
        <div className="absolute inset-0 opacity-20" style={{ background: "radial-gradient(ellipse at 50% 100%, rgba(0,229,255,0.3) 0%, transparent 70%)" }} />
        <div ref={phraseRef} className="mx-auto max-w-screen-xl px-4 sm:px-6" style={{ opacity: 0 }}>
          <h2
            className="font-black leading-[0.85] tracking-[-0.04em] uppercase"
            style={{ fontFamily: "var(--font-orbitron)", fontSize: "clamp(3rem, 9vw, 9rem)", color: "white" }}
          >
            <span style={{ color: "#00e5ff", fontSize: "1.3em", lineHeight: 0.8 }}>L</span>a musica
            <br />
            no tiene
            <br />
            <span style={{ WebkitTextStroke: "1px rgba(0,229,255,0.4)", color: "transparent" }}>fronteras.</span>
          </h2>
        </div>
      </section>

      <section data-tone-section className="relative border-t border-[#00e5ff0f] py-14 sm:py-20">
        <div className="mx-auto max-w-screen-xl px-4 sm:px-6">
          <div
            data-reveal
            className="mb-8 flex flex-col items-start justify-between gap-4 sm:mb-12 sm:flex-row sm:items-end"
            style={{ opacity: 0 }}
          >
            <div>
              <span className="font-mono text-[11px] tracking-[0.3em] text-[#00e5ff33]">02</span>
              <h2 className="mt-2 text-3xl font-black uppercase" style={{ fontFamily: "var(--font-orbitron)" }}>
                Proximos
                <br />
                <span className="text-[#ff00aa]">Eventos</span>
              </h2>
            </div>
            <Link href="/events" className="cyber-btn">
              Ver todos →
            </Link>
          </div>

          {hasQuotaFallback && (
            <p
              data-reveal
              className="mb-6 rounded-xl border border-[#ff00aa55] bg-[#ff00aa1a] px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] text-[#ff77cf]"
              style={{ opacity: 0 }}
            >
              Modo degradado: cuota de Firestore excedida. Mostrando datos parciales.
            </p>
          )}

          <div ref={eventsPreviewRef} className="grid gap-4 md:grid-cols-3">
            {previewEvents.map((event, i) => (
              <Link
                key={event.id}
                href={`/events/${event.id}`}
                className="group relative block h-64 overflow-hidden rounded-2xl sm:h-72"
                style={{ opacity: 0 }}
                data-preview-card
                data-tilt-card
              >
                {event.imageUrl ? (
                  <Image src={event.imageUrl} alt={event.title} fill className="object-cover transition-transform duration-700 group-hover:scale-[1.08]" />
                ) : (
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        i % 2 === 0
                          ? "radial-gradient(ellipse at 30% 50%, rgba(255,0,170,0.5), rgba(123,0,255,0.7), #030314)"
                          : "radial-gradient(ellipse at 70% 30%, rgba(0,229,255,0.4), rgba(123,0,255,0.6), #030314)",
                    }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#030314] via-[#030314aa] to-transparent" />
                <div
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,229,255,0.03) 3px, rgba(0,229,255,0.03) 4px)",
                  }}
                />
                <div className="absolute right-0 bottom-0 left-0 p-5">
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {(event.aiTechnoStyles ?? []).slice(0, 2).map((styleName) => (
                      <EventStyleBadge key={`${event.id}-${styleName}`} style={styleName} />
                    ))}
                  </div>
                  <h3 className="truncate text-sm leading-tight font-black text-white uppercase" style={{ fontFamily: "var(--font-orbitron)" }}>
                    {event.title}
                  </h3>
                  <p className="mt-1 font-mono text-[10px] text-[#00e5ff66]">{event.venue}</p>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <Link href="/events" className="cyber-btn cyber-btn-primary px-10 py-3 text-sm">
              Entrar al Radar Completo
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#00e5ff0f] py-10">
        <div
          data-reveal
          className="mx-auto flex max-w-screen-xl flex-col items-start justify-between gap-2 px-4 sm:flex-row sm:items-center sm:gap-0 sm:px-6"
          style={{ opacity: 0 }}
        >
          <span className="text-sm font-black text-[#00e5ff33]" style={{ fontFamily: "var(--font-orbitron)" }}>
            TECHNOAPP
          </span>
          <span className="font-mono text-[10px] tracking-[0.2em] text-[#ffffff22]">PRAGUE UNDERGROUND © 2025</span>
        </div>
      </footer>
    </main>
  );
}
