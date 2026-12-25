import { addDays, formatDate, formatMonthDay, isValidMonthDay, localDateOf, monthName, todayIn } from "./core/dates.js";
import { CELEBRATIONS, celebrationName, celebrationsBetween, getCelebration } from "./core/celebrations.js";
import { formatPhone, normalizePhone, whatsappLink } from "./core/phone.js";
import { contactName } from "./core/moments.js";
import { addContacts, deleteContacts, emptyState, newId, saveContact, setAction, updateSettings, validateState } from "./core/state.js";
import { clearAll, loadRaw, requestPersistence, saveRaw } from "./core/store.js";
import { buildIcs } from "./core/ics.js";
import { DEFAULT_FOLLOWED, events, eventTitle, groupOf, lastWished, makeContact, newOnly, setCelebrationPeople, VARIANTS, wishText } from "./logic.js";
import { bestPhone, parseVcards } from "./vcard.js";

const $ = (id) => document.getElementById(id);
const GROUPS = { friend: "Kawan", client: "Klien", family: "Keluarga" };
const GROUP_CATEGORY = { friend: "friend", client: "active", family: "family" };

/** Builds elements with text only, so a contact's name can never run as HTML. */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "value" || k === "checked") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
const btn = (label, onclick, cls = "") => h("button", { type: "button", class: `btn ${cls}`, onclick }, label);

// ---------- state ----------
const fresh = () => updateSettings(emptyState(), { onboarded: true, followedCelebrations: [...DEFAULT_FOLLOWED] });
let state = fresh();
let canSave = false;
let tab = "home";
let query = "";
let filter = "all";
let today = todayIn();

function commit(next) {
  state = next;
  if (canSave) saveRaw(state).catch(() => toast("Tak dapat simpan dalam phone. Buat backup sekarang."));
  render();
}

let toastTimer;
function toast(msg) {
  $("toast").textContent = msg;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 3500);
}

