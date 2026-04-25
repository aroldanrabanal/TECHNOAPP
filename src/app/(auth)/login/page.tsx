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
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Iniciar Sesion</h1>
      <p className="text-muted-foreground">
        Entra con Google para guardar tus eventos y asistentes en tiempo real.
      </p>
      <Button onClick={handleLogin} disabled={loading}>
        {loading ? "Comprobando sesion..." : "Continuar con Google"}
      </Button>
      {user ? (
        <p className="text-sm text-muted-foreground">
          Sesion activa como {user.displayName ?? user.email}
        </p>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </main>
  );
}
