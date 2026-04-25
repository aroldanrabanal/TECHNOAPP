"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export default function RegisterPage() {
  const router = useRouter();
  const { signInWithGoogle, loading } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async () => {
    try {
      setError(null);
      await signInWithGoogle();
      router.push("/events");
    } catch {
      setError("No se pudo completar el registro con Google.");
    }
  };

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Crear Cuenta</h1>
      <p className="text-muted-foreground">
        Tu perfil se creara automaticamente en Firestore al entrar con Google.
      </p>
      <Button onClick={handleRegister} disabled={loading}>
        {loading ? "Comprobando sesion..." : "Registrarme con Google"}
      </Button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </main>
  );
}
