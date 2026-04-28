import { animate, stagger, createTimeline } from "animejs";

const prefersReduced =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ENTRADAS
export function fadeUp(el: Element | Element[], delay = 0) {
  if (prefersReduced) {
    return animate(el, { opacity: [0, 1], duration: 200, delay });
  }

  return animate(el, {
    opacity: [0, 1],
    translateY: [28, 0],
    duration: 700,
    delay,
    ease: "outExpo",
  });
}

export function staggerFadeUp(
  els: NodeListOf<Element> | Element[],
  startDelay = 0
) {
  if (prefersReduced) {
    return animate(els, { opacity: [0, 1], duration: 200 });
  }

  return animate(els, {
    opacity: [0, 1],
    translateY: [36, 0],
    scale: [0.97, 1],
    duration: 650,
    delay: stagger(80, { start: startDelay }),
    ease: "outExpo",
  });
}

export function scanReveal(el: Element, delay = 0) {
  if (prefersReduced) {
    return animate(el, { opacity: [0, 1], duration: 300, delay });
  }

  return animate(el, {
    clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"],
    opacity: [0.6, 1],
    duration: 800,
    delay,
    ease: "outQuart",
  });
}

// MICRO-INTERACCIONES
export function hoverLift(el: Element) {
  return animate(el, {
    translateY: -8,
    scale: 1.015,
    duration: 250,
    ease: "outCubic",
  });
}

export function hoverReset(el: Element) {
  return animate(el, {
    translateY: 0,
    scale: 1,
    duration: 350,
    ease: "outElastic(1, 0.5)",
  });
}

export function clickPulse(el: Element) {
  return animate(el, {
    scale: [1, 0.92, 1.06, 1],
    duration: 380,
    ease: "outElastic(1, 0.5)",
  });
}

export function glitchShake(el: Element) {
  el.classList.add("is-glitching");
  const anim = animate(el, {
    translateX: [0, -4, 4, -3, 3, -1, 1, 0],
    skewX: [0, -1.5, 1.5, -0.5, 0],
    duration: 300,
    ease: "linear",
  });

  setTimeout(() => el.classList.remove("is-glitching"), 320);
  return anim;
}

export function neonFlicker(el: Element) {
  return animate(el, {
    opacity: [1, 0.6, 1, 0.8, 1, 0.9, 1],
    duration: 200,
    ease: "linear",
  });
}

// COMPOSICIONES DE PÁGINA
export function pageEntrance(refs: {
  header?: Element | null;
  filterBar?: Element | null;
  grid?: NodeListOf<Element> | null;
}) {
  const tl = createTimeline();

  if (refs.header) {
    tl.add(
      refs.header,
      { opacity: [0, 1], translateY: [-16, 0], duration: 600 },
      0
    );
  }

  if (refs.filterBar) {
    tl.add(
      refs.filterBar,
      { opacity: [0, 1], translateX: [-12, 0], duration: 500 },
      150
    );
  }

  if (refs.grid) {
    tl.add(
      refs.grid,
      {
        opacity: [0, 1],
        translateY: [32, 0],
        scale: [0.96, 1],
        duration: 600,
        delay: stagger(70),
      },
      280
    );
  }

  return tl;
}
