"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { useAuth } from "@/hooks/use-auth";

interface AdminOverviewResponse {
  ok: boolean;
  message?: string;
  metrics?: {
    eventsCount: number;
    venuesCount: number;
    usersCount: number;
    chatsCount: number;
  };
  latestEvents?: Array<{
    id: string;
    title: string;
    date: string;
    venue: string;
  }>;
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AdminOverviewResponse | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      if (!user) return;

      setLoading(true);
      setError(null);

      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/admin/overview", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = (await response.json()) as AdminOverviewResponse;

        if (!response.ok || !json.ok) {
          throw new Error(json.message ?? "No se pudo cargar el dashboard.");
        }

        if (!ignore) {
          setData(json);
        }
      } catch (loadError) {
        if (!ignore) {
          const message =
            loadError instanceof Error
              ? loadError.message
              : "Error desconocido al cargar el dashboard admin.";
          setError(message);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      ignore = true;
    };
  }, [user]);

  const metrics = useMemo(
    () => [
      { label: "Eventos", value: data?.metrics?.eventsCount ?? 0 },
      { label: "Venues", value: data?.metrics?.venuesCount ?? 0 },
      { label: "Usuarios", value: data?.metrics?.usersCount ?? 0 },
      { label: "Chats", value: data?.metrics?.chatsCount ?? 0 },
    ],
    [data]
  );

  return (
    <AdminGuard>
      <AdminShell
        title="Control central"
        subtitle="Metricas globales y estado general de la plataforma."
      >
        {error && (
          <div className="rounded-2xl border border-[#ff00aa63] bg-[#2b0b31] p-4 font-mono text-xs uppercase tracking-[0.12em] text-[#ff95dc]">
            {error}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {metrics.map((item) => (
            <article
              key={item.label}
              className="rounded-2xl border border-[#00e5ff2e] bg-[#05061dcc] p-5"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#00e5ff8f]">
                {item.label}
              </p>
              <p
                className="mt-2 text-4xl font-black text-white"
                style={{ fontFamily: "var(--font-orbitron)" }}
              >
                {loading ? "..." : item.value}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <section className="rounded-2xl border border-[#00e5ff2e] bg-[#05061dcc] p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff8f]">
                Ultimos eventos indexados
              </p>
              <Link href="/admin/eventos" className="cyber-btn px-3 py-1.5 text-[10px]">
                Gestionar eventos
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {(data?.latestEvents ?? []).map((event) => (
                <div
                  key={event.id}
                  className="rounded-xl border border-[#00e5ff21] bg-[#030520b5] p-3"
                >
                  <p
                    className="text-sm font-black uppercase text-white"
                    style={{ fontFamily: "var(--font-orbitron)" }}
                  >
                    {event.title}
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.13em] text-[#9cdfe8d1]">
                    {event.date} · {event.venue}
                  </p>
                </div>
              ))}
              {!loading && (data?.latestEvents?.length ?? 0) === 0 && (
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#87bfcb]">
                  Sin eventos recientes.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-[#ff00aa38] bg-[#19071fcc] p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ff70cf]">
              Acciones rapidas
            </p>
            <div className="mt-4 space-y-3">
              <Link href="/admin/eventos" className="cyber-btn block px-4 py-2 text-center text-[10px]">
                Ejecutar scraping manual
              </Link>
              <Link href="/admin/config" className="cyber-btn block px-4 py-2 text-center text-[10px]">
                Configurar fuente de datos
              </Link>
              <Link href="/events" className="cyber-btn block px-4 py-2 text-center text-[10px]">
                Ver sitio publico
              </Link>
            </div>
          </section>
        </div>
      </AdminShell>
    </AdminGuard>
  );
}
