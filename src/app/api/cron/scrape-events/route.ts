import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { DATA_SOURCE_COOKIE, normalizeDataSourceMode } from "@/lib/data-source-mode";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";
import { runScrapeEventsJob } from "@/lib/cron/scrape-events-job";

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
      totalBackfilled: 0,
      aiClassificationEnabled: false,
      aiProvider: "demo",
      message: "Modo demo/dev: scraping desactivado.",
    });
  }

  try {
    const result = await runScrapeEventsJob();

    return NextResponse.json({
      ok: true,
      totalScraped: result.totalScraped,
      totalUpserted: result.totalUpserted,
      totalBackfilled: result.totalBackfilled,
      aiClassificationEnabled: true,
      aiProvider: result.aiProvider,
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
