export type MeetingStatus = "scheduled" | "live" | "ended" | "cancelled";
export type MeetingType = "instant" | "scheduled";

export interface Meeting {
  meeting_code: string;
  title: string;
  description: string | null;
  meeting_type: MeetingType;
  status: MeetingStatus;
  scheduled_start: string | null; // ISO string, UTC
  duration_minutes: number;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  host_name: string;
  invite_path: string; // e.g. /join/4829150376
}

export interface Participant {
  id: number;
  display_name: string;
  role: "host" | "participant";
  status: "joined" | "left" | "removed";
  is_muted: boolean;
  joined_at: string;
  left_at: string | null;
}

export interface JoinMeetingResponse {
  meeting: Meeting;
  participant: Participant;
}

export interface MeetingValidation {
  exists: boolean;
  joinable: boolean;
  status: MeetingStatus;
  title: string;
}

export interface User {
  id: number;
  full_name: string;
  email: string;
  avatar_url: string | null;
}

export interface ScheduleMeetingInput {
  title: string;
  description?: string;
  scheduled_start: string; // UTC ISO, e.g. 2026-12-20T05:00:00
  duration_minutes: number;
}