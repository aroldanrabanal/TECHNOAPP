import type { VenueItem } from "@/lib/types";
import { adminDb } from "@/lib/firebase/admin";
import { unstable_cache } from "next/cache";
import { mockEvents } from "@/lib/mocks/events";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";

function mapVenueDoc(data: FirebaseFirestore.DocumentData): VenueItem {
  return {
    slug: String(data.slug ?? ""),
    name: String(data.name ?? ""),
    normalizedName: String(data.normalizedName ?? ""),
    aliases: Array.isArray(data.aliases)
      ? data.aliases.map((alias: unknown) => String(alias))
      : [],
    city: "Prague",
    countryCode: "CZ",
    source: "resident-advisor",
    active: typeof data.active === "boolean" ? data.active : true,
    createdAt: data.createdAt?.toDate
      ? data.createdAt.toDate().toISOString()
      : undefined,
    updatedAt: data.updatedAt?.toDate
      ? data.updatedAt.toDate().toISOString()
      : undefined,
    lastSeenAt: data.lastSeenAt?.toDate
      ? data.lastSeenAt.toDate().toISOString()
      : undefined,
  };
}

function getMockVenues(): VenueItem[] {
  const venuesMap = new Map<string, VenueItem>();

  for (const event of mockEvents) {
    const slug = String(event.venueSlug ?? "").trim();
    const name = String(event.venue ?? "").trim();

    if (!slug || !name || venuesMap.has(slug)) {
      continue;
    }

    venuesMap.set(slug, {
      slug,
      name,
      normalizedName: name.toLowerCase(),
      aliases: [],
      city: "Prague",
      countryCode: "CZ",
      source: "resident-advisor",
      active: true,
    });
  }

  return Array.from(venuesMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

async function _getActiveVenues(useMocks = false): Promise<VenueItem[]> {
  if (useMocks) {
    return getMockVenues();
  }

  const snapshot = await adminDb
    .collection("venues")
    .where("active", "==", true)
    .get();

  return snapshot.docs
    .map((doc) => mapVenueDoc(doc.data()))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Las venues cambian muy poco — se cachean 1 hora.
// Si añades una sala nueva y no aparece, espera 1h o haz redeploy en Vercel.
export const getActiveVenues = unstable_cache(
  async (useMocks = isDemoMocksEnabled) => _getActiveVenues(useMocks),
  ["active-venues"],
  { revalidate: 3600, tags: ["venues"] }
);