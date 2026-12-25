                                                                                       
import { addDays, nextOccurrence, parseISO } from "./dates.js";
import { celebrationName, celebrationsBetween, getCelebration } from "./celebrations.js";
import { MILESTONE_PHRASE } from "./templates.js";

/**
 * Calendar file (iCalendar, RFC 5545) so the phone's own calendar reminds the user,
 * even when the website is closed. No phone numbers or notes go into the file.
 */

                                                          

                             
                 
                       
                               
                                                                      
                  
                                           
             
 

export function displayName(c         , style           )         {
  if (style === "initials")
    return c.fullName.split(/\s+/).filter((w) => /^[\p{L}]/u.test(w) && !/^(bin|binti|bt|b|a\/l|a\/p|al|ap)\.?$/i.test(w)).map((w) => w[0] .toUpperCase()).join("") || "?";
  // No first-word guessing: in many Malaysian names the first word is a surname or "Demo:".
  if (style === "preferred") return c.preferredName?.trim() || c.fullName;
  return c.fullName;
}

/** Escapes TEXT values (RFC 5545 §3.3.11). */
export function icsText(s        )         {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Folds lines longer than 75 octets (UTF-8), never splitting a character. */
export function foldLine(line        )         {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts           = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (bytes + b > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += b;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

const ymd = (iso         ) => iso.replace(/-/g, "");

/** Alarm triggers for all-day events, at 9:00 local time. */
const TRIGGERS                                 = { 7: "-P6DT15H", 1: "-PT15H", 0: "PT9H" };

function alarms(offsets                  , summary        )           {
  return offsets.flatMap((o) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(summary)}`, `TRIGGER:${TRIGGERS[o]}`, "END:VALARM"]);
}

function event(uid        , date         , summary        , stamp        , offsets                  , rrule         )           {
  return [
    "BEGIN:VEVENT",
    `UID:${uid}@client-moments.kaibuilds`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(date)}`,
    `DTEND;VALUE=DATE:${ymd(addDays(date, 1))}`,
    ...(rrule ? [`RRULE:${rrule}`] : []),
    `SUMMARY:${icsText(summary)}`,
    `DESCRIPTION:${icsText("Open Client Moments to prepare a greeting. You send it yourself.")}`,
    "TRANSP:TRANSPARENT",
    ...alarms(offsets, summary),
    "END:VEVENT",
  ];
}

export function buildIcs(state          , opts            )         {
  const stamp = (opts.now ?? new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const offsets = state.settings.reminderOffsets;
  const lines           = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//KaiBuilds//Client Moments//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Client Moments"];
  const contacts = new Map(state.contacts.map((c) => [c.id, c]));

  for (const c of state.contacts) {
    if (!c.birthday) continue;
    const { month, day } = c.birthday;
    const summary = `🎂 ${displayName(c, opts.nameStyle)} — ${opts.lang === "ms" ? "hari jadi" : "birthday"}`;
    if (month === 2 && day === 29) {
      // Last day of February: 29 Feb in leap years, 28 Feb otherwise.
      const start = nextOccurrence(2, 29, opts.today, "feb28");
      lines.push(...event(`birthday-${c.id}`, start, summary, stamp, offsets, "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1"));
    } else lines.push(...event(`birthday-${c.id}`, nextOccurrence(month, day, opts.today), summary, stamp, offsets, "FREQ=YEARLY"));
  }

  for (const m of state.milestones) {
    const c = contacts.get(m.contactId);
    const p = parseISO(m.date);
    if (!c || !p) continue;
    // Start from the first anniversary so the original date itself is not announced.
    const firstAnniversary = addDays(m.date, 1) > opts.today ? addDays(m.date, 1) : opts.today;
    const isFeb29 = p.m === 2 && p.d === 29;
    const start = nextOccurrence(p.m, p.d, firstAnniversary, "feb28");
    const what = m.label?.trim() || MILESTONE_PHRASE[m.kind].en;
    const summary = `🎉 ${displayName(c, opts.nameStyle)} — anniversary: ${what} (since ${p.y})`;
    lines.push(...event(`milestone-${m.id}`, start, summary, stamp, offsets, isFeb29 ? "FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1" : "FREQ=YEARLY"));
  }

  if (opts.includeCelebrations) {
    for (const occ of celebrationsBetween(opts.today, addDays(opts.today, 400), state.settings.followedCelebrations)) {
      const def = getCelebration(occ.key) ;
      const tentative = occ.official?.status === "subject_to_change" ? (opts.lang === "ms" ? " (tarikh mungkin berubah)" : " (date may change)") : "";
      lines.push(...event(`celebration-${occ.key}-${occ.date}`, occ.date, `🎊 ${celebrationName(def, opts.lang ?? "en")}${tentative}`, stamp, offsets));
    }
  }

  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}
