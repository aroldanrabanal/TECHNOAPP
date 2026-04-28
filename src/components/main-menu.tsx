import Link from "next/link";

const menuItems = [
  { href: "/", label: "Principal" },
  { href: "/social", label: "Social" },
  { href: "/chats", label: "Chats" },
  { href: "/calendario", label: "Calendario" },
  { href: "/perfil", label: "Perfil" },
];

export function MainMenu() {
  return (
    <header className="sticky top-0 z-20 border-b border-[#00e5ff33] bg-[#030314e6] backdrop-blur-md">
      <nav className="mx-auto flex w-full max-w-screen-xl items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">
        {menuItems.map((item) => (
          <Link key={item.href} href={item.href} className="cyber-btn shrink-0">
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
