import type {
  JoinMeetingResponse,
  Meeting,
  MeetingValidation,
  Participant,
  ScheduleMeetingInput,
  User,
} from "@/types/meeting";

const rawApiUrl = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"
)
  .trim()
  .replace(/\/+$/, "");

export const API_URL = rawApiUrl.endsWith("/api/v1")
  ? rawApiUrl
  : `${rawApiUrl}/api/v1`;

/** Backend origin (without /api/v1); uploaded photos are served from here. */
export const ASSET_ORIGIN = API_URL.replace(/\/api\/v1\/?$/, "");

export function assetUrl(path: string): string {
  return `${ASSET_ORIGIN}${path}`;
}

/** Error thrown for any failed API call, with a message safe to show to users. */
export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      // headers: { "Content-Type": "application/json", ...options.headers },
      headers:
        options.body instanceof FormData
          ? options.headers
          : { "Content-Type": "application/json", ...options.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Please check your connection and try again.",
      0,
      "NETWORK_ERROR"
    );
  }

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";
    let code = "UNKNOWN_ERROR";
    try {
      const body = await response.json();
      code = body.code ?? code;
      if (typeof body.detail === "string") {
        message = body.detail;
      } else if (Array.isArray(body.detail) && body.detail[0]?.msg) {
        // FastAPI validation errors (422) come as a list
        message = String(body.detail[0].msg).replace(/^Value error, /, "");
      }
    } catch {
      /* response had no JSON body, keep default message */
    }
    throw new ApiError(message, response.status, code);
  }

  return response.json() as Promise<T>;
}

export const api = {
  getCurrentUser: () => apiFetch<User>("/users/me"),

    updateCurrentUser: (fullName: string, email: string) =>
    apiFetch<User>("/users/me", {
      method: "PATCH",
      body: JSON.stringify({ full_name: fullName, email }),
    }),

  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiFetch<User>("/users/me/avatar", { method: "POST", body: form });
  },
  removeAvatar: () => apiFetch<User>("/users/me/avatar", { method: "DELETE" }),

  getUpcomingMeetings: () => apiFetch<Meeting[]>("/meetings/upcoming"),
  getRecentMeetings: () => apiFetch<Meeting[]>("/meetings/recent"),
  getMeeting: (code: string) => apiFetch<Meeting>(`/meetings/${code}`),
  validateMeeting: (code: string) =>
    apiFetch<MeetingValidation>(`/meetings/${code}/validate`),
  createInstantMeeting: (title?: string) =>
    apiFetch<JoinMeetingResponse>("/meetings/instant", {
      method: "POST",
      body: JSON.stringify(title ? { title } : {}),
    }),
  scheduleMeeting: (data: ScheduleMeetingInput) =>
    apiFetch<Meeting>("/meetings/schedule", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  startMeeting: (code: string) =>
  apiFetch<JoinMeetingResponse>(`/meetings/${code}/start`, { method: "POST" }),  

  joinMeeting: (code: string, displayName: string) =>
    apiFetch<JoinMeetingResponse>(`/meetings/${code}/join`, {
      method: "POST",
      body: JSON.stringify({ display_name: displayName }),
    }),
  leaveMeeting: (code: string, participantId: number) =>
    apiFetch<Participant>(`/meetings/${code}/leave`, {
      method: "POST",
      body: JSON.stringify({ participant_id: participantId }),
    }),


    endMeeting: (code: string, actingParticipantId: number) =>
    apiFetch<Meeting>(`/meetings/${code}/end`, {
      method: "POST",
      body: JSON.stringify({ participant_id: actingParticipantId }),
    }),



  getParticipants: (code: string) =>
    apiFetch<Participant[]>(`/meetings/${code}/participants`),
    muteAll: (code: string, actingParticipantId: number) =>
    apiFetch<Participant[]>(`/meetings/${code}/mute-all`, {
      method: "POST",
      body: JSON.stringify({ participant_id: actingParticipantId }),
    }),
  removeParticipant: (code: string, targetId: number, actingParticipantId: number) =>
    apiFetch<Participant>(
      `/meetings/${code}/participants/${targetId}?by=${actingParticipantId}`,
      { method: "DELETE" }
    ),
};
