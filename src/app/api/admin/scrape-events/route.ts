import { NextResponse, type NextRequest } from "next/server";

import { verifyAdminRequest } from "@/lib/admin/auth";
import { runScrapeEventsJob } from "@/lib/cron/scrape-events-job";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export async function POST(request: NextRequest) {
  const admin = await verifyAdminRequest(request);
  const backfillParam = request.nextUrl.searchParams.get("backfill")?.trim();
  const backfillExisting =
    backfillParam === "1" || backfillParam?.toLowerCase() === "true";

  if (!admin) {
    return NextResponse.json(
      { ok: false, message: "No autorizado." },
      { status: 403 }
    );
  }

  if (isDemoMocksEnabled) {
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
    const result = await runScrapeEventsJob({ backfillExisting });

    return NextResponse.json({
      ok: true,
      totalScraped: result.totalScraped,
      totalUpserted: result.totalUpserted,
      totalBackfilled: result.totalBackfilled,
      aiClassificationEnabled: true,
      aiProvider: result.aiProvider,
      message:
        "Scraping manual ejecutado. Eventos clasificados con IA y guardados correctamente.",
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
