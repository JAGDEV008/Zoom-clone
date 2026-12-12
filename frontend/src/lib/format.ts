/** Backend sends UTC datetimes without a "Z". Add it so the browser converts correctly. */
export function parseUtc(iso: string): Date {
  const hasTimezone = /Z$|[+-]\d{2}:?\d{2}$/.test(iso);
  return new Date(hasTimezone ? iso : `${iso}Z`);
}

export function formatDate(iso: string): string {
  return parseUtc(iso).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTime(iso: string): string {
  return parseUtc(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

/** 4829150376 -> 482-915-0376 */
export function formatMeetingCode(code: string): string {
  return `${code.slice(0, 3)}-${code.slice(3, 6)}-${code.slice(6)}`;
}

/** Full shareable link, e.g. http://localhost:3000/join/4829150376 */
export function buildInviteLink(code: string): string {
  return `${window.location.origin}/join/${code}`;
}