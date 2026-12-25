import { isValidMonthDay } from "./core/dates.js";
import { normalizePhone } from "./core/phone.js";

/** Reads a phone's contact export (.vcf, versions 2.1, 3.0 and 4.0). Pure: nothing is saved here. */

function decodeQP(s, charset) {
  const bytes = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(s.slice(i + 1, i + 3))) {
      bytes.push(parseInt(s.slice(i + 1, i + 3), 16));
      i += 2;
    } else bytes.push(...new TextEncoder().encode(s[i]));
  }
  try {
    return new TextDecoder(charset || "utf-8").decode(new Uint8Array(bytes));
  } catch {
    return new TextDecoder().decode(new Uint8Array(bytes));
  }
}

const unescape = (s) => s.replace(/\\n/gi, " ").replace(/\\([,;:\\])/g, "$1").trim();

/** 1990-03-15, 19900315, --03-15, --0315, with or without a time. Apple writes year 1604 when there is no year. */
export function parseBday(v) {
  const m = /^(\d{4}|--)-?(\d{2})-?(\d{2})(?:$|[T ])/.exec(v.trim());
  if (!m) return undefined;
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!isValidMonthDay(month, day)) return undefined;
  const year = m[1] === "--" ? 0 : Number(m[1]);
  return year >= 1900 && year <= 2100 ? { month, day, year } : { month, day };
}

/** The best WhatsApp candidate: a Malaysian mobile first, then an overseas number, then anything valid. */
export function bestPhone(list) {
  const ok = list.map((t) => normalizePhone(t.replace(/[^\d+]/g, ""))).filter((p) => p.ok);
  return (ok.find((p) => p.kind === "my-mobile") ?? ok.find((p) => p.kind === "international") ?? ok[0])?.digits;
}

/** @returns {{name:string, phone?:string, birthday?:{month:number,day:number,year?:number}}[]} */
export function parseVcards(text) {
  const raw = text.split(/\r\n|\n|\r/);
  const out = [];
  let card = null;
  for (let i = 0; i < raw.length; i++) {
    let line = raw[i];
    const head = line.slice(0, line.indexOf(":") + 1).toUpperCase();
    // Join lines the exporter wrapped: "=" at the end for quoted-printable, a leading space for the rest.
    if (head.includes("QUOTED-PRINTABLE")) while (line.endsWith("=") && i + 1 < raw.length) line = line.slice(0, -1) + raw[++i];
    else if (!/^(PHOTO|LOGO|SOUND|KEY)\b/.test(head)) while (/^[ \t]/.test(raw[i + 1] ?? "")) line += raw[++i].slice(1);

    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const [prop, ...params] = line.slice(0, colon).split(";");
    const key = prop.split(".").pop().toUpperCase();
    let value = line.slice(colon + 1);
    if (key === "BEGIN" && /^vcard$/i.test(value.trim())) {
      card = { tels: [] };
      continue;
    }
    if (!card) continue;
    if (params.some((p) => /quoted-printable/i.test(p))) value = decodeQP(value, params.find((p) => /^charset=/i.test(p))?.slice(8));
    if (key === "FN") card.fn = unescape(value);
    else if (key === "N") {
      const [last = "", first = "", mid = ""] = value.split(/(?<!\\);/).map(unescape);
      card.n = [first, mid, last].filter(Boolean).join(" ");
    } else if (key === "ORG") card.org = unescape(value.split(/(?<!\\);/)[0]);
    else if (key === "TEL") card.tels.push(value.replace(/^tel:/i, ""));
    else if (key === "BDAY") card.birthday = parseBday(value);
    else if (key === "END") {
      const name = (card.fn || card.n || card.org || "").slice(0, 120);
      if (name) out.push({ name, phone: bestPhone(card.tels), birthday: card.birthday });
      card = null;
    }
  }
  return out;
}
