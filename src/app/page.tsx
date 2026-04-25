import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-3xl flex-col justify-center gap-6 px-6 py-10">
      <h1 className="text-4xl font-semibold tracking-tight">Prague RA Guide</h1>
      <p className="text-lg text-muted-foreground">
        Proyecto inicializado con Next.js, Tailwind y shadcn/ui.
      </p>
      <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
        <li>Firebase y Google Auth (siguiente paso)</li>
        <li>Scraper RA Prague por cron job</li>
        <li>Clasificacion IA de estilo techno</li>
        <li>Feed y detalle de eventos en tiempo real</li>
      </ul>
      <div className="flex gap-3">
        <Link
          href="/events"
          className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
        >
          Ver feed base
        </Link>
        <Link href="/login" className="rounded-md border px-4 py-2">
          Ir a login base
        </Link>
      </div>
    </main>
  );
}
