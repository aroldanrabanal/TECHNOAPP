"use client";

import Link from "next/link";

import { useAuth } from "@/hooks/use-auth";
import { getAdminEmail, isAdminEmail } from "@/lib/admin/access";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-screen-xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="neon-panel rounded-3xl p-6">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#00e5ff90]">
            Cargando acceso admin...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-screen-xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#ff00aa4d] bg-[#180619] p-6">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#ff7bd3]">
            Debes iniciar sesion para acceder al panel admin.
          </p>
          <Link href="/login" className="cyber-btn mt-4 inline-flex px-4 py-2 text-[10px]">
            Ir al login
          </Link>
        </div>
      </div>
    );
  }

  if (!isAdminEmail(user.email)) {
    return (
      <div className="mx-auto max-w-screen-xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#ff00aa4d] bg-[#180619] p-6">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#ff7bd3]">
            Acceso restringido. Solo permitido para {getAdminEmail()}.
          </p>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#ffd3ef]">
            Sesion actual: {user.email ?? "sin correo"}
          </p>
          <Link href="/" className="cyber-btn mt-4 inline-flex px-4 py-2 text-[10px]">
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
