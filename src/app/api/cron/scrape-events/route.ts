import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { scrapePragueEventsFromRA } from "@/lib/ra/scraper";
import { upsertEvents } from "@/lib/db/events";
import { classifyTechnoStyle } from "@/lib/ai/classify-techno-style";
import { DATA_SOURCE_COOKIE, normalizeDataSourceMode } from "@/lib/data-source-mode";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export async function GET() {
  const cookieStore = await cookies();
  const modeFromCookie = normalizeDataSourceMode(
    cookieStore.get(DATA_SOURCE_COOKIE)?.value
  );

  if (isDemoMocksEnabled || modeFromCookie === "mock") {
    return NextResponse.json({
      ok: true,
      totalScraped: 0,
      totalUpserted: 0,
      aiClassificationEnabled: false,
      aiProvider: "demo",
      message: "Modo demo/dev: scraping desactivado.",
    });
  }

  try {
    const aiProvider = process.env.AI_PROVIDER || "free";
    const events = await scrapePragueEventsFromRA();
    const eventsWithAiStyle = await Promise.all(
      events.map(async (event) => {
        const aiTechnoStyles = await classifyTechnoStyle({
          title: event.title,
          description: event.description,
          djs: event.djs,
          venue: event.venue,
        });

        return {
          ...event,
          aiTechnoStyles,
        };
      })
    );

    await upsertEvents(eventsWithAiStyle);

    return NextResponse.json({
      ok: true,
      totalScraped: events.length,
      totalUpserted: eventsWithAiStyle.length,
      aiClassificationEnabled: true,
      aiProvider,
      message:
        "RA Prague events scraped, classified with AI, and upserted successfully.",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected scraper error";

    return NextResponse.json(
      {
        ok: false,
        message,
      },
      { status: 500 }
    );
  }
}
