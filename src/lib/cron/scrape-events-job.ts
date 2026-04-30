import { scrapePragueEventsFromRA } from "@/lib/ra/scraper";
import { backfillRaInterestedCounts, upsertEvents } from "@/lib/db/events";
import { classifyTechnoStyle } from "@/lib/ai/classify-techno-style";

export interface ScrapeEventsJobResult {
  totalScraped: number;
  totalUpserted: number;
  totalBackfilled: number;
  aiProvider: string;
}

export async function runScrapeEventsJob({
  backfillExisting = false,
}: {
  backfillExisting?: boolean;
} = {}): Promise<ScrapeEventsJobResult> {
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
  const totalBackfilled = backfillExisting
    ? await backfillRaInterestedCounts(eventsWithAiStyle)
    : 0;

  return {
    totalScraped: events.length,
    totalUpserted: eventsWithAiStyle.length,
    totalBackfilled,
    aiProvider,
  };
}
