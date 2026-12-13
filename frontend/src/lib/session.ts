export interface MeetingSession {
  participantId: number;
  displayName: string;
}

const key = (code: string) => `meetnow:session:${code}`;
export const SESSION_EVENT = "meetnow:session-updated";

export function readRawSession(code: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return sessionStorage.getItem(key(code));
  } catch {
    return null;
  }
}

export function parseSession(raw: string | null | undefined): MeetingSession | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as MeetingSession;
  } catch {
    return null;
  }
}

export function saveSession(code: string, session: MeetingSession): void {
  try {
    sessionStorage.setItem(key(code), JSON.stringify(session));
    window.dispatchEvent(new Event(SESSION_EVENT));
  } catch {
    /* storage can be blocked (private mode); the room will ask to join again */
  }
}

export function loadSession(code: string): MeetingSession | null {
  return parseSession(readRawSession(code));
}

export function clearSession(code: string): void {
  try {
    sessionStorage.removeItem(key(code));
    window.dispatchEvent(new Event(SESSION_EVENT));
  } catch {
    /* ignore */
  }
}
