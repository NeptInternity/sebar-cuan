// Display helpers shared by server and browser code.

export function formatRupiah(value: number) {
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

export function formatCount(value: number) {
  if (value >= 1_000_000)
    return `${(value / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(".", ",")} rb`;
  return String(value);
}

// "YYYY-MM-DD" of an instant in a creator's timezone.
export function localDate(instant: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

const OFFSETS: Record<string, string> = {
  "Asia/Jakarta": "+07:00",
  "Asia/Makassar": "+08:00",
  "Asia/Jayapura": "+09:00",
};

// Start of a local calendar day as a Date (Indonesian zones have no DST).
export function startOfLocalDay(date: string, timeZone: string) {
  return new Date(`${date}T00:00:00${OFFSETS[timeZone] ?? "+07:00"}`);
}
