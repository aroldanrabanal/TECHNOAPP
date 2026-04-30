import { cookies } from "next/headers";

export const DATA_SOURCE_COOKIE = "technoapp-data-source";
export type DataSourceMode = "db" | "mock";

export function normalizeDataSourceMode(value: string | undefined): DataSourceMode {
  return value === "mock" ? "mock" : "db";
}

export async function getDataSourceModeFromCookies(): Promise<DataSourceMode> {
  const cookieStore = await cookies();
  return normalizeDataSourceMode(cookieStore.get(DATA_SOURCE_COOKIE)?.value);
}

export function isMockDataSource(
  mode: DataSourceMode,
  envFallback = false
): boolean {
  return mode === "mock" || envFallback;
}
