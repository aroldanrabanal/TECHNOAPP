"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const adminNavItems = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/eventos", label: "Eventos" },
  { href: "/admin/config", label: "Config" },
];

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="mx-auto max-w-screen-xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <section className="relative overflow-hidden rounded-[2rem] border border-[#00e5ff29] px-4 py-6 sm:px-6 sm:py-7">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(120deg, rgba(0,229,255,0.1), transparent 38%, rgba(255,0,170,0.12))",
          }}
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#00e5ff9a]">
              Panel de administracion
            </p>
            <h1
              className="mt-2 text-3xl font-black uppercase text-white sm:text-4xl"
              style={{ fontFamily: "var(--font-orbitron)" }}
            >
              {title}
            </h1>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#d9faffbb]">
              {subtitle}
            </p>
          </div>

          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            {adminNavItems.map((item) => {
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="min-h-10 rounded-full border px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] transition"
                  style={
                    isActive
                      ? {
                          borderColor: "#00e5ff",
                          background: "#00e5ff",
                          color: "#030314",
                          fontFamily: "var(--font-orbitron)",
                        }
                      : {
                          borderColor: "#00e5ff55",
                          color: "#8edce5",
                          background: "rgba(3, 7, 30, 0.8)",
                          fontFamily: "var(--font-orbitron)",
                        }
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mt-6">{children}</div>
    </div>
  );
}
