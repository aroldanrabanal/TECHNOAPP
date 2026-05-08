"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/hooks/use-auth";

const SOFT_LOGIN_INTENT_KEY = "soft-login-gate:intent";

export interface SoftLoginIntent {
  key: string;
  payload?: Record<string, unknown>;
}

interface SoftLoginGateContextValue {
  guardAction: (action: () => void | Promise<void>, intent?: SoftLoginIntent) => Promise<boolean>;
  isOpen: boolean;
  close: () => void;
}

const SoftLoginGateContext = createContext<SoftLoginGateContextValue | null>(null);

function readIntent(): SoftLoginIntent | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(SOFT_LOGIN_INTENT_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as SoftLoginIntent;
    if (!parsed || typeof parsed.key !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getPendingSoftLoginIntent(): SoftLoginIntent | null {
  return readIntent();
}

export function clearPendingSoftLoginIntent(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(SOFT_LOGIN_INTENT_KEY);
}

function persistIntent(intent?: SoftLoginIntent) {
  if (typeof window === "undefined") return;
  if (!intent) {
    clearPendingSoftLoginIntent();
    return;
  }
  window.sessionStorage.setItem(SOFT_LOGIN_INTENT_KEY, JSON.stringify(intent));
}

function SoftLoginGateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/65 p-0 sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Cerrar modal"
        className="absolute inset-0"
        onClick={onClose}
      />
      <section className="relative z-[121] w-full border border-[#00e5ff33] bg-[#07071be8] p-5 sm:max-w-md sm:rounded-2xl sm:p-6 rounded-t-3xl">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00e5ff9a]">Acceso recomendado</p>
        <p className="mt-3 text-sm leading-6 text-[#e9f9ffcf]">
          Guarda eventos, recibe alertas y conecta con la escena.
        </p>
        <div className="mt-5 grid gap-2">
          <Link href="/login?signup=true" className="cyber-btn cyber-btn-primary justify-center text-center">
            Crear cuenta gratis
          </Link>
          <Link href="/login" className="cyber-btn justify-center text-center">
            Ya tengo cuenta
          </Link>
          <button type="button" className="cyber-btn justify-center" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </section>
    </div>
  );
}

export function SoftLoginGateProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const pendingActionRef = useRef<(() => void | Promise<void>) | null>(null);

  const close = useCallback(() => setIsOpen(false), []);

  const guardAction = useCallback(
    async (action: () => void | Promise<void>, intent?: SoftLoginIntent) => {
      if (!loading && user) {
        await action();
        return true;
      }

      pendingActionRef.current = action;
      persistIntent(intent);
      setIsOpen(true);
      return false;
    },
    [loading, user]
  );

  const value = useMemo<SoftLoginGateContextValue>(
    () => ({ guardAction, isOpen, close }),
    [close, guardAction, isOpen]
  );

  useEffect(() => {
    if (loading || !user || !pendingActionRef.current) return;
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    setIsOpen(false);
    void action();
  }, [loading, user]);

  return (
    <SoftLoginGateContext.Provider value={value}>
      {children}
      <SoftLoginGateModal open={isOpen} onClose={close} />
    </SoftLoginGateContext.Provider>
  );
}

export function useSoftLoginGate(): SoftLoginGateContextValue {
  const context = useContext(SoftLoginGateContext);
  if (!context) {
    throw new Error("useSoftLoginGate must be used within SoftLoginGateProvider");
  }
  return context;
}
