import { getUpcomingEvents } from "@/lib/db/events";
import { getDataSourceModeFromCookies, isMockDataSource } from "@/lib/data-source-mode";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

import { HomeClient } from "./home-client";

function isQuotaExceededError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  if (
    message.includes("RESOURCE_EXHAUSTED") ||
    message.toLowerCase().includes("quota exceeded")
  ) {
    return true;
  }

  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return code === 8 || code === "8" || code === "resource-exhausted";
  }

  return false;
}

export default async function Home() {
  const dataSourceMode = await getDataSourceModeFromCookies();
  const useMocks = isMockDataSource(dataSourceMode, isDemoMocksEnabled);
  const eventsResult = await Promise.allSettled([getUpcomingEvents(3, useMocks)]);
  const eventRequest = eventsResult[0];

  if (eventRequest.status === "rejected" && !isQuotaExceededError(eventRequest.reason)) {
    throw eventRequest.reason;
  }

  const previewEvents = eventRequest.status === "fulfilled" ? eventRequest.value : [];
  const hasQuotaFallback =
    eventRequest.status === "rejected" && isQuotaExceededError(eventRequest.reason);

  return <HomeClient previewEvents={previewEvents} hasQuotaFallback={hasQuotaFallback} />;
}
