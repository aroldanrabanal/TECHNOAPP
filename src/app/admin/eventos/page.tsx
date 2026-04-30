"use client";

import { useState } from "react";

import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { useAuth } from "@/hooks/use-auth";

interface ScrapeResponse {
  ok: boolean;
  message?: string;
  totalScraped?: number;
  totalUpserted?: number;
  aiProvider?: string;
}

export default function AdminEventosPage() {
  const { user } = useAuth();
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ScrapeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runScrape = async () => {
    if (!user || running) return;

    setRunning(true);
    setResult(null);
    setError(null);

    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/admin/scrape-events", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = (await response.json()) as ScrapeResponse;

      if (!response.ok || !json.ok) {
        throw new Error(json.message ?? "No se pudo ejecutar el scraping.");
      }

      setResult(json);
    } catch (runError) {
      const message =
        runError instanceof Error
          ? runError.message
          : "Error desconocido al ejecutar scraping.";
      setError(message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <AdminGuard>
      <AdminShell
        title="Gestion de eventos"
        subtitle="Ejecucion manual del cron y control de ingesta."
      >
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <section className="rounded-2xl border border-[#00e5ff2e] bg-[#05061dcc] p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff8f]">
              Scraping manual
            </p>
            <h2
              className="mt-2 text-2xl font-black uppercase text-white"
              style={{ fontFamily: "var(--font-orbitron)" }}
            >
              Ejecutar carga cuando tu IA local este encendida
            </h2>
            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.13em] text-[#b4ecf3ca]">
              Este boton lanza el mismo flujo del cron, pero bajo demanda:
              scrapeo + clasificacion IA + upsert en Firestore.
            </p>

            <button
              type="button"
              onClick={runScrape}
              disabled={running}
              className="cyber-btn mt-5 px-5 py-2 text-[10px]"
            >
              {running ? "Ejecutando..." : "Ejecutar scraping ahora"}
            </button>

            {result && (
              <div className="mt-5 rounded-xl border border-[#00e5ff38] bg-[#03132a] p-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#00e5ff9f]">
                  Ultima ejecucion OK
                </p>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#d6f8ff]">
                  Scrapeados: {result.totalScraped ?? 0}
                </p>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#d6f8ff]">
                  Upsertados: {result.totalUpserted ?? 0}
                </p>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#d6f8ff]">
                  Proveedor IA: {result.aiProvider ?? "n/a"}
                </p>
              </div>
            )}

            {error && (
              <div className="mt-5 rounded-xl border border-[#ff00aa63] bg-[#2b0b31] p-4 font-mono text-xs uppercase tracking-[0.12em] text-[#ff95dc]">
                {error}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#ff00aa38] bg-[#19071fcc] p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ff70cf]">
              Notas operativas
            </p>
            <ul className="mt-4 space-y-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#ffd8f0]">
              <li>- Cron automatico desactivado en Vercel.</li>
              <li>- Solo usuarios admin pueden lanzar este flujo.</li>
              <li>- Si IA local esta apagada, la ejecucion fallara.</li>
              <li>- Al completar, refresca cache de eventos/venues.</li>
            </ul>
          </section>
        </div>
      </AdminShell>
    </AdminGuard>
  );
}
