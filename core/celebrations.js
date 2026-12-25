                                                    
import { diffDays, toISO } from "./dates.js";

/**
 * Malaysian celebration calendar.
 *
 * Rules (docs/client-moments/PHASE1_AUDIT.md §4):
 * - Dates that move every year come ONLY from the official list for that year, with its source.
 *   Years without data show "date not published yet" instead of a guess.
 * - Fixed-date celebrations (e.g. 25 Dec) repeat by rule; holiday status is only shown where a year's list confirms it.
 * - Holidays are not the same as celebrations: kind + states say where it is a public holiday.
 * - Nothing here is ever linked to a customer automatically.
 */

                       
                                                                 
                                                                  

export const STATE_NAMES                            = {
  KUL: "WP Kuala Lumpur", LBN: "WP Labuan", PJY: "WP Putrajaya", JHR: "Johor", KDH: "Kedah", KTN: "Kelantan",
  MLK: "Melaka", NSN: "Negeri Sembilan", PHG: "Pahang", PRK: "Perak", PLS: "Perlis", PNG: "Pulau Pinang",
  SBH: "Sabah", SWK: "Sarawak", SGR: "Selangor", TRG: "Terengganu",
};
export const ALL_STATES = Object.keys(STATE_NAMES)               ;

                                 
              
                 
                 
                                                                   
                     
                     
                                                       
                                         
 

export const CELEBRATIONS                   = [
  { key: "new-year", nameEn: "New Year's Day", nameMs: "Tahun Baharu", greetingEn: "Happy New Year", greetingMs: "Selamat Tahun Baharu", fixed: { month: 1, day: 1 } },
  { key: "thaipusam", nameEn: "Thaipusam", nameMs: "Hari Thaipusam", greetingEn: "Happy Thaipusam", greetingMs: "Selamat Hari Thaipusam" },
  { key: "chinese-new-year", nameEn: "Chinese New Year", nameMs: "Tahun Baharu Cina", greetingEn: "Happy Chinese New Year", greetingMs: "Selamat Tahun Baharu Cina" },
  { key: "hari-raya-aidilfitri", nameEn: "Hari Raya Aidilfitri", nameMs: "Hari Raya Aidilfitri", greetingEn: "Selamat Hari Raya Aidilfitri", greetingMs: "Selamat Hari Raya Aidilfitri, maaf zahir dan batin" },
  { key: "hari-raya-aidiladha", nameEn: "Hari Raya Aidiladha", nameMs: "Hari Raya Aidiladha", greetingEn: "Selamat Hari Raya Aidiladha", greetingMs: "Selamat Hari Raya Aidiladha" },
  { key: "wesak", nameEn: "Wesak Day", nameMs: "Hari Wesak", greetingEn: "Happy Wesak Day", greetingMs: "Selamat Hari Wesak" },
  { key: "kaamatan", nameEn: "Pesta Kaamatan", nameMs: "Pesta Kaamatan", greetingEn: "Happy Kaamatan", greetingMs: "Selamat Pesta Kaamatan", fixed: { month: 5, day: 30 } },
  { key: "gawai", nameEn: "Gawai Dayak", nameMs: "Hari Gawai Dayak", greetingEn: "Happy Gawai", greetingMs: "Selamat Hari Gawai", fixed: { month: 6, day: 1 } },
  { key: "awal-muharram", nameEn: "Awal Muharram (Maal Hijrah)", nameMs: "Awal Muharam (Maal Hijrah)", greetingEn: "Salam Maal Hijrah", greetingMs: "Salam Maal Hijrah" },
  { key: "maulidur-rasul", nameEn: "Maulidur Rasul", nameMs: "Maulidur Rasul", greetingEn: "Salam Maulidur Rasul", greetingMs: "Salam Maulidur Rasul" },
  { key: "national-day", nameEn: "National Day", nameMs: "Hari Kebangsaan", greetingEn: "Happy National Day", greetingMs: "Selamat Hari Kebangsaan", fixed: { month: 8, day: 31 } },
  { key: "malaysia-day", nameEn: "Malaysia Day", nameMs: "Hari Malaysia", greetingEn: "Happy Malaysia Day", greetingMs: "Selamat Hari Malaysia", fixed: { month: 9, day: 16 } },
  { key: "deepavali", nameEn: "Deepavali", nameMs: "Hari Deepavali", greetingEn: "Happy Deepavali", greetingMs: "Selamat Hari Deepavali" },
  { key: "christmas", nameEn: "Christmas", nameMs: "Hari Krismas", greetingEn: "Merry Christmas", greetingMs: "Selamat Hari Krismas", fixed: { month: 12, day: 25 } },
];

export const getCelebration = (key        ) => CELEBRATIONS.find((c) => c.key === key);
export const celebrationName = (c                , lang          ) => (lang === "ms" ? c.nameMs : c.nameEn);
export const celebrationGreeting = (c                , lang          ) => (lang === "ms" ? c.greetingMs : c.greetingEn);

                         
             
               
              
               
                       
 

export const SOURCES                         = {
  "jpm-hka-2027": {
    id: "jpm-hka-2027",
    name: "Jadual Hari Kelepasan Am Persekutuan dan Negeri 2027 — Bahagian Kabinet, Perlembagaan dan Perhubungan Antara Kerajaan, Jabatan Perdana Menteri",
    url: "https://www.kabinet.gov.my/storage/2026/08/HKA_2027.pdf",
    page: "https://www.kabinet.gov.my/hari-kelepasan-am/",
    retrievedOn: "2026-11-16",
  },
};

                                              
/** "subject_to_change" = marked * (Tertakluk kepada perubahan) in the official list. */
                                                          

                                  
              
                
                                                                                      
               
                    
                                                        
                      
                     
                   
                
 

