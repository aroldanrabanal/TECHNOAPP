"use client";

import { useEffect, useState } from "react";

import { AdminGuard } from "@/components/admin/admin-guard";
import { AdminShell } from "@/components/admin/admin-shell";
import { useAuth } from "@/hooks/use-auth";
import type { DataSourceMode } from "@/lib/data-source-mode";

interface DataSourceResponse {
  ok: boolean;
  mode?: DataSourceMode;
  message?: string;
}

export default function AdminConfigPage() {
  const { user } = useAuth();
  const [mode, setMode] = useState<DataSourceMode>("db");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function loadMode() {
      if (!user) return;

      setLoading(true);
      setError(null);

      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/admin/data-source", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = (await response.json()) as DataSourceResponse;

        if (!response.ok || !json.ok || !json.mode) {
          throw new Error(json.message ?? "No se pudo obtener la configuracion.");
        }

        if (!ignore) {
          setMode(json.mode);
        }
      } catch (loadError) {
        if (!ignore) {
          const resolvedMessage =
            loadError instanceof Error
              ? loadError.message
              : "Error desconocido cargando configuracion.";
          setError(resolvedMessage);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void loadMode();

    return () => {
      ignore = true;
    };
  }, [user]);

  const saveMode = async (nextMode: DataSourceMode) => {
    if (!user || saving) return;

    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/admin/data-source", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ mode: nextMode }),
      });
      const json = (await response.json()) as DataSourceResponse;

      if (!response.ok || !json.ok || !json.mode) {
        throw new Error(json.message ?? "No se pudo guardar la configuracion.");
      }

      setMode(json.mode);
      setMessage(`Fuente de datos actualizada a: ${json.mode.toUpperCase()}`);
    } catch (saveError) {
      const resolvedMessage =
        saveError instanceof Error
          ? saveError.message
          : "Error desconocido guardando configuracion.";
      setError(resolvedMessage);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminGuard>
      <AdminShell
        title="Configuracion"
        subtitle="Control de modo de datos para depuracion y operacion."
      >
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <section className="rounded-2xl border border-[#00e5ff2e] bg-[#05061dcc] p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00e5ff8f]">
              Fuente de datos global
            </p>
            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.13em] text-[#b4ecf3ca]">
              El modo se guarda en cookie y afecta consultas de eventos.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={loading || saving}
                onClick={() => saveMode("db")}
                className={`cyber-btn px-5 py-2 text-[10px] ${
                  mode === "db" ? "cyber-btn-primary" : ""
                }`}
              >
                Usar BBDD
              </button>
              <button
                type="button"
                disabled={loading || saving}
                onClick={() => saveMode("mock")}
                className={`cyber-btn px-5 py-2 text-[10px] ${
                  mode === "mock" ? "cyber-btn-primary" : ""
                }`}
              >
                Usar Mock
              </button>
            </div>

            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.13em] text-[#d2f9ff]">
              Estado actual: {loading ? "Cargando..." : mode.toUpperCase()}
            </p>

            {message && (
              <div className="mt-4 rounded-xl border border-[#00e5ff38] bg-[#03132a] p-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#c9f8ff]">
                {message}
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-xl border border-[#ff00aa63] bg-[#2b0b31] p-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#ff95dc]">
                {error}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#ff00aa38] bg-[#19071fcc] p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#ff70cf]">
              Recomendacion
            </p>
            <ul className="mt-4 space-y-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#ffd8f0]">
              <li>- En produccion usa BBDD.</li>
              <li>- Mock solo para demos y pruebas visuales.</li>
              <li>- Cambiar modo refresca la lectura de cookies en servidor.</li>
            </ul>
          </section>
        </div>
      </AdminShell>
    </AdminGuard>
  );
}
