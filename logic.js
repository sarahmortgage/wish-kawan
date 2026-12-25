import { addDays } from "./core/dates.js";
import { buildMoments, contactName } from "./core/moments.js";
import { celebrationGreeting, celebrationName, getCelebration } from "./core/celebrations.js";

/** Pure logic on top of the Client Moments engine: who to wish, and what to say. */

export const LOOKBACK = 7;
export const LOOKAHEAD = 30;
export const DEFAULT_FOLLOWED = [
  "new-year", "chinese-new-year", "hari-raya-aidilfitri", "hari-raya-aidiladha", "deepavali", "christmas", "kaamatan", "gawai",
];

const CLIENT = new Set(["active", "repeat", "vip", "referral", "prospect"]);
export const isClient = (c) => CLIENT.has(c.category);
export const groupOf = (c) => (isClient(c) ? "client" : c.category === "family" ? "family" : "friend");

/** A celebration is wished person by person, so each person gets their own record. */
export const wishKey = (moment, contactId) => (moment.type === "celebration" ? `${moment.key}:${contactId}` : moment.key);

/** Events from the past week to the next month, each with its people. */
export function events(state, today) {
  const byId = new Map(state.contacts.map((c) => [c.id, c]));
  return buildMoments(state, addDays(today, -LOOKBACK), addDays(today, LOOKAHEAD), today)
    .filter((m) => m.type !== "milestone")
    .map((m) => {
      const ids = m.type === "celebration" ? m.contactIds : [m.contactId];
      const people = ids.map((id) => byId.get(id)).filter((c) => c && c.contactPref !== "do_not_contact")
        .map((contact) => ({ contact, key: wishKey(m, contact.id), status: state.actions[wishKey(m, contact.id)]?.status }));
      return { ...m, people, pending: people.filter((p) => !p.status).length };
    })
    .filter((e) => e.type === "celebration" || e.people.length > 0);
}

export function eventTitle(e) {
  return e.type === "celebration" ? celebrationName(getCelebration(e.celebration.key), "ms") : `Hari jadi ${contactName(e.people[0].contact)}`;
}

/** Date (ISO timestamp) this person was last marked as wished. */
export function lastWished(state, contactId) {
  let last;
  for (const [k, a] of Object.entries(state.actions))
    if (a.status === "completed" && k.split(":").includes(contactId) && (!last || a.at > last)) last = a.at;
  return last;
}

/** Ticks a celebration for exactly these people. */
export function setCelebrationPeople(state, key, ids) {
  const on = new Set(ids);
  return {
    ...state,
    contacts: state.contacts.map((c) => {
      if (c.festiveGreetings.includes(key) === on.has(c.id)) return c;
      return { ...c, festiveGreetings: on.has(c.id) ? [...c.festiveGreetings, key] : c.festiveGreetings.filter((k) => k !== key) };
    }),
  };
}

// {n} = name, {g} = greeting for the celebration, e.g. "Selamat Hari Krismas".
const TEXT = {
  birthday: {
    ms: {
      friend: [
        "Selamat hari jadi {n}! 🎂 Semoga sihat, murah rezeki dan happy selalu. 😊",
        "Happy birthday {n}! 🎉 Semoga tahun ni lagi best untuk you. Enjoy your day!",
        "{n}, selamat hari lahir! 🎈 Doa yang baik-baik untuk you dan family.",
      ],
      client: [
        "Selamat hari jadi {n}! 🎂 Semoga sentiasa sihat dan dipermudahkan segala urusan.",
        "{n}, selamat hari lahir! 🎉 Semoga tahun ni bawa banyak rezeki dan berita baik.",
        "Selamat hari jadi {n}! Semoga hari ni penuh dengan kegembiraan bersama family tersayang. 😊",
      ],
    },
    en: {
      friend: [
        "Happy birthday {n}! 🎂 Wishing you good health and lots of happiness. 😊",
        "Happy birthday {n}! 🎉 Hope this year is your best one yet. Enjoy your day!",
        "{n}, happy birthday! 🎈 All the best to you and your family.",
      ],
      client: [
        "Happy birthday {n}! 🎂 Wishing you good health and a smooth year ahead.",
        "{n}, happy birthday! 🎉 May this year bring you plenty of good news.",
        "Happy birthday {n}! Hope you have a wonderful day with your loved ones. 😊",
      ],
    },
  },
  celebration: {
    ms: {
      friend: [
        "{n}, {g}! 🎉 Semoga ceria bersama family tersayang.",
        "Hai {n}! {g} untuk you sekeluarga. 😊 Enjoy cuti!",
        "{g}! Ingat kat you hari ni {n}. Semoga sihat dan happy selalu. 💛",
      ],
      client: [
        "{n}, {g} untuk anda sekeluarga. Semoga sihat dan ceria selalu. 😊",
        "Hai {n}! {g}. Semoga hari ni penuh kegembiraan bersama keluarga tersayang. 🎉",
        "{g} {n}! Salam ingatan dari saya untuk anda sekeluarga.",
      ],
    },
    en: {
      friend: [
        "{n}, {g}! 🎉 Hope you have a lovely time with your family.",
        "Hi {n}! {g} to you and your family. 😊 Enjoy the break!",
        "{g}! Thinking of you today, {n}. Stay happy and healthy. 💛",
      ],
      client: [
        "{n}, {g} to you and your family. Wishing you good health and happiness. 😊",
        "Hi {n}! {g}. Hope your day is filled with joy and good company. 🎉",
        "{g}, {n}! Warm wishes to you and your loved ones.",
      ],
    },
  },
};
export const VARIANTS = 3;

export function wishText({ event, contact, lang, variant = 0, sign = "" }) {
  const list = TEXT[event.type][lang][isClient(contact) ? "client" : "friend"];
  const g = event.type === "celebration" ? celebrationGreeting(getCelebration(event.celebration.key), lang) : "";
  // Function replacements: a "$" in a name must not be treated as a pattern.
  let text = list[variant % list.length].replaceAll("{n}", () => contactName(contact)).replaceAll("{g}", () => g);
  if (event.daysAway < 0) text = `${lang === "ms" ? "Sorry lambat wish! 🙈" : "Sorry for the late wish! 🙈"} ${text}`;
  return sign.trim() ? `${text}\n\n— ${sign.trim()}` : text;
}

const digitsOrName = (c) => c.phone || c.fullName.trim().toLowerCase();

/** Import rows already saved (same number, or same name when there is no number) are left out. */
export function newOnly(rows, contacts) {
  const seen = new Set(contacts.map(digitsOrName));
  return rows.filter((r) => {
    const k = r.phone || r.name.trim().toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function makeContact(row, id, category = "friend") {
  const now = new Date().toISOString();
  return {
    id, fullName: row.name.trim().slice(0, 120), phone: row.phone, birthday: row.birthday, category,
    festiveGreetings: [], contactPref: "unknown", createdAt: now, updatedAt: now,
  };
}
