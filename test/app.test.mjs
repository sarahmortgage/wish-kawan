import assert from "node:assert/strict";
import { test } from "node:test";
import { bestPhone, parseBday, parseVcards } from "../public/vcard.js";
import { DEFAULT_FOLLOWED, events, eventTitle, lastWished, makeContact, newOnly, setCelebrationPeople, wishText, VARIANTS } from "../public/logic.js";
import { addContacts, emptyState, setAction, updateSettings, validateState } from "../public/core/state.js";
import { buildIcs } from "../public/core/ics.js";

const base = (...contacts) => addContacts(updateSettings(emptyState(), { followedCelebrations: DEFAULT_FOLLOWED }), contacts, []);
const person = (id, name, extra = {}) => ({ ...makeContact({ name, phone: "60123456789" }, id), ...extra });

test("vCard: iPhone 3.0 with folded name, grouped phone and year-less birthday", () => {
  const vcf = "BEGIN:VCARD\r\nVERSION:3.0\r\nN:Ahmad;Siti;;;\r\nFN:Siti Ah\r\n mad\r\nitem1.TEL;type=pref:+60 12-345 6789\r\nBDAY;X-APPLE-OMIT-YEAR=1604:1604-03-15\r\nPHOTO;ENCODING=b:AAAA\r\n BBBB\r\nEND:VCARD\r\n";
  assert.deepEqual(parseVcards(vcf), [{ name: "Siti Ahmad", phone: "60123456789", birthday: { month: 3, day: 15 } }]);
});

test("vCard: Android 2.1 quoted-printable, soft line break, several numbers", () => {
  const vcf = "BEGIN:VCARD\nVERSION:2.1\nFN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=E9=99=88=\n=20Tan\nTEL;WORK:03-12345678\nTEL;CELL:011-23456789\nBDAY:19900202\nEND:VCARD\nBEGIN:VCARD\nTEL:1\nEND:VCARD";
  assert.deepEqual(parseVcards(vcf), [{ name: "陈 Tan", phone: "601123456789", birthday: { month: 2, day: 2, year: 1990 } }]);
});

test("birthday formats", () => {
  assert.deepEqual(parseBday("--0229"), { month: 2, day: 29 });
  assert.deepEqual(parseBday("--12-25"), { month: 12, day: 25 });
  assert.deepEqual(parseBday("1985-07-09T00:00:00Z"), { month: 7, day: 9, year: 1985 });
  assert.equal(parseBday("1985-13-09"), undefined);
  assert.equal(bestPhone(["999", "0312345678"]), "60312345678");
});

test("Christmas is wished person by person, and only for ticked people", () => {
  let s = base(person("a", "Daniel"), person("b", "Mei"), person("c", "Siti"));
  s = setCelebrationPeople(s, "christmas", ["a", "b"]);
  let xmas = events(s, "2026-12-25").find((e) => e.celebration?.key === "christmas");
  assert.equal(eventTitle(xmas), "Hari Krismas");
  assert.deepEqual(xmas.people.map((p) => p.contact.id), ["a", "b"]);
  s = setAction(s, xmas.people[0].key, "completed");
  xmas = events(s, "2026-12-26").find((e) => e.celebration?.key === "christmas");
  assert.equal(xmas.pending, 1);
  assert.equal(xmas.daysAway, -1);
  assert.ok(lastWished(s, "a"));
  assert.equal(lastWished(s, "b"), undefined);
  // Survives saving and restoring.
  const back = validateState(JSON.parse(JSON.stringify(s)));
  assert.ok(back.ok && back.dropped === 0);
  assert.equal(events(back.state, "2026-12-26").find((e) => e.celebration?.key === "christmas").pending, 1);
  // Unticking.
  assert.deepEqual(setCelebrationPeople(s, "christmas", ["b"]).contacts.map((c) => c.festiveGreetings.length), [0, 1, 0]);
});

test("birthdays cross the new year; do-not-contact is left out; friend group is kept", () => {
  const s = base(person("a", "Ali", { birthday: { month: 1, day: 3 } }), person("b", "Bob", { birthday: { month: 1, day: 3 }, contactPref: "do_not_contact" }));
  const b = events(s, "2026-12-25").filter((e) => e.type === "birthday");
  assert.equal(b.length, 1);
  assert.equal(b[0].daysAway, 9);
  assert.equal(validateState(s).state.contacts[0].category, "friend");
});

test("wish text: every variant is complete, late wishes say so, names are literal", () => {
  let s = base(person("a", "Kak $& Siti", { birthday: { month: 12, day: 25 } }), person("b", "Tan", { category: "active", birthday: { month: 12, day: 25 } }));
  s = setCelebrationPeople(s, "christmas", ["a", "b"]);
  const seen = new Set();
  for (const e of events(s, "2026-12-25").filter((x) => x.date === "2026-12-25"))
    for (const { contact } of e.people) for (const lang of ["ms", "en"]) for (let v = 0; v < VARIANTS; v++) {
      const t = wishText({ event: e, contact, lang, variant: v });
      assert.ok(t.includes(contact.fullName) && !/[{}]/.test(t), t);
      seen.add(t);
    }
  assert.equal(seen.size, 2 * 2 * 2 * VARIANTS);
  const late = events(s, "2026-12-27").find((e) => e.type === "birthday");
  assert.match(wishText({ event: late, contact: late.people[0].contact, lang: "ms", sign: "Sarah" }), /^Sorry lambat wish.*\n\n— Sarah$/s);
});

test("import skips people already saved and repeats in the file", () => {
  const rows = [{ name: "Ali", phone: "60123456789" }, { name: "Abu", phone: "60111" }, { name: "Abu 2", phone: "60111" }, { name: "Cik" }];
  assert.deepEqual(newOnly(rows, [person("a", "Ali Lama")]).map((r) => r.name), ["Abu", "Cik"]);
});

test("calendar file is in Malay and holds no phone number", () => {
  const s = base(person("a", "Ali", { birthday: { month: 1, day: 3 } }));
  const ics = buildIcs(s, { today: "2026-12-25", nameStyle: "preferred", includeCelebrations: true, lang: "ms" });
  assert.match(ics, /Ali — hari jadi/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270103/);
  assert.match(ics, /Hari Krismas/);
  assert.ok(!ics.includes("60123456789"));
});
