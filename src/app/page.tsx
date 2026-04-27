import Link from "next/link";

export default function Home() {
  return (
    <main className="techno-grid mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center gap-8 px-5 py-10 sm:px-8 lg:px-12">
      <section className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-7">
          <p className="w-fit rounded-full border border-cyan-300/40 bg-cyan-300/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.45em] text-cyan-200">
            Prague underground radar
          </p>
          <div className="space-y-4">
            <h1 className="max-w-4xl text-5xl font-black uppercase leading-none tracking-[-0.08em] sm:text-7xl lg:text-8xl">
              Techno nights
              <span className="neon-text block">in Prague</span>
            </h1>
            <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Eventos RA, estilos generados por IA y senales sociales para saber
              donde se esta moviendo la pista.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/events"
              className="rounded-full bg-primary px-6 py-3 text-center text-sm font-bold uppercase tracking-[0.25em] text-primary-foreground shadow-[0_0_28px_oklch(0.78_0.22_329_/_45%)] transition hover:scale-[1.02]"
            >
              Ver eventos
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-cyan-300/40 bg-cyan-300/10 px-6 py-3 text-center text-sm font-bold uppercase tracking-[0.25em] text-cyan-100 transition hover:bg-cyan-300/20"
            >
              Entrar
            </Link>
          </div>
        </div>

        <div className="neon-panel rounded-[2rem] p-5 sm:p-7">
          <div className="rounded-[1.5rem] border border-fuchsia-300/25 bg-black/30 p-5">
            <p className="text-xs uppercase tracking-[0.4em] text-fuchsia-200">
              Live stack
            </p>
            <div className="mt-6 grid gap-3">
              {["Firestore feed", "AI techno style", "Me interesa", "RA tickets"].map(
                (item, index) => (
                  <div
                    key={item}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                  >
                    <span className="text-sm font-semibold">{item}</span>
                    <span className="font-mono text-xs text-cyan-200">
                      0{index + 1}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
