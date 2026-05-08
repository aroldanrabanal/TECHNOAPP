export type AttendeeStatus = "interested" | "going";

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  bio?: string;
}

export interface EventItem {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  venue: string;
  venueSlug?: string;
  description: string;
  djs: string[];
  aiTechnoStyles?: string[];
  imageUrl?: string;
  raLink: string;
  interestedCount?: number;
  /** Usuarios que marcaron "Voy" en la app */
  goingCount?: number;
  raInterestedCount?: number;
  totalInterestedCount?: number;
  createdAt?: string;
}

export interface VenueItem {
  slug: string;
  name: string;
  normalizedName: string;
  aliases?: string[];
  city: "Prague";
  countryCode: "CZ";
  source: "resident-advisor";
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastSeenAt?: string;
}

export interface EventAttendee {
  eventId: string;
  userId: string;
  status: AttendeeStatus;
}
