import type { EventItem } from "@/lib/types";
import { toVenueSlug } from "@/lib/venues/normalization";

const baseMockEvents: Omit<EventItem, "venueSlug">[] = [
  {
    id: "mock-event-001",
    title: "Neon Circuit Opening",
    date: "2026-05-03T22:00:00+02:00",
    venue: "Ankali",
    description:
      "Opening set with deep and hypnotic grooves across two rooms.",
    djs: ["Risa T", "Marek Void"],
    aiTechnoStyles: ["Hypnotic Techno", "Deep Techno"],
    imageUrl: undefined,
    raLink: "https://ra.co/events/mock-event-001",
    interestedCount: 76,
  },
  {
    id: "mock-event-002",
    title: "Warehouse Pulse",
    date: "2026-05-10T23:00:00+02:00",
    venue: "Fuchs2",
    description:
      "Industrial warehouse energy with fast-paced rhythms and strobe visuals.",
    djs: ["Nora Kline", "Alekz"],
    aiTechnoStyles: ["Hard Techno", "Industrial Techno"],
    imageUrl: undefined,
    raLink: "https://ra.co/events/mock-event-002",
    interestedCount: 124,
  },
  {
    id: "mock-event-003",
    title: "Afterhours Protocol",
    date: "2026-05-17T05:00:00+02:00",
    venue: "Bike Jesus",
    description:
      "Extended sunrise session curated for stripped back and minimal selections.",
    djs: ["Eli Form", "Domenika"],
    aiTechnoStyles: ["Minimal Techno", "Dub Techno"],
    imageUrl: undefined,
    raLink: "https://ra.co/events/mock-event-003",
    interestedCount: 52,
  },
  {
    id: "mock-event-004",
    title: "Subsonic Tunnel",
    date: "2026-05-24T22:30:00+02:00",
    venue: "Cross Club",
    description:
      "Dark room pressure with metallic textures and low-end heavy patterns.",
    djs: ["Ghalia", "R0NIN"],
    aiTechnoStyles: ["Industrial Techno", "Dark Techno"],
    imageUrl: undefined,
    raLink: "https://ra.co/events/mock-event-004",
    interestedCount: 89,
  },
  {
    id: "mock-event-005",
    title: "Terminal Frequency",
    date: "2026-06-07T21:30:00+02:00",
    venue: "Ankali",
    description:
      "Groovy and driving selections with melodic synth transitions all night.",
    djs: ["Valdis", "Kora Nova"],
    aiTechnoStyles: ["Driving Techno", "Melodic Techno"],
    imageUrl: undefined,
    raLink: "https://ra.co/events/mock-event-005",
    interestedCount: 101,
  },
  {
    id: "mock-event-006",
    title: "Signal Distortion",
    date: "2026-06-14T23:30:00+02:00",
    venue: "Fuchs2",
    description:
      "High-impact set progression focused on relentless pacing and tension.",
    djs: ["Marta Flux", "Dante K"],
    aiTechnoStyles: ["Hard Techno"],
    imageUrl: undefined,
    raLink: "https://ra.co/events/mock-event-006",
    interestedCount: 67,
  },
  {
    id: "mock-event-007",
    title: "Blue Hour Sessions",
    date: "2026-06-21T20:30:00+02:00",
    venue: "Bike Jesus",
    description:
      "Warm-up to close flow from ambient intros to layered groove sequences.",
    djs: ["Mirov", "Sana Ichi"],
    aiTechnoStyles: ["Deep Techno", "Dub Techno"],
    imageUrl: undefined,
    raLink: "https://ra.co/events/mock-event-007",
    interestedCount: 43,
  },
  {
    id: "mock-event-008",
    title: "Voltage Closing",
    date: "2026-06-28T22:00:00+02:00",
    venue: "Cross Club",
    description:
      "Peak-time finale built around fast transitions and dense percussion.",
    djs: ["Irena K", "Vektor"],
    aiTechnoStyles: ["Driving Techno", "Hard Techno"],
    imageUrl: undefined,
    raLink: "https://ra.co/events/mock-event-008",
    interestedCount: 138,
  },
];

export const mockEvents: EventItem[] = baseMockEvents.map((event) => ({
  ...event,
  venueSlug: toVenueSlug(event.venue),
}));
