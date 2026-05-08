"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { isAdminEmail } from "@/lib/admin/access";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import Swal from "sweetalert2";

const menuItems = [
  { href: "/events", label: "Eventos" },
  { href: "/social", label: "Social" },
  { href: "/chats", label: "Chats" },
  { href: "/calendario", label: "Salas" },
  { href: "/perfil", label: "Perfil" },
];

export function MainMenu() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLight, setIsLight] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }
    return window.localStorage.getItem("technoapp-theme") === "light";
  });
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const isAdmin = isAdminEmail(user?.email);
  const visibleMenuItems = isAdmin
    ? [...menuItems, { href: "/admin", label: "Admin" }]
    : menuItems;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", isLight ? "light" : "dark");
  }, [isLight]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const toggleTheme = () => {
    const next = !isLight;
    setIsLight(next);
    document.documentElement.setAttribute("data-theme", next ? "light" : "dark");
    window.localStorage.setItem("technoapp-theme", next ? "light" : "dark");
  };

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Cerrar sesion",
      text: "¿Seguro que quieres desloguearte?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Si, salir",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#00e5ff",
      cancelButtonColor: "#ff00aa",
      background: "#08081f",
      color: "#e6fbff",
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      await logout();
      await Swal.fire({
        title: "Sesion cerrada",
        icon: "success",
        timer: 1200,
        showConfirmButton: false,
        background: "#08081f",
        color: "#e6fbff",
      });
    } catch {
      await Swal.fire({
        title: "No se pudo cerrar sesion",
        icon: "error",
        background: "#08081f",
        color: "#e6fbff",
      });
    }
  };

  useEffect(() => {
    if (!user) {
      setPendingRequestsCount(0);
      return;
    }
    const currentUser = user;
    let ignore = false;

    async function loadPendingRequests() {
      try {
        const token = await currentUser.getIdToken();
        const response = await fetch("/api/friends/requests", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await response.json()) as {
          ok: boolean;
          requests?: Array<{ fromUid: string }>;
        };
        if (ignore) return;
        if (!response.ok || !Array.isArray(data.requests)) {
          setPendingRequestsCount(0);
          return;
        }
        setPendingRequestsCount(data.requests.length);
      } catch {
        if (!ignore) {
          setPendingRequestsCount(0);
        }
      }
    }

    void loadPendingRequests();
    const interval = window.setInterval(() => {
      void loadPendingRequests();
    }, 20000);

    return () => {
      ignore = true;
      window.clearInterval(interval);
    };
  }, [user, pathname]);

  return (
    <header className="fixed top-3 left-0 right-0 z-[70] sm:top-4">
      <nav className="mx-auto flex w-full max-w-screen-xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        <div className="md:hidden">
          <Drawer open={mobileOpen} onOpenChange={setMobileOpen} direction="left">
            <DrawerTrigger asChild>
              <button
                type="button"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#00e5ff3d] bg-[#08081fd9] text-[#00e5ff]"
                aria-label={mobileOpen ? "Cerrar menu" : "Abrir menu"}
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </DrawerTrigger>
            <DrawerContent className="h-full w-[86vw] max-w-[22rem] border-r border-[#00e5ff3d] bg-[#040414f5] p-0 text-white">
              <DrawerTitle className="sr-only">Menu principal de navegacion</DrawerTitle>
              <div className="flex h-full flex-col">
                <div className="border-b border-[#00e5ff1f] px-4 py-4">
                  <p
                    className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00e5ff8f]"
                    style={{ fontFamily: "var(--font-orbitron)" }}
                  >
                    TechnoApp
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#d5fbff8f]">
                    Navegacion movil
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto p-3">
                  <div className="space-y-2">
                    {visibleMenuItems.map((item) => {
                      const isActive =
                        item.href === "/"
                          ? pathname === "/"
                          : pathname.startsWith(item.href);

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="relative flex min-h-11 items-center rounded-xl border px-4 py-3 font-mono text-xs uppercase tracking-[0.14em] transition"
                          style={
                            isActive
                              ? {
                                  borderColor: "#00e5ff",
                                  background: "#00e5ff",
                                  color: "#030314",
                                  fontFamily: "var(--font-orbitron)",
                                }
                              : {
                                  borderColor: "rgba(0,229,255,0.22)",
                                  background: "rgba(3,7,30,0.8)",
                                  color: "#8edce5",
                                  fontFamily: "var(--font-orbitron)",
                                }
                          }
                        >
                          {item.label}
                          {item.href === "/social" && pendingRequestsCount > 0 && (
                            <span
                              className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ff00aa] px-1 text-[10px] font-black text-white"
                              style={{ fontFamily: "var(--font-orbitron)" }}
                            >
                              {pendingRequestsCount > 9 ? "9+" : pendingRequestsCount}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-[#00e5ff1f] px-3 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-[#00e5ff40] bg-[#00e5ff14] text-[#00e5ff] transition hover:bg-[#00e5ff2a]"
                      aria-label="Cambiar tema claro/oscuro"
                    >
                      {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                    </button>
                    {user ? (
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="cyber-btn min-h-10 flex-1 px-4 py-2 text-[10px]"
                      >
                        Logout
                      </button>
                    ) : (
                      <Link href="/login" className="cyber-btn min-h-10 flex-1 px-4 py-2 text-center text-[10px]">
                        Login
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </DrawerContent>
          </Drawer>
        </div>

        <div
          className="relative hidden items-center gap-1 rounded-full px-2 py-1.5 md:flex"
          style={{
            background: "rgba(8,8,31,0.85)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(0,229,255,0.15)",
            boxShadow: "0 0 20px rgba(0,229,255,0.08)",
          }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full opacity-60"
            style={{
              background:
                "linear-gradient(120deg, rgba(255,0,170,0.08), transparent 36%, rgba(0,229,255,0.09))",
            }}
          />
          {visibleMenuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="relative shrink-0 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-all duration-200 hover:scale-[1.02]"
              style={
                (item.href === "/" ? pathname === "/" : pathname.startsWith(item.href))
                  ? { background: "#00e5ff", color: "#030314", fontFamily: "var(--font-orbitron)" }
                  : { color: "rgba(0,229,255,0.65)", fontFamily: "var(--font-orbitron)" }
              }
            >
              {item.label}
              {item.href === "/social" && pendingRequestsCount > 0 && (
                <span
                  className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff00aa] px-1 text-[9px] font-black text-white"
                  style={{ fontFamily: "var(--font-orbitron)" }}
                >
                  {pendingRequestsCount > 9 ? "9+" : pendingRequestsCount}
                </span>
              )}
            </Link>
          ))}
        </div>

        <div
          className="relative flex items-center gap-2 rounded-full px-2 py-1.5"
          style={{
            background: "rgba(8,8,31,0.85)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(255,0,170,0.2)",
            boxShadow: "0 0 20px rgba(255,0,170,0.08)",
          }}
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full opacity-65"
            style={{
              background:
                "linear-gradient(120deg, rgba(0,229,255,0.07), transparent 35%, rgba(255,0,170,0.08))",
            }}
          />
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#00e5ff40] bg-[#00e5ff14] text-[#00e5ff] transition hover:bg-[#00e5ff2a]"
            aria-label="Cambiar tema claro/oscuro"
          >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="cyber-btn hidden px-4 py-2 text-[10px] md:inline-flex"
            >
              Logout
            </button>
          ) : (
            <Link href="/login" className="cyber-btn hidden px-4 py-2 text-[10px] md:inline-flex">
              Login
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
