import { NextResponse } from "next/server";
import { scrapePragueEventsFromRA } from "@/lib/ra/scraper";
import { upsertEvents } from "@/lib/db/events";
import { classifyTechnoStyle } from "@/lib/ai/classify-techno-style";

export async function GET() {
  try {
    const aiProvider = process.env.AI_PROVIDER || "free";
    const events = await scrapePragueEventsFromRA();
    const eventsWithAiStyle = await Promise.all(
      events.map(async (event) => {
        const aiTechnoStyle = await classifyTechnoStyle({
          title: event.title,
          description: event.description,
          djs: event.djs,
        });

        return {
          ...event,
          aiTechnoStyle,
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
