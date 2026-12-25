import {
  CATEGORIES, MAX_NOTES, MILESTONE_KINDS,
                                                                                                     
} from "./types.js";
import { isValidMonthDay, isValidTimeZone, parseISO } from "./dates.js";
import { getCelebration } from "./celebrations.js";

/** Pure state operations. The UI calls these and saves the result; nothing here touches storage. */

export const DEFAULT_SETTINGS           = {
  onboarded: false,
  businessName: "",
  language: "ms",
  timezone: "Asia/Kuala_Lumpur",
  reminderOffsets: [7, 1, 0],
  feb29Rule: "feb28",
  followedCelebrations: [],
};

export function emptyState()           {
  return { version: 1, settings: { ...DEFAULT_SETTINGS }, contacts: [], milestones: [], actions: {}, stats: { waOpened: 0, completed: 0, skipped: 0 } };
}

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// ---------- validation (used for loading saved data and restoring backups) ----------

const isObj = (v         )                               => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v         , max = 200)                     => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

function cleanContact(v         )                 {
  if (!isObj(v)) return null;
  const id = str(v.id, 64);
  const fullName = str(v.fullName, 120);
  if (!id || !fullName) return null;
  let birthday                     ;
  if (isObj(v.birthday)) {
    const { month, day, year } = v.birthday                           ;
    if (typeof month === "number" && typeof day === "number" && isValidMonthDay(month, day)) {
      birthday = { month, day };
      if (typeof year === "number" && Number.isInteger(year) && year >= 1900 && year <= 2100 && !(month === 2 && day === 29 && year % 4 !== 0))
        birthday.year = year;
    }
  }
  const phone = typeof v.phone === "string" && /^\d{8,15}$/.test(v.phone) ? v.phone : undefined;
  const now = new Date().toISOString();
  return {
    id,
    fullName,
    preferredName: str(v.preferredName, 60),
    phone,
    email: str(v.email, 254),
    birthday,
    category: CATEGORIES.includes(v.category                       ) ? (v.category                       ) : "other",
    notes: str(v.notes, MAX_NOTES),
    language: v.language === "ms" || v.language === "en" ? v.language : undefined,
    festiveGreetings: Array.isArray(v.festiveGreetings) ? v.festiveGreetings.filter((k)              => typeof k === "string" && !!getCelebration(k)) : [],
    contactPref: v.contactPref === "ok" || v.contactPref === "do_not_contact" ? v.contactPref : "unknown",
    consentNote: str(v.consentNote, 200),
    isDemo: v.isDemo === true ? true : undefined,
    createdAt: str(v.createdAt, 40) ?? now,
    updatedAt: str(v.updatedAt, 40) ?? now,
  };
}

function cleanMilestone(v         )                   {
  if (!isObj(v)) return null;
  const id = str(v.id, 64);
  const contactId = str(v.contactId, 64);
  const date = typeof v.date === "string" && parseISO(v.date) ? v.date : undefined;
  if (!id || !contactId || !date || !MILESTONE_KINDS.includes(v.kind                     )) return null;
  return { id, contactId, kind: v.kind                     , label: str(v.label, 80), date };
}

