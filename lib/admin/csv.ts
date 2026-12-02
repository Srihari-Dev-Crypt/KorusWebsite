export const csvHeader = [
  "performance_key",
  "title",
  "department",
  "event",
  "event_date",
  "performer",
  "roles",
  "instrument",
  "crew",
  "dance_style",
  "songs",
  "notes",
  "published",
] as const;
export function spreadsheetCell(value: unknown): string {
  const text = String(value ?? "");
  return /^[\s\u0000-\u001f]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
}
