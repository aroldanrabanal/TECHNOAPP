import type { EventItem } from "@/lib/types";
import { getVenueDisplayName, toVenueSlug } from "@/lib/venues/normalization";

const RA_GRAPHQL_URL = "https://ra.co/graphql";
const RA_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const GET_PRAGUE_AREA_QUERY = `
query GetPragueArea {
  area(countryUrlCode: "cz", areaUrlName: "prague") {
    id
    name
  }
}
`;

const GET_EVENT_LISTINGS_QUERY = `
query GetEventListings($filters: FilterInputDtoInput, $pageSize: Int, $page: Int) {
  eventListings(filters: $filters, pageSize: $pageSize, page: $page) {
    data {
      listingDate
      event {
        id
        title
        date
        contentUrl
        interestedCount
        images {
          filename
        }
        venue {
          name
        }
        artists {
          name
        }
      }
    }
  }
}
`;

interface GraphQlResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

interface PragueAreaQueryData {
  area: {
    id: string;
    name: string;
  } | null;
}

interface EventListingsQueryData {
  eventListings: {
    data: Array<{
      listingDate: string;
      event: {
        id: string;
        title: string;
        date: string;
        contentUrl: string;
        interestedCount?: number | null;
        images?: Array<{ filename?: string | null }> | null;
        venue?: { name?: string | null } | null;
        artists?: Array<{ name?: string | null }> | null;
      };
    }>;
  };
}

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

async function raGraphQlRequest<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  const response = await fetch(RA_GRAPHQL_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "user-agent": RA_USER_AGENT,
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`RA GraphQL request failed with status ${response.status}`);
  }

  const json = (await response.json()) as GraphQlResponse<T>;

  if (json.errors && json.errors.length > 0) {
    throw new Error(`RA GraphQL error: ${json.errors[0].message}`);
  }

  if (!json.data) {
    throw new Error("RA GraphQL returned no data");
  }

  return json.data;
}

export async function scrapePragueEventsFromRA(): Promise<EventItem[]> {
  const areaData = await raGraphQlRequest<PragueAreaQueryData>(
    GET_PRAGUE_AREA_QUERY
  );

  if (!areaData.area?.id) {
    throw new Error("Prague area not found in RA GraphQL");
  }

  const fromDate = new Date();
  const toDate = new Date();
  toDate.setDate(toDate.getDate() + 60);

  const listingsData = await raGraphQlRequest<EventListingsQueryData>(
    GET_EVENT_LISTINGS_QUERY,
    {
      filters: {
        areas: { eq: Number(areaData.area.id) },
        listingDate: {
          gte: formatDate(fromDate),
          lte: formatDate(toDate),
        },
      },
      pageSize: 100,
      page: 1,
    }
  );

  return listingsData.eventListings.data.map(({ listingDate, event }) => {
    const djs = (event.artists ?? [])
      .map((artist) => artist.name?.trim())
      .filter((name): name is string => Boolean(name));

    const venue = getVenueDisplayName(event.venue?.name ?? "");
    const eventDate = event.date || listingDate;
    const imageUrl = event.images?.[0]?.filename?.trim();

    return {
      id: event.id,
      title: event.title,
      date: eventDate,
      venue,
      venueSlug: toVenueSlug(venue),
      imageUrl: imageUrl || undefined,
      // Event description is not exposed in this listing query.
      description: `${event.title} at ${venue}`.trim(),
      djs,
      raLink: `https://ra.co${event.contentUrl}`,
      raInterestedCount:
        typeof event.interestedCount === "number" &&
        Number.isFinite(event.interestedCount) &&
        event.interestedCount >= 0
          ? Math.floor(event.interestedCount)
          : 0,
    };
  });
}
