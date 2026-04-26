"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export default function LoginPage() {
  const router = useRouter();
  const { signInWithGoogle, loading, user } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    try {
      setError(null);
      await signInWithGoogle();
      router.push("/events");
    } catch {
      setError("No se pudo iniciar sesion con Google. Intenta de nuevo.");
    }
  };

  return (
    <main className="techno-grid mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-5 py-10 sm:px-8">
      <section className="neon-panel rounded-[2rem] p-6 sm:p-8">
        <p className="w-fit rounded-full border border-cyan-300/40 bg-cyan-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.4em] text-cyan-100">
          Access booth
        </p>
        <h1 className="mt-5 text-4xl font-black uppercase leading-none tracking-[-0.06em] sm:text-5xl">
          Iniciar
          <span className="neon-text block">Sesion</span>
        </h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base">
          Entra con Google para guardar tus eventos y asistentes en tiempo real.
        </p>
        <Button
          className="mt-6 w-full rounded-full bg-primary py-3 font-bold uppercase tracking-[0.22em] text-primary-foreground shadow-[0_0_26px_oklch(0.78_0.22_329_/_40%)]"
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? "Comprobando sesion..." : "Continuar con Google"}
        </Button>
        {user ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Sesion activa como {user.displayName ?? user.email}
          </p>
        ) : null}
        {error ? (
          <p className="mt-4 text-sm text-destructive">{error}</p>
        ) : null}
      </section>
    </main>
  );
}
