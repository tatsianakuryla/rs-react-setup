/**
 * Formats a Unix time (ms) as 24-hour "HH:MM".
 * The locale is fixed because the UI is in English; the time zone defaults to the user's own and
 * can be passed explicitly (tests use it to check the conversion).
 */
export function formatTime(timestamp: number, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone,
  }).format(new Date(timestamp));
}
