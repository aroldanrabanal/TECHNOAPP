"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

const COLORS = ["#00e5ff", "#ff00aa", "#7b00ff", "#00ff41"];

function randomColor() {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

export function CyberBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);
  const particles = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function resize() {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function spawnParticle() {
      if (!canvas) return;
      const isVertical = Math.random() > 0.5;
      const color = randomColor();
      if (isVertical) {
        particles.current.push({
          x: Math.random() * canvas.width,
          y: 0,
          vx: (Math.random() - 0.5) * 0.4,
          vy: Math.random() * 1.4 + 0.6,
          size: Math.random() * 1.5 + 0.5,
          alpha: Math.random() * 0.5 + 0.2,
          color,
          life: 0,
          maxLife: Math.random() * 180 + 80,
        });
      } else {
        particles.current.push({
          x: 0,
          y: Math.random() * canvas.height,
          vx: Math.random() * 1.4 + 0.6,
          vy: (Math.random() - 0.5) * 0.4,
          size: Math.random() * 1.2 + 0.3,
          alpha: Math.random() * 0.3 + 0.1,
          color,
          life: 0,
          maxLife: Math.random() * 150 + 60,
        });
      }
    }

    let frame = 0;

    function draw() {
      if (!canvas || !ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      frame++;
      if (frame % 8 === 0 && particles.current.length < 60) {
        spawnParticle();
      }

      particles.current = particles.current.filter((p) => p.life < p.maxLife);

      for (const p of particles.current) {
        p.life++;
        p.x += p.vx;
        p.y += p.vy;

        const progress = p.life / p.maxLife;
        const fadeIn = Math.min(progress * 5, 1);
        const fadeOut = 1 - Math.max((progress - 0.7) / 0.3, 0);
        const currentAlpha = p.alpha * fadeIn * fadeOut;

        ctx.save();
        ctx.globalAlpha = currentAlpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;

        ctx.beginPath();
        const tailLen = p.vx !== 0 ? Math.abs(p.vx) * 18 : Math.abs(p.vy) * 18;
        ctx.moveTo(p.x - p.vx * tailLen, p.y - p.vy * tailLen);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.restore();
      }

      frameRef.current = requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    draw();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-0"
        aria-hidden="true"
      />
      {/* Scanline overlay */}
      <div
        className="pointer-events-none fixed inset-0 z-[1]"
        aria-hidden="true"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.06) 2px, rgba(0,0,0,0.06) 4px)",
        }}
      />
      {/* Vignette */}
      <div
        className="pointer-events-none fixed inset-0 z-[1]"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 100% 100% at 50% 50%, transparent 55%, rgba(3,3,20,0.7) 100%)",
        }}
      />
    </>
  );
}
