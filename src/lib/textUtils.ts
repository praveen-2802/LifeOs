export const MONTHS: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
  may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8,
  september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
};

export const ISO_DATE = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
export const SLASH_DATE = /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/g;
export const MONTH_DAY = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t)?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/gi;

const STOP_SENTENCES = /^(?:page \d+|\d+\s*\/\s*\d+|table of contents|\d+\s*\|?\s*$.*)/i;

export function cleanText(raw: string): string {
  return raw
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9])|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20 && !STOP_SENTENCES.test(s));
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function buildIso(year: number, month: number, day: number): string | null {
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  const y = year < 100 ? 2000 + year : year;
  if (y < 1900 || y > 2100) return null;
  return `${y}-${pad(month + 1)}-${pad(day)}`;
}

/** Parse a single date string in any supported format; returns ISO or null. */
export function parseDate(raw: string): string | null {
  const s = raw.trim();
  let m: RegExpExecArray | null;

  ISO_DATE.lastIndex = 0;
  if ((m = ISO_DATE.exec(s))) return m[0];

  SLASH_DATE.lastIndex = 0;
  if ((m = SLASH_DATE.exec(s))) {
    const a = parseInt(m[1], 10);
    const b = parseInt(m[2], 10);
    const year = parseInt(m[3], 10);
    // Assume month/day/year; swap when the first number cannot be a month
    const month = a > 12 ? b : a;
    const day = a > 12 ? a : b;
    return buildIso(year, month - 1, day);
  }

  MONTH_DAY.lastIndex = 0;
  if ((m = MONTH_DAY.exec(s))) {
    const month = MONTHS[m[1].toLowerCase()];
    const day = parseInt(m[2], 10);
    const year = m[3] ? parseInt(m[3], 10) : new Date().getFullYear();
    return buildIso(year, month, day);
  }

  return null;
}

/** Extract all unique dates from text as ISO strings. */
export function allDatesIn(text: string): string[] {
  const found = new Set<string>();
  for (const d of allDatesWithContext(text)) found.add(d.date);
  return Array.from(found);
}

export interface DateWithContext {
  date: string;
  context: string;
}

/** Extract unique dates with a snippet of surrounding text. */
export function allDatesWithContext(text: string): DateWithContext[] {
  const found = new Map<string, string>();
  for (const sentence of sentences(text)) {
    const regexes = [ISO_DATE, SLASH_DATE, MONTH_DAY];
    for (const re of regexes) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(sentence)) !== null) {
        const iso = parseDate(m[0]);
        if (iso && !found.has(iso)) {
          const before = sentence.slice(Math.max(0, m.index - 80), m.index).trim();
          const after = sentence.slice(m.index + m[0].length).trim();
          found.set(iso, (before || after).replace(/\s+/g, ' ').slice(0, 120));
        }
      }
    }
  }
  return Array.from(found, ([date, context]) => ({ date, context }));
}
