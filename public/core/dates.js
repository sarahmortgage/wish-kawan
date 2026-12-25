                                                                         

/** Date helpers that work on YYYY-MM-DD strings. Arithmetic uses UTC so no timezone can shift a day. */

export const isLeap = (y        ) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function daysInMonth(y        , m        )         {
  return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] ?? 0;
}

export function isValidDate(y        , m        , d        )          {
  return Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d) && y >= 1 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
}

/** Month/day without a year: 29 Feb is allowed. */
export function isValidMonthDay(m        , d        )          {
  return isValidDate(2000, m, d);
}

const pad = (n        , w = 2) => String(n).padStart(w, "0");

export function toISO(y        , m        , d        )          {
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

export function parseISO(s        )                                             {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  return isValidDate(y, m, d) ? { y, m, d } : null;
}

const toUtc = (iso         ) => {
  const p = parseISO(iso);
  if (!p) throw new Error(`Invalid date: ${iso}`);
  return Date.UTC(p.y, p.m - 1, p.d);
};

const DAY = 86_400_000;

export function addDays(iso         , n        )          {
  const t = new Date(toUtc(iso) + n * DAY);
  return toISO(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** Whole days from a to b (positive when b is later). */
export function diffDays(a         , b         )         {
  return Math.round((toUtc(b) - toUtc(a)) / DAY);
}

/** Today's date in the given IANA timezone (default Malaysia). */
export function todayIn(timeZone = "Asia/Kuala_Lumpur", now       = new Date())          {
  let parts                           ;
  try {
    parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  }
  const get = (t        ) => Number(parts.find((p) => p.type === t)?.value);
  return toISO(get("year"), get("month"), get("day"));
}

/** Local calendar date of a stored timestamp (e.g. "marked done at"), in the user's timezone. */
export function localDateOf(timestamp        , timeZone = "Asia/Kuala_Lumpur")                 {
  const t = new Date(timestamp);
  return Number.isNaN(t.getTime()) ? null : todayIn(timeZone, t);
}

export function isValidTimeZone(tz        )          {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * The date a yearly event (birthday, anniversary) falls on in a given year.
 * 29 Feb in a non-leap year moves to 28 Feb or 1 Mar depending on the user's setting.
 */
export function occurrenceInYear(month        , day        , year        , rule            = "feb28")          {
  if (month === 2 && day === 29 && !isLeap(year)) return rule === "mar1" ? toISO(year, 3, 1) : toISO(year, 2, 28);
  return toISO(year, month, day);
}

/** Next occurrence on or after `from`. */
export function nextOccurrence(month        , day        , from         , rule            = "feb28")          {
  const y = Number(from.slice(0, 4));
  const thisYear = occurrenceInYear(month, day, y, rule);
  return thisYear >= from ? thisYear : occurrenceInYear(month, day, y + 1, rule);
}

/** All occurrences in [from, to] (inclusive), e.g. for a dashboard window. */
export function occurrencesBetween(month        , day        , from         , to         , rule            = "feb28")            {
  const out            = [];
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
    const d = occurrenceInYear(month, day, y, rule);
    if (d >= from && d <= to) out.push(d);
  }
  return out;
}

/** Completed years on an anniversary occurrence: started 2024-05-10, occurrence 2027-05-10 → 3. */
export function completedYears(start         , occurrence         )         {
  return Number(occurrence.slice(0, 4)) - Number(start.slice(0, 4));
}

export function ordinal(n        , lang          )         {
  if (lang === "ms") return `ke-${n}`;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" }                          )[n % 10] ?? "th"}`;
}

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_MS = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
const DAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAYS_MS = ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"];

export function weekday(iso         )         {
  return new Date(toUtc(iso)).getUTCDay();
}

/** "Sat, 6 Feb 2027". Built by hand so output is identical on every device. */
export function formatDate(iso         , lang           = "en", withYear = true, withWeekday = true)         {
  const p = parseISO(iso);
  if (!p) return iso;
  const months = lang === "ms" ? MONTHS_MS : MONTHS_EN;
  const days = lang === "ms" ? DAYS_MS : DAYS_EN;
  const core = `${p.d} ${months[p.m - 1]}${withYear ? ` ${p.y}` : ""}`;
  return withWeekday ? `${days[weekday(iso)]}, ${core}` : core;
}

export function formatMonthDay(b          , lang           = "en")         {
  const months = lang === "ms" ? MONTHS_MS : MONTHS_EN;
  return `${b.day} ${months[b.month - 1]}${b.year ? ` ${b.year}` : ""}`;
}

export function monthName(m        , lang           = "en")         {
  const en = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const ms = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
  return (lang === "ms" ? ms : en)[m - 1] ?? "";
}

/** "today", "tomorrow", "in 5 days", "3 days ago". */
export function relativeDays(n        )         {
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  return n > 0 ? `In ${n} days` : `${-n} days ago`;
}

/** Last day of the month containing iso. */
export function endOfMonth(iso         )          {
  const p = parseISO(iso) ;
  return toISO(p.y, p.m, daysInMonth(p.y, p.m));
}