/** Accepts anything (saved data, a backup file) and returns a clean state, or an error. */
export function validateState(input         )                                                                                {
  if (!isObj(input) || input.version !== 1) return { ok: false, error: "This is not a Client Moments backup (unknown format or version)." };
  const base = emptyState();
  const s = isObj(input.settings) ? input.settings : {};
  const offsets = Array.isArray(s.reminderOffsets) ? s.reminderOffsets.filter((o)                      => o === 7 || o === 1 || o === 0) : base.settings.reminderOffsets;
  const settings           = {
    onboarded: s.onboarded === true,
    businessName: str(s.businessName, 80) ?? "",
    language: s.language === "en" ? "en" : "ms",
    timezone: typeof s.timezone === "string" && isValidTimeZone(s.timezone) ? s.timezone : base.settings.timezone,
    reminderOffsets: [...new Set(offsets)].sort((a, b) => b - a),
    feb29Rule: s.feb29Rule === "mar1" ? "mar1" : "feb28",
    followedCelebrations: Array.isArray(s.followedCelebrations) ? s.followedCelebrations.filter((k)              => typeof k === "string" && !!getCelebration(k)) : [],
  };
  const rawContacts = Array.isArray(input.contacts) ? input.contacts : [];
  const contacts            = [];
  const ids = new Set        ();
  for (const c of rawContacts.map(cleanContact)) if (c && !ids.has(c.id)) (ids.add(c.id), contacts.push(c));
  const rawMilestones = Array.isArray(input.milestones) ? input.milestones : [];
  const milestones = rawMilestones.map(cleanMilestone).filter((m)                 => !!m && ids.has(m.contactId));
  const actions                      = {};
  if (isObj(input.actions))
    for (const [k, v] of Object.entries(input.actions))
      if (isObj(v) && (v.status === "completed" || v.status === "skipped") && k.length < 200) actions[k] = { status: v.status, at: str(v.at, 40) ?? "" };
  const st = isObj(input.stats) ? input.stats : {};
  const n = (x         ) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
  const stats = { waOpened: n(st.waOpened), completed: n(st.completed), skipped: n(st.skipped), firstUsed: str(st.firstUsed, 40) };
  const dropped = rawContacts.length - contacts.length + (rawMilestones.length - milestones.length);
  return { ok: true, state: { version: 1, settings, contacts, milestones, actions, stats }, dropped };
}

// ---------- operations ----------

const stamp = () => new Date().toISOString();

/** Adds or replaces a contact together with its milestones. */
export function saveContact(state          , contact         , milestones             )           {
  const exists = state.contacts.some((c) => c.id === contact.id);
  const c = { ...contact, updatedAt: stamp() };
  return {
    ...state,
    contacts: exists ? state.contacts.map((x) => (x.id === c.id ? c : x)) : [...state.contacts, c],
    milestones: [...state.milestones.filter((m) => m.contactId !== c.id), ...milestones.map((m) => ({ ...m, contactId: c.id }))],
  };
}

/** Removes contacts, their milestones and their done/skip records. */
export function deleteContacts(state          , ids          )           {
  const gone = new Set(ids);
  const goneMilestones = new Set(state.milestones.filter((m) => gone.has(m.contactId)).map((m) => m.id));
  const actions = Object.fromEntries(
    Object.entries(state.actions).filter(([k]) => {
      const [type, ref] = k.split(":");
      return !((type === "birthday" && gone.has(ref)) || (type === "milestone" && goneMilestones.has(ref)));
    }),
  );
  return {
    ...state,
    contacts: state.contacts.filter((c) => !gone.has(c.id)),
    milestones: state.milestones.filter((m) => !gone.has(m.contactId)),
    actions,
  };
}

export function addContacts(state          , contacts           , milestones             )           {
  return { ...state, contacts: [...state.contacts, ...contacts], milestones: [...state.milestones, ...milestones] };
}

/** Marks a moment completed/skipped, or back to pending (null). Status means "marked by the user", not delivery. */
export function setAction(state          , key        , status                     )           {
  const actions = { ...state.actions };
  const before = actions[key]?.status;
  if (status) actions[key] = { status, at: stamp() };
  else delete actions[key];
  const stats = { ...state.stats };
  if (before !== status) {
    if (before) stats[before] = Math.max(0, stats[before] - 1);
    if (status) stats[status] += 1;
  }
  return { ...state, actions, stats };
}

export function updateSettings(state          , patch                   )           {
  return { ...state, settings: { ...state.settings, ...patch } };
}

export function countWhatsAppOpened(state          )           {
  return { ...state, stats: { ...state.stats, waOpened: state.stats.waOpened + 1, firstUsed: state.stats.firstUsed ?? stamp() } };
}

export const removeDemo = (state          ) => deleteContacts(state, state.contacts.filter((c) => c.isDemo).map((c) => c.id));
