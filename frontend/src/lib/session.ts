export interface MeetingSession {
  participantId: number;
  displayName: string;
}

const key = (code: string) => `meetnow:session:${code}`;

export function saveSession(code: string, session: MeetingSession): void {
  try {
    sessionStorage.setItem(key(code), JSON.stringify(session));
  } catch {
    /* storage can be blocked (private mode); the room will ask to join again */
  }
}

export function loadSession(code: string): MeetingSession | null {
  try {
    const raw = sessionStorage.getItem(key(code));
    return raw ? (JSON.parse(raw) as MeetingSession) : null;
  } catch {
    return null;
  }
}

export function clearSession(code: string): void {
  try {
    sessionStorage.removeItem(key(code));
  } catch {
    /* ignore */
  }
}