import { animate, stagger, type AnimationParams } from "animejs";

export const CYBER_EASE = "outExpo";
export const GLITCH_EASE = "inOutQuad";

/** Fade + slide up entrance for a single element */
export function entranceUp(
  target: string | Element | Element[],
  options?: Partial<AnimationParams>
) {
  return animate(target, {
    opacity: [0, 1],
    translateY: [32, 0],
    duration: 700,
    ease: CYBER_EASE,
    ...options,
  });
}

/** Staggered entrance for a list of elements */
export function staggerEntrance(
  targets: string | Element[],
  options?: Partial<AnimationParams>
) {
  return animate(targets, {
    opacity: [0, 1],
    translateY: [40, 0],
    translateX: [-8, 0],
    duration: 650,
    delay: stagger(80, { start: 100 }),
    ease: CYBER_EASE,
    ...options,
  });
}

/** Neon glow pulse on an element */
export function neonPulse(target: string | Element, color = "#00e5ff") {
  return animate(target, {
    boxShadow: [
      `0 0 8px ${color}44, 0 0 20px ${color}22`,
      `0 0 20px ${color}88, 0 0 50px ${color}44`,
      `0 0 8px ${color}44, 0 0 20px ${color}22`,
    ],
    duration: 2200,
    ease: "inOutSine",
    loop: true,
  });
}

/** Counter animation (number counting up) */
export function countUp(
  element: Element,
  from: number,
  to: number,
  suffix = ""
) {
  const obj = { value: from };
  return animate(obj, {
    value: to,
    duration: 1400,
    ease: "outCubic",
    onUpdate: () => {
      element.textContent = Math.round(obj.value).toString() + suffix;
    },
  });
}

/** Horizontal scan line sweep (for HUD reveals) */
export function hudReveal(target: string | Element) {
  return animate(target, {
    clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"],
    opacity: [0.6, 1],
    duration: 900,
    ease: "outQuart",
  });
}

/** Glitch shake animation */
export function glitchShake(target: string | Element, iterations = 1) {
  return animate(target, {
    translateX: [0, -4, 4, -2, 2, 0],
    translateY: [0, 1, -1, 1, 0],
    duration: 320,
    ease: "linear",
    loop: iterations === -1 ? true : iterations,
  });
}

/** Fast flicker entrance (for terminal/digital effect) */
export function flickerIn(target: string | Element) {
  const keyframes = [0, 0.1, 0, 0.9, 0, 1].map((v, i) => ({
    opacity: v,
    duration: i === 5 ? 200 : 60,
  }));
  return animate(target, {
    keyframes,
    ease: "linear",
  });
}

/** Scale pop for interactive feedback */
export function scalePop(target: string | Element) {
  return animate(target, {
    scale: [1, 1.06, 0.97, 1],
    duration: 350,
    ease: "outBack",
  });
}
