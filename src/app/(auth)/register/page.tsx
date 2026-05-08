"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { getClientAuth } from "@/lib/firebase/client";
import { upsertLocalProfileFromAuthUser } from "@/lib/local-storage/demo-profile";
import { isProfileLocalOnly } from "@/lib/runtime-flags";

interface ProfileResponse {
  ok: boolean;
  profile?: {
    onboardingCompleted?: boolean;
  };
}

export default function RegisterPage() {
  const router = useRouter();
  const { signInWithGoogle, loading } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const getDestinationAfterSignIn = async () => {
    const currentUser = getClientAuth().currentUser;
    if (!currentUser) return "/events";

    if (isProfileLocalOnly) {
      const profile = upsertLocalProfileFromAuthUser({
        uid: currentUser.uid,
        displayName: currentUser.displayName,
        email: currentUser.email,
        photoURL: currentUser.photoURL,
      });
      return profile.onboardingCompleted ? "/events" : "/onboarding";
    }

    const token = await currentUser.getIdToken();
    const response = await fetch("/api/profile", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return "/onboarding";

    const data = (await response.json()) as ProfileResponse;
    return data.profile?.onboardingCompleted ? "/events" : "/onboarding";
  };

  const handleRegister = async () => {
    try {
      setError(null);
      await signInWithGoogle();
      const destination = await getDestinationAfterSignIn();
      router.push(destination);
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
