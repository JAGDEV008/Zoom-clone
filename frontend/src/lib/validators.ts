/**
 * Accepts "4829150376", "482-915-0376", "482 915 0376"
 * or a full link like "http://localhost:3000/join/4829150376".
 * Returns the 10-digit code, or null if the input is not valid.
 */
export function extractMeetingCode(input: string): string | null {
  const trimmed = input.trim();
  const fromLink = trimmed.match(/\/join\/([\d\s-]+)/);
  const candidate = (fromLink ? fromLink[1] : trimmed).replace(/[\s-]/g, "");
  return /^\d{10}$/.test(candidate) ? candidate : null;
}

export interface ScheduleFormValues {
  title: string;
  description: string;
  date: string; // "2026-12-20" (local date)
  time: string; // "16:00" (local time)
  duration: string; // minutes, as a string from the <select>
}

export type ScheduleErrors = Partial<Record<keyof ScheduleFormValues, string>>;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Today's date in the user's local timezone, formatted for <input type="date" min=...> */
export function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Converts the user's local date + time into a UTC string the backend expects. */
export function toUtcIso(date: string, time: string): string {
  return new Date(`${date}T${time}`).toISOString().slice(0, 19); // "2026-12-20T10:30:00"
}

export function validateScheduleForm(v: ScheduleFormValues): ScheduleErrors {
  const errors: ScheduleErrors = {};

  if (!v.title.trim()) errors.title = "Meeting title is required";
  else if (v.title.trim().length > 150) errors.title = "Title must be 150 characters or less";

  if (v.description.length > 1000) errors.description = "Description must be 1000 characters or less";

  if (!v.date) errors.date = "Please choose a date";
  if (!v.time) errors.time = "Please choose a time";

  if (v.date && v.time && new Date(`${v.date}T${v.time}`).getTime() < Date.now()) {
    errors.time = "Please choose a time in the future";
  }

  const minutes = Number(v.duration);
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 1440) {
    errors.duration = "Duration must be between 5 and 1440 minutes";
  }

  return errors;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}