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
  venue: string;
  description: string;
  djs: string[];
  aiTechnoStyle?: string;
  raLink: string;
  interestedCount?: number;
  createdAt?: string;
}

export interface EventAttendee {
  eventId: string;
  userId: string;
  status: AttendeeStatus;
}