const EXCEPT = (...s             ) => ALL_STATES.filter((x) => !s.includes(x));

/** 2027, transcribed from the official JPM list (source above). Checked against the PDF on 2026-11-16. */
export const CELEBRATION_DATES                    = [
  { key: "new-year", date: "2027-01-01", days: 1, kind: "state", states: EXCEPT("JHR", "KDH", "KTN", "PLS", "TRG"), status: "verified", sourceId: "jpm-hka-2027" },
  { key: "thaipusam", date: "2027-01-22", days: 1, kind: "state", states: ["KUL", "PJY", "JHR", "NSN", "PRK", "PNG", "SGR"], status: "verified", sourceId: "jpm-hka-2027" },
  { key: "chinese-new-year", date: "2027-02-06", days: 2, kind: "federal", states: ALL_STATES, status: "verified", sourceId: "jpm-hka-2027" },
  { key: "hari-raya-aidilfitri", date: "2027-03-10", days: 2, kind: "federal", states: ALL_STATES, status: "subject_to_change", sourceId: "jpm-hka-2027", note: "Depends on the moon sighting; may move by a day." },
  { key: "hari-raya-aidiladha", date: "2027-05-17", days: 1, kind: "federal", states: ALL_STATES, status: "subject_to_change", sourceId: "jpm-hka-2027", note: "Second day is a holiday in Kedah, Kelantan, Perlis and Terengganu." },
  { key: "wesak", date: "2027-05-20", days: 1, kind: "federal", states: ALL_STATES, status: "verified", sourceId: "jpm-hka-2027" },
  { key: "kaamatan", date: "2027-05-30", days: 2, kind: "state", states: ["LBN", "SBH"], status: "verified", sourceId: "jpm-hka-2027" },
  { key: "gawai", date: "2027-06-01", days: 2, kind: "state", states: ["SWK"], status: "verified", sourceId: "jpm-hka-2027" },
  { key: "awal-muharram", date: "2027-06-06", days: 1, kind: "federal", states: ALL_STATES, status: "verified", sourceId: "jpm-hka-2027" },
  { key: "maulidur-rasul", date: "2027-08-15", days: 1, kind: "federal", states: ALL_STATES, status: "verified", sourceId: "jpm-hka-2027" },
  { key: "national-day", date: "2027-08-31", days: 1, kind: "federal", states: ALL_STATES, status: "verified", sourceId: "jpm-hka-2027" },
  { key: "malaysia-day", date: "2027-09-16", days: 1, kind: "federal", states: ALL_STATES, status: "verified", sourceId: "jpm-hka-2027" },
  { key: "deepavali", date: "2027-10-28", days: 1, kind: "federal", states: EXCEPT("SWK"), status: "subject_to_change", sourceId: "jpm-hka-2027" },
  { key: "christmas", date: "2027-12-25", days: 1, kind: "federal", states: ALL_STATES, status: "verified", sourceId: "jpm-hka-2027" },
];

/** Years with official data loaded. */
export const DATA_YEARS = [...new Set(CELEBRATION_DATES.map((d) => Number(d.date.slice(0, 4))))].sort();

                                        
              
                
                                                  
                             
                                                                                                      
                     
 

/** Celebrations in [from, to] for the given keys (or all). Variable dates only appear for years with official data. */
export function celebrationsBetween(from         , to         , keys           )                          {
  const wanted = keys ? new Set(keys) : null;
  const out                          = [];
  for (const c of CELEBRATIONS) {
    if (wanted && !wanted.has(c.key)) continue;
    const official = CELEBRATION_DATES.filter((d) => d.key === c.key);
    for (const d of official) if (d.date >= from && d.date <= to) out.push({ key: c.key, date: d.date, official: d, fixedOnly: false });
    if (c.fixed) {
      for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
        if (official.some((d) => d.date.startsWith(`${y}-`))) continue;
        const date = toISO(y, c.fixed.month, c.fixed.day);
        if (date >= from && date <= to) out.push({ key: c.key, date, fixedOnly: true });
      }
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}

/** Variable-date celebrations whose date for `year` is not loaded yet. */
export function missingForYear(year        )                   {
  return CELEBRATIONS.filter((c) => !c.fixed && !CELEBRATION_DATES.some((d) => d.key === c.key && d.date.startsWith(`${year}-`)));
}

/** Validates the data file. Run by tests. */
export function validateCelebrationData(today         )           {
  const errors           = [];
  const keys = new Set(CELEBRATIONS.map((c) => c.key));
  const seen = new Set        ();
  for (const d of CELEBRATION_DATES) {
    const id = `${d.key}@${d.date}`;
    if (!keys.has(d.key)) errors.push(`${id}: unknown celebration`);
    if (!SOURCES[d.sourceId]) errors.push(`${id}: missing source`);
    if (d.states.length === 0) errors.push(`${id}: no states`);
    if (d.days < 1 || d.days > 3) errors.push(`${id}: odd number of days`);
    const yearKey = `${d.key}@${d.date.slice(0, 4)}`;
    if (seen.has(yearKey)) errors.push(`${id}: duplicate for the year`);
    seen.add(yearKey);
    const def = getCelebration(d.key);
    if (def?.fixed && d.date.slice(5) !== toISO(2000, def.fixed.month, def.fixed.day).slice(5))
      errors.push(`${id}: does not match the fixed date`);
  }
  // Warn well before the data runs out: the next year's list must be added by October.
  const lastYear = Math.max(...DATA_YEARS);
  if (diffDays(today, `${lastYear}-10-01`) < 0 && !DATA_YEARS.includes(lastYear + 1))
    errors.push(`Celebration data for ${lastYear + 1} is missing. Add it from the official JPM list.`);
  return errors;
}