// ---------- bottom sheet ----------
const sheet = $("sheet");
function openSheet(title, ...content) {
  sheet.replaceChildren(
    h("div", { class: "sheet-head" }, h("h2", {}, title), h("button", { type: "button", class: "x", "aria-label": "Tutup", onclick: closeSheet }, "✕")),
    ...content,
  );
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const closeSheet = () => sheet.close();
sheet.addEventListener("click", (e) => e.target === sheet && closeSheet());

const when = (n) => (n === 0 ? "Hari ini" : n === 1 ? "Esok" : n === -1 ? "Semalam" : n > 0 ? `${n} hari lagi` : `${-n} hari lepas`);

// ---------- Hari Ini ----------
function eventCard(e) {
  const isCel = e.type === "celebration";
  const key = isCel ? e.celebration.key : null;
  const tentative = e.celebration?.official?.status === "subject_to_change";
  return h("section", { class: `card ${e.daysAway === 0 ? "today" : ""}` },
    h("div", { class: "row" },
      h("span", { class: "emoji", "aria-hidden": "true" }, isCel ? "🎊" : "🎂"),
      h("div", { class: "grow" },
        h("h3", {}, eventTitle(e)),
        h("p", { class: "muted" }, `${when(e.daysAway)} · ${formatDate(e.date, "ms", false)}${tentative ? " · tarikh mungkin berubah" : ""}`)),
      isCel && btn(e.people.length ? "Ubah" : "Pilih orang", () => pickPeople(key), "small")),
    isCel && !e.people.length && h("p", { class: "muted" }, "Belum pilih sesiapa untuk perayaan ini."),
    e.people.map((p) => h("div", { class: "person" },
      h("div", { class: "grow" }, h("b", {}, contactName(p.contact)), h("span", { class: "tag" }, GROUPS[groupOf(p.contact)])),
      p.status
        ? h("button", { type: "button", class: "done", "aria-label": `Batal tanda untuk ${contactName(p.contact)}`, onclick: () => commit(setAction(state, p.key, null)) }, p.status === "completed" ? "✓ Dah wish" : "Skip")
        : e.daysAway > 1 ? null // too early: the button appears from the day before
          : btn("Wish", () => wishSheet(e, p), "small primary"))));
}

function homeView() {
  const all = events(state, today);
  const late = all.filter((e) => e.daysAway < 0 && e.pending > 0);
  const now = all.filter((e) => e.daysAway === 0);
  const soon = all.filter((e) => e.daysAway > 0);
  const out = [h("p", { class: "date" }, formatDate(today, "ms"))];
  if (!state.contacts.length)
    out.push(h("section", { class: "card" }, h("h3", {}, "Mula dengan 10 orang penting"),
      h("p", { class: "muted" }, "Tak perlu masukkan semua contact. Pilih kawan dan klien yang you betul-betul nak ingat."),
      h("div", { class: "stack" }, importButtons())));
  out.push(h("h2", {}, "Hari ini"));
  out.push(...(now.length ? now.map(eventCard) : [h("p", { class: "muted" }, "Tiada apa-apa hari ini. 😊")]));
  if (late.length) out.push(h("h2", {}, "Terlepas, masih boleh wish"), ...late.map(eventCard));
  out.push(h("h2", {}, "30 hari akan datang"));
  out.push(...(soon.length ? soon.map(eventCard) : [h("p", { class: "muted" }, "Belum ada.")]));
  return out;
}

function wishSheet(e, p) {
  let contact = p.contact;
  let lang = contact.language ?? state.settings.language;
  // Start each person on a different line, so friends in one group don't all get the same text.
  let variant = [...contact.id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % VARIANTS;
  const box = h("textarea", { rows: 6, "aria-label": "Ayat wish" });
  const fill = () => { box.value = wishText({ event: e, contact, lang, variant, sign: state.settings.businessName }); };
  fill();
  const nick = h("input", { type: "text", value: contact.preferredName ?? "", maxlength: 60, placeholder: "cth. Kak Siti", onchange: () => {
    contact = { ...contact, preferredName: nick.value.trim() || undefined };
    commit(saveContact(state, contact, state.milestones.filter((m) => m.contactId === contact.id)));
    fill();
  } });
  const finish = (status, msg) => { commit(setAction(state, p.key, status)); closeSheet(); toast(msg); };
  const doneBtn = btn("✓ Dah hantar", () => finish("completed", "Siap! Dah ditanda."), "wide");
  const wa = h("a", { class: "btn wa wide", target: "_blank", rel: "noopener noreferrer", onclick: () => {
    wa.href = contact.phone ? whatsappLink(contact.phone, box.value) : `https://wa.me/?text=${encodeURIComponent(box.value)}`;
    doneBtn.classList.add("primary");
  } }, "Buka WhatsApp");
  wa.href = "https://wa.me/";
  openSheet(`Wish ${contactName(contact)}`,
    h("p", { class: "muted" }, `${eventTitle(e)}${contact.phone ? ` · ${formatPhone(contact.phone)}` : " · tiada nombor, WhatsApp akan minta you pilih chat"}`),
    h("label", {}, "Nama panggilan", nick),
    box,
    h("div", { class: "row" },
      btn("🔄 Ayat lain", () => { variant = (variant + 1) % VARIANTS; fill(); }, "small"),
      btn("BM / EN", () => { lang = lang === "ms" ? "en" : "ms"; fill(); }, "small"),
      btn("Salin", async () => {
        try { await navigator.clipboard.writeText(box.value); toast("Dah disalin."); } catch { box.select(); toast("Tekan lama pada ayat untuk salin."); }
      }, "small")),
    h("div", { class: "stack" }, wa, doneBtn, btn("Tak perlu wish kali ini", () => finish("skipped", "Okay, skip."), "ghost wide")),
    h("p", { class: "muted small-text" }, "App ini tak hantar sendiri. You semak dan tekan send dalam WhatsApp."));
}

/** Tick list used for celebrations and imports. */
function tickList(items, selected, labelOf, subOf) {
  const list = h("div", { class: "ticks" });
  const search = h("input", { type: "search", placeholder: "Cari nama…", "aria-label": "Cari nama", oninput: draw });
  const LIMIT = 150;
  function draw() {
    const q = search.value.trim().toLowerCase();
    const hits = items.filter((i) => !q || labelOf(i).toLowerCase().includes(q));
    list.replaceChildren(
      ...hits.slice(0, LIMIT).map((i) => h("label", { class: "tick" },
        h("input", { type: "checkbox", checked: selected.has(i), onchange: (ev) => (ev.target.checked ? selected.add(i) : selected.delete(i)) }),
        h("span", { class: "grow" }, h("b", {}, labelOf(i)), h("small", {}, subOf(i))))),
      ...(hits.length > LIMIT ? [h("p", { class: "muted" }, `${hits.length - LIMIT} lagi. Guna carian untuk cari nama.`)] : []),
      ...(hits.length ? [] : [h("p", { class: "muted" }, "Tiada nama.")]));
  }
  draw();
  return [search, list];
}

function pickPeople(key) {
  if (!state.contacts.length) {
    tab = "people";
    render();
    return toast("Tambah orang dulu, lepas tu pilih siapa nak wish.");
  }
  const people = [...state.contacts].sort((a, b) => a.fullName.localeCompare(b.fullName));
  const selected = new Set(people.filter((c) => c.festiveGreetings.includes(key)));
  openSheet(celebrationName(getCelebration(key), "ms"),
    h("p", { class: "muted" }, "Tick siapa yang you nak wish. Pilihan ini kekal untuk tahun depan."),
    ...tickList(people, selected, (c) => c.fullName, (c) => GROUPS[groupOf(c)]),
    h("div", { class: "stick" }, btn("Simpan", () => {
      let next = setCelebrationPeople(state, key, [...selected].map((c) => c.id));
      if (selected.size && !next.settings.followedCelebrations.includes(key))
        next = updateSettings(next, { followedCelebrations: [...next.settings.followedCelebrations, key] });
      commit(next);
      closeSheet();
    }, "primary wide")));
}

// ---------- Orang ----------
function importButtons() {
  const file = h("input", { type: "file", accept: ".vcf,text/vcard,text/x-vcard", class: "hidden", onchange: async () => {
    const f = file.files[0];
    file.value = "";
    if (!f) return;
    if (f.size > 60_000_000) return toast("Fail terlalu besar.");
    try { chooseImported(parseVcards(await f.text())); } catch { toast("Fail tak dapat dibaca."); }
  } });
  const out = [];
  if ("contacts" in navigator && "ContactsManager" in window)
    out.push(btn("📱 Pilih dari phonebook", async () => {
      try {
        const got = await navigator.contacts.select(["name", "tel"], { multiple: true });
        const rows = got.map((c) => ({ name: (c.name?.[0] ?? "").trim(), phone: bestPhone(c.tel ?? []) })).filter((r) => r.name);
        if (rows.length) chooseImported(rows, true);
      } catch { toast("Phonebook tak dapat dibuka."); }
    }, "primary wide"));
  out.push(btn("📇 Import fail contact (.vcf)", () => file.click(), "wide"), btn("✍️ Tambah sendiri", () => editSheet(), "wide"), file);
  return out;
}

function chooseImported(rows, preselect = false) {
  const items = newOnly(rows, state.contacts).sort((a, b) => a.name.localeCompare(b.name));
  if (!items.length) return toast(rows.length ? "Semua dah ada dalam senarai." : "Tiada contact dalam fail ini.");
  const selected = new Set(preselect ? items : []);
  const group = h("select", { "aria-label": "Kumpulan" }, Object.entries(GROUPS).map(([v, l]) => h("option", { value: v }, l)));
  openSheet("Pilih orang penting",
    h("p", { class: "muted" }, `${items.length} contact baru. Yang tak ditick tidak disimpan.`),
    h("label", {}, "Masukkan sebagai", group),
    ...tickList(items, selected, (r) => r.name, (r) => [r.phone ? formatPhone(r.phone) : "tiada nombor", r.birthday && `🎂 ${formatMonthDay({ month: r.birthday.month, day: r.birthday.day }, "ms")}`].filter(Boolean).join(" · ")),
    h("div", { class: "stick" }, btn("Tambah yang dipilih", () => {
      if (!selected.size) return toast("Tick sekurang-kurangnya seorang.");
      commit(addContacts(state, [...selected].map((r) => makeContact(r, newId(), GROUP_CATEGORY[group.value])), []));
      closeSheet();
      toast(`${selected.size} orang ditambah.`);
    }, "primary wide")));
}

function editSheet(contact) {
  const c = contact ?? makeContact({ name: "" }, newId());
  const text = (value, attrs = {}) => h("input", { type: "text", value: value ?? "", ...attrs });
  const name = text(c.fullName, { maxlength: 120, autocomplete: "off" });
  const nick = text(c.preferredName, { maxlength: 60, placeholder: "cth. Kak Siti" });
  const phone = text(c.phone ? formatPhone(c.phone) : "", { type: "tel", placeholder: "012-345 6789" });
  const pick = (value, options, label) => {
    const s = h("select", { "aria-label": label }, options.map(([v, l]) => h("option", { value: v }, l)));
    s.value = String(value);
    return s;
  };
  const day = pick(c.birthday?.day ?? "", [["", "Hari"], ...Array.from({ length: 31 }, (_, i) => [i + 1, i + 1])], "Hari lahir: hari");
  const month = pick(c.birthday?.month ?? "", [["", "Bulan"], ...Array.from({ length: 12 }, (_, i) => [i + 1, monthName(i + 1, "ms")])], "Hari lahir: bulan");
  const group = pick(groupOf(c), Object.entries(GROUPS), "Kumpulan");
  const lang = pick(c.language ?? "", [["", "Ikut biasa"], ["ms", "BM"], ["en", "English"]], "Bahasa");
  const fest = CELEBRATIONS.map((f) => [f.key, h("input", { type: "checkbox", checked: c.festiveGreetings.includes(f.key) }), f]);
  const err = h("p", { class: "error", role: "alert" });
  const save = () => {
    const fail = (m) => { err.textContent = m; };
    if (!name.value.trim()) return fail("Isi nama dulu.");
    let digits;
    if (phone.value.trim()) {
      const p = normalizePhone(phone.value);
      if (!p.ok) return fail("Nombor telefon tak betul. Semak semula.");
      digits = p.digits;
    }
    let birthday;
    if (day.value || month.value) {
      const d = Number(day.value), m = Number(month.value);
      if (!isValidMonthDay(m, d)) return fail("Tarikh lahir tak lengkap atau tak wujud.");
      birthday = { ...(c.birthday?.year && !(m === 2 && d === 29) ? { year: c.birthday.year } : {}), month: m, day: d };
    }
    const next = {
      ...c, fullName: name.value.trim(), preferredName: nick.value.trim() || undefined, phone: digits, birthday,
      category: group.value === groupOf(c) ? c.category : GROUP_CATEGORY[group.value],
      language: lang.value || undefined, festiveGreetings: fest.filter(([, box]) => box.checked).map(([k]) => k),
    };
    let s = saveContact(state, next, state.milestones.filter((m) => m.contactId === c.id));
    const missing = next.festiveGreetings.filter((k) => !s.settings.followedCelebrations.includes(k));
    if (missing.length) s = updateSettings(s, { followedCelebrations: [...s.settings.followedCelebrations, ...missing] });
    commit(s);
    closeSheet();
    toast("Disimpan.");
  };
  openSheet(contact ? "Ubah" : "Tambah orang",
    h("label", {}, "Nama", name), h("label", {}, "Nama panggilan (untuk ayat wish)", nick), h("label", {}, "Nombor WhatsApp", phone),
    h("label", {}, "Kumpulan", group),
    h("div", { class: "field" }, "Hari jadi", h("div", { class: "row" }, day, month)),
    h("div", { class: "field" }, "Wish masa perayaan", h("div", { class: "two" }, fest.map(([, box, f]) => h("label", { class: "tick" }, box, h("span", {}, f.nameMs))))),
    h("label", {}, "Bahasa wish", lang), err,
    h("div", { class: "stick" }, btn("Simpan", save, "primary wide")),
    contact && btn("Padam orang ini", () => {
      if (confirm(`Padam ${c.fullName}?`)) { commit(deleteContacts(state, [c.id])); closeSheet(); }
    }, "ghost danger wide"));
}

function peopleView() {
  const list = h("div");
  const draw = () => {
    const q = query.trim().toLowerCase();
    const hits = state.contacts
      .filter((c) => (filter === "all" || groupOf(c) === filter) && (!q || `${c.fullName} ${c.preferredName ?? ""}`.toLowerCase().includes(q)))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
    list.replaceChildren(...hits.map((c) => {
      const last = lastWished(state, c.id);
      const sub = [
        c.birthday ? `🎂 ${formatMonthDay({ month: c.birthday.month, day: c.birthday.day }, "ms")}` : "tiada hari jadi",
        c.festiveGreetings.length ? `🎊 ${c.festiveGreetings.length}` : null,
        last ? `last wish ${formatDate(localDateOf(last) ?? today, "ms", false, false)}` : null,
      ].filter(Boolean).join(" · ");
      return h("button", { type: "button", class: "card person-row", onclick: () => editSheet(c) },
        h("span", { class: "grow" }, h("b", {}, c.fullName), h("small", {}, sub)), h("span", { class: "tag" }, GROUPS[groupOf(c)]));
    }));
    if (!hits.length && state.contacts.length) list.append(h("p", { class: "muted" }, "Tiada nama."));
  };
  draw();
  return [
    h("h2", {}, `Orang penting (${state.contacts.length})`),
    h("div", { class: "stack" }, importButtons()),
    state.contacts.length > 0 && h("input", { type: "search", placeholder: "Cari nama…", "aria-label": "Cari nama", value: query, oninput: (e) => { query = e.target.value; draw(); } }),
    state.contacts.length > 0 && h("div", { class: "row chips" }, [["all", "Semua"], ...Object.entries(GROUPS)].map(([k, l]) => h("button", { type: "button", class: "chip", "aria-pressed": String(filter === k), onclick: () => { filter = k; render(); } }, l))),
    list,
  ];
}

// ---------- Perayaan ----------
function festView() {
  const followed = new Set(state.settings.followedCelebrations);
  const rows = [];
  const seen = new Set();
  for (const o of celebrationsBetween(today, addDays(today, 365))) if (!seen.has(o.key)) { seen.add(o.key); rows.push(o); }
  return [
    h("h2", {}, "Perayaan"),
    h("p", { class: "muted" }, "Hidupkan yang you nak diingatkan, kemudian pilih orang."),
    ...rows.map((o) => {
      const n = state.contacts.filter((c) => c.festiveGreetings.includes(o.key)).length;
      const name = celebrationName(getCelebration(o.key), "ms");
      return h("section", { class: "card row" },
        h("input", { type: "checkbox", class: "switch", "aria-label": `Ingatkan ${name}`, checked: followed.has(o.key), onchange: (e) => {
          const next = e.target.checked ? [...followed, o.key] : [...followed].filter((k) => k !== o.key);
          commit(updateSettings(state, { followedCelebrations: next }));
        } }),
        h("div", { class: "grow" }, h("b", {}, name), h("p", { class: "muted" }, `${formatDate(o.date, "ms")}${o.official?.status === "subject_to_change" ? " · mungkin berubah" : ""}`)),
        btn(n ? `${n} orang` : "Pilih", () => pickPeople(o.key), "small"));
    }),
    h("p", { class: "muted small-text" }, "Tarikh 2027 dari senarai rasmi hari kelepasan am, Jabatan Perdana Menteri."),
  ];
}

// ---------- Lagi ----------
async function giveFile(name, type, content) {
  const f = new File([content], name, { type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === "AbortError") return false; }
  }
  const url = URL.createObjectURL(f);
  h("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return true;
}

function moreView() {
  const restore = h("input", { type: "file", accept: ".json,application/json", class: "hidden", onchange: async () => {
    const f = restore.files[0];
    restore.value = "";
    if (!f) return;
    try {
      const v = validateState(JSON.parse(await f.text()));
      if (!v.ok) return toast("Ini bukan fail backup Wish Kawan.");
      if (state.contacts.length && !confirm(`Ganti ${state.contacts.length} orang sekarang dengan ${v.state.contacts.length} orang dari backup?`)) return;
      commit(v.state);
      toast("Backup dah dimasukkan.");
    } catch { toast("Fail backup tak dapat dibaca."); }
  } });
  return [
    h("h2", {}, "Peringatan"),
    h("section", { class: "card stack" },
      h("p", {}, "Masukkan tarikh ke dalam kalendar phone. Kalendar akan berbunyi 9 pagi: 7 hari awal, sehari awal dan pada hari itu."),
      btn("📅 Masukkan ke kalendar", async () => {
        const ics = buildIcs(state, { today, nameStyle: "preferred", includeCelebrations: true, lang: "ms" });
        if (await giveFile("wish-kawan.ics", "text/calendar", ics)) toast("Buka fail itu dengan app Kalendar.");
      }, "primary wide"),
      h("p", { class: "muted small-text" }, "Buat semula bila you tambah orang baru.")),
    h("h2", {}, "Nama di hujung ayat"),
    h("section", { class: "card" }, h("label", {}, "Kosongkan kalau tak mahu", h("input", { type: "text", maxlength: 80, value: state.settings.businessName, placeholder: "cth. Sarah", onchange: (e) => commit(updateSettings(state, { businessName: e.target.value.trim() })) }))),
    h("h2", {}, "Backup"),
    h("section", { class: "card stack" },
      h("p", {}, "Senarai you ada dalam phone ini sahaja. Kalau tukar phone atau padam data browser, ia hilang. Buat backup sebulan sekali."),
      btn("💾 Simpan backup", () => giveFile(`wish-kawan-${today}.json`, "application/json", JSON.stringify(state, null, 2)), "wide"),
      btn("Masukkan backup", () => restore.click(), "wide"), restore,
      btn("Padam semua data", async () => {
        if (!confirm("Padam semua orang dan rekod wish dari phone ini? Tak boleh dipulihkan tanpa backup.")) return;
        if (canSave) await clearAll().catch(() => undefined);
        state = fresh();
        render();
      }, "ghost danger wide")),
  ];
}

// ---------- shell ----------
const VIEWS = { home: homeView, people: peopleView, fest: festView, more: moreView };
const TABS = [["home", "🎁", "Hari ini"], ["people", "👥", "Orang"], ["fest", "🎊", "Perayaan"], ["more", "⚙️", "Lagi"]];

function render() {
  $("view").replaceChildren(...VIEWS[tab]().flat().filter(Boolean));
  $("tabs").replaceChildren(...TABS.map(([k, icon, label]) => h("button", { type: "button", "aria-current": tab === k ? "page" : undefined, onclick: () => { tab = k; render(); scrollTo(0, 0); } }, h("span", { "aria-hidden": "true" }, icon), label)));
}

try {
  const raw = await loadRaw();
  if (raw !== undefined) {
    const v = validateState(raw);
    if (v.ok) state = v.state;
  }
  canSave = true;
  requestPersistence();
} catch {
  toast("Browser ini tak benarkan simpan data. Guna Chrome atau Safari biasa, bukan mod private.");
}
render();
// The app may stay open past midnight.
const tick = () => { const t = todayIn(); if (t !== today) { today = t; if (!sheet.open) render(); } };
setInterval(tick, 60_000);
document.addEventListener("visibilitychange", tick);
sheet.addEventListener("close", () => render());
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => undefined);
