import Link from "next/link";

import { GlitchText } from "@/components/glitch-text";
import { AnimatedSection, HudReveal } from "@/components/animated-section";
import { NeonDivider } from "@/components/neon-divider";

export default function Home() {
  return (
    <main className="relative min-h-screen">
      <div className="mx-auto flex w-full max-w-screen-xl flex-col px-4 sm:px-6 lg:px-8">
        <AnimatedSection className="page-enter">
          <section className="relative flex min-h-[85vh] flex-col items-center justify-center px-4 text-center">
            <span className="hud-badge hud-badge-matrix mb-6">
              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#00ff41]" />
              Prague Underground
            </span>

            <GlitchText
              as="h1"
              text="TECHNOAPP"
              loopGlitch
              className="text-6xl font-black tracking-[-0.05em] sm:text-8xl lg:text-[10rem]"
            />

            <HudReveal delay={400} className="mt-4">
              <p className="font-mono text-sm uppercase tracking-[0.3em] text-[#00e5ff88]">
                Eventos · Salas · Cultura Techno en Praga
              </p>
            </HudReveal>

            <NeonDivider className="mx-auto mt-10 max-w-lg" />

            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <Link href="/events" className="cyber-btn cyber-btn-primary px-8 py-3 text-sm">
                Ver Eventos
              </Link>
              <Link href="/login" className="cyber-btn px-8 py-3 text-sm">
                Entrar
              </Link>
            </div>

            <div className="mt-12 grid w-full max-w-5xl gap-4 sm:grid-cols-3">
              <div className="neon-panel rounded-2xl p-5 text-left">
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#00e5ff66]">
                  Eventos activos
                </p>
                <p className="data-value mt-2 text-3xl font-black">120+</p>
              </div>

              <div className="neon-panel rounded-2xl p-5 text-left">
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#00e5ff66]">
                  Salas monitorizadas
                </p>
                <p className="data-value mt-2 text-3xl font-black">35</p>
              </div>

              <div className="neon-panel rounded-2xl p-5 text-left">
                <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#00e5ff66]">
                  Proximo evento
                </p>
                <p className="mt-2 font-mono text-sm uppercase tracking-[0.2em] text-[#ff00aa]">
                  Esta semana
                </p>
              </div>
            </div>
          </section>
        </AnimatedSection>
      </div>
    </main>
  );
}
