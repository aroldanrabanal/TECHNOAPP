"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Heart } from "lucide-react";

import type { EventItem } from "@/lib/types";
import { EventStyleBadge } from "@/components/event-style-badge";
import { hoverLift, hoverReset } from "@/lib/animations";
import { STYLE_DESCRIPTIONS } from "@/lib/ai/classify-techno-style";
import { useEventInterest } from "@/hooks/use-event-interest";
import { useSoftLoginGate } from "@/hooks/use-soft-login-gate";

interface EventCardProps {
  event: EventItem;
  useMockSource?: boolean;
}

function getStyleDescription(style: string): string {
  if (style in STYLE_DESCRIPTIONS) {
    return STYLE_DESCRIPTIONS[style as keyof typeof STYLE_DESCRIPTIONS];
  }

  return "Subestilo techno con personalidad propia en ritmo, textura y energia.";
}

export function EventCard({ event, useMockSource = false }: EventCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const frameRef = useRef<number | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const supportsPointerMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      !window.matchMedia("(pointer: coarse)").matches,
    []
  );
  const { guardAction } = useSoftLoginGate();
  const { user, interested, going, interestedCount, goingCount, isSaving, setAttendance } = useEventInterest({
    eventId: event.id,
    initialInterestedCount: event.interestedCount ?? 0,
    initialRaInterestedCount: event.raInterestedCount ?? 0,
    initialGoingCount: event.goingCount ?? 0,
    useMockSource,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setIsReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => {
      media.removeEventListener("change", update);
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const eventDate = new Date(event.date);
  const formattedDate = Number.isNaN(eventDate.getTime())
    ? event.date
    : eventDate.toLocaleDateString("es-ES", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        timeZone: "Europe/Prague",
      });
  const styles = event.aiTechnoStyles ?? [];
  const primaryStyle = styles[0];
  const overflowStyles = Math.max(styles.length - 1, 0);

  const handleMouseEnter = () => {
    const el = cardRef.current;
    if (!el) return;
    if (!isReducedMotion) {
      hoverLift(el);
    }
  };

  const handleMouseLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    el.style.setProperty("--card-tilt-x", "0deg");
    el.style.setProperty("--card-tilt-y", "0deg");
    el.style.setProperty("--card-glare-x", "50%");
    el.style.setProperty("--card-glare-y", "50%");
    el.style.setProperty("--card-glare-o", "0");
    hoverReset(el);
  };

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el || isReducedMotion || !supportsPointerMotion || isFlipped) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const tiltY = (px - 0.5) * 16;
    const tiltX = (0.5 - py) * 14;

    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
    }
    frameRef.current = requestAnimationFrame(() => {
      el.style.setProperty("--card-tilt-x", `${tiltX.toFixed(2)}deg`);
      el.style.setProperty("--card-tilt-y", `${tiltY.toFixed(2)}deg`);
      el.style.setProperty("--card-glare-x", `${(px * 100).toFixed(2)}%`);
      el.style.setProperty("--card-glare-y", `${(py * 100).toFixed(2)}%`);
      el.style.setProperty("--card-glare-o", "0.9");
    });
  };

  const handleCardClick = (event: MouseEvent<HTMLElement>) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (target.closest("a,button")) return;
    setIsFlipped((current) => !current);
  };

  const handleAttendanceClick = async (
    clickEvent: MouseEvent<HTMLButtonElement>,
    targetStatus: "interested" | "going"
  ) => {
    clickEvent.stopPropagation();
    const currentStatus = going ? "going" : interested ? "interested" : null;
    const nextStatus = user && currentStatus === targetStatus ? null : targetStatus;
    await guardAction(
      async () => {
        await setAttendance(nextStatus);
      },
      { key: "event-interest", payload: { eventId: event.id } }
    );
  };

  return (
    <article
      ref={cardRef}
      className="events-page-card neon-panel corner-accent card-glow-border group cursor-pointer rounded-[1.75rem] p-5"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      onClick={handleCardClick}
      style={{
        transform:
          "perspective(1200px) rotateX(var(--card-tilt-x, 0deg)) rotateY(var(--card-tilt-y, 0deg))",
        transformStyle: "preserve-3d",
        transition:
          "box-shadow 260ms ease, border-color 260ms ease, transform 220ms ease",
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[1.75rem] opacity-[var(--card-glare-o,0)]"
        style={{
          background:
            "radial-gradient(circle at var(--card-glare-x,50%) var(--card-glare-y,50%), rgba(255,255,255,0.22) 0%, rgba(0,229,255,0.12) 25%, transparent 60%)",
          transition: "opacity 200ms ease",
        }}
      />
      <div className="relative min-h-[28rem] sm:min-h-[30rem]" style={{ transformStyle: "preserve-3d" }}>
        <div
          className="absolute inset-0 flex h-full flex-col"
          style={{
            backfaceVisibility: "hidden",
            transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
            transition: "transform 520ms cubic-bezier(0.2, 0.7, 0.2, 1)",
          }}
        >
          <div className="relative mb-4 h-40 overflow-hidden rounded-2xl border border-[#00e5ff15] bg-[#040416] sm:h-44">
            {!imgLoaded && <div className="skeleton absolute inset-0 bg-[#0d0d30]" />}
            {event.imageUrl ? (
              <Image
                src={event.imageUrl}
                alt={event.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
                className={`object-cover transition-all duration-500 group-hover:scale-[1.06] ${
                  imgLoaded ? "opacity-100" : "opacity-0"
                }`}
                loading="lazy"
                onLoad={() => setImgLoaded(true)}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.2em] text-[#00e5ff66]">
                No image
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030314cc] via-transparent to-transparent" />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,229,255,0.02) 3px, rgba(0,229,255,0.02) 4px)",
              }}
            />
            <div className="absolute left-3 top-3">
              <span className="hud-badge hud-badge-cyan">{formattedDate}</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0 space-y-1">
              <h2
                className="truncate text-lg leading-tight font-black tracking-[-0.04em] text-white uppercase sm:text-xl"
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                {event.title}
              </h2>
              <p
                className="font-mono text-xs uppercase tracking-[0.18em]"
                style={{ color: "#00e5ff99" }}
              >
                {event.venue || "Venue TBA"}
              </p>
            </div>
            <div className="flex min-w-0 flex-col items-start gap-2 sm:min-w-[9rem] sm:items-end">
              <div className="flex flex-wrap justify-start gap-1.5 sm:justify-end">
                {styles.length === 0 ? (
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#00e5ff8f]">
                    Sin estilo
                  </span>
                ) : (
                  <>
                    <EventStyleBadge style={primaryStyle} />
                    {overflowStyles > 0 && (
                      <span className="hud-badge hud-badge-cyan">+{overflowStyles}</span>
                    )}
                  </>
                )}
              </div>
              <span className="hud-badge hud-badge-magenta">
                <span className="inline-block h-1 w-1 animate-pulse rounded-full bg-[#ff00aa]" />
                {interestedCount} interesados
              </span>
              <span className="hud-badge hud-badge-cyan">{goingCount} van</span>
            </div>
          </div>

          <div className="flex-1">
            <p className="mt-4 line-clamp-3 text-sm leading-6 text-[#ffffff66]">{event.description}</p>
            <div className="mt-4 flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#00e5ff7f]">
                click para ver mas
              </span>
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  className={`cyber-btn px-3 py-1.5 text-[10px] ${going ? "cyber-btn-primary" : ""}`}
                  onClick={(e) => void handleAttendanceClick(e, "going")}
                  disabled={isSaving}
                >
                  Voy
                </button>
                <button
                  type="button"
                  className={`cyber-btn px-3 py-1.5 text-[10px] ${interested ? "cyber-btn-primary" : ""}`}
                  onClick={(e) => void handleAttendanceClick(e, "interested")}
                  disabled={isSaving}
                >
                  <Heart className={`h-3.5 w-3.5 ${interested ? "fill-current" : ""}`} aria-hidden="true" />
                  Me interesa
                </button>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-2.5 sm:mt-auto sm:flex-row">
            <Link
              href={`/events/${event.id}`}
              className="cyber-btn flex-1 text-center"
              style={{ clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)" }}
            >
              Ver detalle
            </Link>
            <a
              href={event.raLink}
              target="_blank"
              rel="noreferrer"
              className="cyber-btn cyber-btn-primary flex-1 text-center"
              style={{ clipPath: "polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)" }}
            >
              Comprar entradas
            </a>
          </div>
        </div>

        <div
          className="absolute inset-0 flex flex-col rounded-[1.25rem] border border-[#00e5ff2b] bg-[#050518f4] p-5"
          style={{
            backfaceVisibility: "hidden",
            transform: isFlipped ? "rotateY(0deg)" : "rotateY(-180deg)",
            transition: "transform 520ms cubic-bezier(0.2, 0.7, 0.2, 1)",
          }}
        >
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3
                  className="truncate text-xl leading-tight font-black tracking-[-0.04em] text-white uppercase"
                  style={{ fontFamily: "var(--font-orbitron)" }}
                >
                  {event.title}
                </h3>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#00e5ff92]">
                  backstage details
                </p>
              </div>
              <span className="hud-badge hud-badge-cyan">{formattedDate}</span>
            </div>
            <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ff00aaaf]">
                  djs
                </p>
                {event.djs.length > 0 ? (
                  <ul className="mt-2 space-y-1.5">
                    {event.djs.slice(0, 6).map((dj) => (
                      <li key={dj} className="font-mono text-xs uppercase tracking-[0.14em] text-[#eafcffc7]">
                        · {dj}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 font-mono text-xs uppercase tracking-[0.14em] text-[#ffffff66]">
                    Lineup pendiente
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-3 rounded-xl border border-[#00e5ff1f] bg-[#0303148f] p-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ffab]">
                  estilos detectados
                </p>
                {styles.length > 0 ? (
                  <ul className="space-y-2.5">
                    {styles.map((style) => {
                      return (
                        <li
                          key={style}
                          className="rounded-lg border border-[#00e5ff20] bg-[#07102a80] px-3 py-2"
                        >
                          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#e9f9ffdb]">
                            {style}
                          </p>
                          <p className="mt-1 text-xs leading-5 text-[#c9daf9b8]">
                            {getStyleDescription(style)}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-xs leading-5 text-[#c9daf9b8]">
                    Sin estilos detectados para este evento.
                  </p>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-[#00e5ff1f] bg-[#0303148f] p-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ffab]">
                  descripcion completa
                </p>
                <p className="mt-2 text-sm leading-6 text-[#dbeeffba]">{event.description}</p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff85]">
              click para volver
            </span>
            <div className="flex w-full gap-2 sm:w-auto">
              <Link
                href={`/events/${event.id}`}
                className="cyber-btn flex-1 px-3 py-1.5 text-center text-[10px] sm:flex-none"
              >
                Ver detalle
              </Link>
              <a
                href={event.raLink}
                target="_blank"
                rel="noreferrer"
                className="cyber-btn cyber-btn-primary flex-1 px-3 py-1.5 text-center text-[10px] sm:flex-none"
              >
                Comprar
              </a>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
