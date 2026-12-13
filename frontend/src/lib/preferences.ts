export interface Preferences {
  defaultDuration: number; // minutes
}

const KEY = "meetnow:preferences";
export const DEFAULT_PREFERENCES: Preferences = { defaultDuration: 30 };
export const DURATION_OPTIONS = [15, 30, 45, 60, 90, 120, 180];

export function loadPreferences(): Preferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<Preferences>;
    const d = Number(parsed.defaultDuration);
    return { defaultDuration: DURATION_OPTIONS.includes(d) ? d : 30 };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: Preferences): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false; // storage can be blocked
  }
}