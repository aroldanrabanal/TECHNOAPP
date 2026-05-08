import { NextResponse } from "next/server";

import { getActiveVenues } from "@/lib/db/venues";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const venues = await getActiveVenues(isDemoMocksEnabled);
    return NextResponse.json({
      ok: true,
      venues: venues.map((venue) => ({
        slug: venue.slug,
        name: venue.name,
      })),
    });
  } catch (error) {
    console.error("Error loading venues:", error);
    return NextResponse.json(
      { ok: false, message: "No se pudieron cargar las venues." },
      { status: 500 }
    );
  }
}
