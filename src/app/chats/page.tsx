import { GlitchText } from "@/components/glitch-text";

export default function ChatsPage() {
  return (
    <main className="relative min-h-screen">
      <div className="mx-auto flex w-full max-w-screen-xl flex-col px-4 py-12 sm:px-6 lg:px-8">
        <GlitchText as="h1" text="CHATS" className="text-4xl font-black sm:text-5xl" />
        <p className="mt-4 font-mono text-sm uppercase tracking-[0.18em] text-[#00e5ff99]">
          Seccion de chats en construccion.
        </p>
      </div>
    </main>
  );
}
