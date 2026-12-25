// ReiseLotse iOS: Oberfläche und Ablauf (Vanilla JS).
import {
  AIRLINE_CABIN_RULES, AIRPORTS, CHECKLIST_PHASES, COLOR_WORLDS, COUNTRIES, EMERGENCY_GUIDES, EMERGENCY_ORIENTATION_NOTICE, EXPENSE_CATEGORIES, GUIDE_DISCLAIMER, ITINERARY_TYPES,
  LUGGAGE_TYPES, MEDICAL_PHRASE_CARDS, PACKING_CATEGORIES, PHARMACY_TEMPLATES, TRAVEL_DOC_TYPES, TRIP_STYLES, base64ToBytes, buildDeepAnalytics, buildReadinessReport, buildShareSummary,
  buildTripCsv, bytesToBase64, calculateTimezoneArrival, calculateTipSplit, convertCurrency, decodeIataBcbp, decryptBackupPayload, encryptBackupPayload, epochDayFromIso, estimateCo2OrientationKg,
  findCountryByCode, formatDate, formatShortDate, generateDefaultChecklist, generateSmartPackingList, hashPin, isoFromEpochDay, parseTravelOcr, planDailyBudget, searchAirports, searchCountries,
  todayEpochDay, uid, verifyPin,
} from "./domain.js";
import { LISTS, backupPayload, dayPlan, nextLeg, nextSteps, readPayload, searchTrip, tripPhase } from "./day.js";
import { clearState, createDemoState, loadState, savedRaw, saveState } from "./store.js";
import { icon, notify, num, revealActive, theme } from "./kit.js";

const VERSION = "2.0.0";
const WEB = "https://andiisharp.github.io/ReiseLotse-iOS/";
const Cap = window.Capacitor?.Plugins || {};
const Native = Cap.ReiseNative;

let state = loadState();
let tab = 0;
const sub = { money: 0, more: 0 };
let locked = Boolean(state.settings.pinHash);
let query = "", packFilter = "OPEN", packBag = "ALL", packReturn = false, landQuery = "", airQuery = "", ocrText = "", ocrResult = null, bcbp = null, biometry = "";
const calc = { amount: 100, from: "EUR", to: "USD", bill: 80, tip: 10, people: 2, hour: 22, min: 0, dur: 10, shift: 8, total: 1500, days: 7, persons: 2, buffer: 10, km: 1000 };
const calcDef = { ...calc };

// ---------- Helfer ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n, d = 1) => Number(n || 0).toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: d });
const money = (n, cur = "EUR") => { try { return Number(n || 0).toLocaleString("de-DE", { style: "currency", currency: cur }); } catch { return fmt(n, 2) + " " + cur; } };
const kg = (g) => (g >= 1000 ? fmt(g / 1000, 1) + " kg" : fmt(g, 0) + " g");
const count = (n, one, many) => n + " " + (n === 1 ? one : many);
const val = (id) => (document.getElementById(id)?.value ?? "").trim();
const labels = (o) => Object.fromEntries(Object.values(o).map((x) => [x.id, x.label]));
const weekday = (d, style = "short") => new Date(d * 86400000).toLocaleDateString("de-DE", { weekday: style, timeZone: "UTC" });
const clock = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };

const persist = () => saveState(state);
const toast = (msg, undo) => notify(msg, undo);
function haptic() { try { Cap.Haptics?.impact({ style: "LIGHT" }); } catch {} }
/** Speichert, meldet und zeichnet neu. Mit undoable lässt sich der Schritt auf den zuletzt gespeicherten Stand zurücknehmen. */
function changed(msg, undoable = false) {
  const before = undoable ? savedRaw() : null;
  persist();
  if (undoable) haptic();
  if (msg) toast(msg, before ? () => { state = JSON.parse(before); changed("Rückgängig gemacht."); } : undefined);
  render(); remind();
}

const DARK = { ocean: ["#07202f", "#0f3145"], alpine: ["#08231b", "#103428"], sunset: ["#2a110c", "#3d1c14"], nordic: ["#10142e", "#1b2146"], desert: ["#251806", "#38260e"] };
const LIGHT = { ocean: "#eaf4f7", alpine: "#ecf6f1", sunset: "#fbf0ea", nordic: "#eff0fa", desert: "#faf4e8" };
function applyTheme() {
  const s = state.settings, w = COLOR_WORLDS.find((c) => c.id === s.colorWorld) || COLOR_WORLDS[0];
  theme({ accent: s.darkMode ? w.accent : w.heroEnd, accent2: w.accent2, lightBg: LIGHT[w.id], darkBg: DARK[w.id][0], darkCard: DARK[w.id][1], dark: Boolean(s.darkMode), highContrast: s.highContrast, reducedMotion: s.reducedMotion });
  const d = document.documentElement.style; d.setProperty("--hero-1", w.heroStart); d.setProperty("--hero-2", w.heroEnd);
}

const btn = (act, label, cls = "", extra = "") => '<button class="btn ' + cls + '" data-act="' + act + '" ' + extra + ">" + label + "</button>";
const iconBtn = (act, name, label, cls = "") => btn(act, icon(name), "btn-sm " + cls, 'aria-label="' + esc(label) + '"');
const chip = (act, label, on) => '<button class="chip' + (on ? " active" : "") + '" data-act="' + act + '" aria-pressed="' + Boolean(on) + '">' + label + "</button>";
const badge = (label, kind = "info") => '<span class="badge badge-' + kind + '">' + esc(label) + "</span>";
const card = (title, body, cls = "") => '<div class="card ' + cls + '">' + (title ? "<h3>" + esc(title) + "</h3>" : "") + body + "</div>";
const empty = (text, action = "") => '<div class="empty"><p>' + esc(text) + "</p>" + action + "</div>";
const kpi = (label, value) => '<div class="kpi-box"><div class="kpi-label">' + esc(label) + '</div><div class="kpi-val">' + esc(value) + "</div></div>";
const lib = (title, note, body) => '<details class="lib"><summary><b>' + esc(title) + "</b>" + (note ? ' <span class="small">' + esc(note) + "</span>" : "") + "</summary>" + body + "</details>";
const line = (label, text) => (text ? "<p><b>" + esc(label) + ":</b> " + esc(text) + "</p>" : "");
const res = (label, v) => '<div class="row res"><span>' + esc(label) + "</span><b>" + esc(v) + "</b></div>";
const bar = (pct, cls = "") => '<div class="bar-track"><div class="bar-fill ' + cls + '" style="width:' + Math.max(0, Math.min(100, pct)) + '%"></div></div>';
const subTabs = (key, names) => '<div class="chip-row">' + names.map((l, i) => '<button class="chip' + (sub[key] === i ? " active" : "") + '" data-sub="' + key + ":" + i + '">' + l + "</button>").join("") + "</div>";
function field(id, label, value = "", type = "text", extra = "") {
  if (type === "textarea") return '<label class="fld">' + esc(label) + '<textarea id="' + id + '" rows="3">' + esc(value) + "</textarea></label>";
  if (type === "number") { type = "text"; extra = 'inputmode="decimal" ' + extra; }
  return '<label class="fld">' + esc(label) + '<input id="' + id + '" type="' + type + '" value="' + esc(value) + '" ' + extra + " /></label>";
}
const select = (id, label, map, current, attr = "id") => '<label class="fld">' + esc(label) + "<select " + attr + '="' + id + '">' + Object.entries(map).map(([v, l]) => '<option value="' + esc(v) + '"' + (String(v) === String(current) ? " selected" : "") + ">" + esc(l) + "</option>").join("") + "</select></label>";
const sw = (id, label, on, note = "") => '<label class="switch-row"><span>' + esc(label) + (note ? '<br><span class="small">' + esc(note) + "</span>" : "") + '</span><input type="checkbox" data-set="' + id + '"' + (on ? " checked" : "") + " /></label>";
const tick = (act, on, label) => '<button class="tick' + (on ? " on" : "") + '" data-act="' + act + '" role="checkbox" aria-checked="' + Boolean(on) + '" aria-label="' + esc(label) + '">' + (on ? icon("check") : "") + "</button>";

function openModal(html) {
  const r = document.getElementById("modal-root");
  r.innerHTML = '<div class="modal-backdrop"><div class="modal-sheet" role="dialog" aria-modal="true">' + html + "</div></div>";
  r.firstChild.onclick = (e) => { if (e.target === r.firstChild) closeModal(); };
}
function closeModal() { document.getElementById("modal-root").innerHTML = ""; }
function form(title, html, save, extra = "") {
  openModal("<h3>" + esc(title) + "</h3>" + html + '<div class="row" style="margin-top:12px">' + btn("close", "Abbrechen") + extra + '<button class="btn btn-primary" id="fsave">Speichern</button></div>');
  document.getElementById("fsave").onclick = () => { if (save() !== false) closeModal(); };
}
const need = (msg) => { toast(msg); return false; };

async function shareFile(filename, content, title, isBase64 = false) {
  if (Cap.Filesystem && Cap.Share) {
    try {
      const r = await Cap.Filesystem.writeFile({ path: filename, data: isBase64 ? content : bytesToBase64(new TextEncoder().encode(content)), directory: "CACHE" });
      await Cap.Share.share({ title, url: r.uri });
    } catch (e) { if (!/cancel/i.test(String(e?.message))) toast("Teilen hat nicht geklappt. Bitte versuche es noch einmal."); }
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([isBase64 ? base64ToBytes(content) : content]));
  a.download = filename; a.click(); toast(filename + " gespeichert");
}

// ---------- Daten ----------
const trips = () => state.trips.filter((t) => !t.isTrashed).sort((a, b) => a.startDateEpochDay - b.startDateEpochDay);
/** Gewählte Reise, sonst die laufende oder nächste. */
const trip = () => { const l = trips(), t = todayEpochDay(); return l.find((x) => x.id === state.selectedTripId) || l.find((x) => x.endDateEpochDay >= t) || l[l.length - 1] || null; };
const of = (k) => { const id = trip()?.id; return state[k].filter((x) => x.tripId === id && !x.isTrashed); };
const byId = (k, id) => state[k].find((x) => x.id === id);
const names = () => { const l = of("travelers").map((t) => t.name); return l.length ? l : ["Ich"]; };
const report = () => buildReadinessReport(trip(), of("itinerary"), of("packing"), of("expenses"), of("documents"), of("checklist"), names(), todayEpochDay());
const rate = (code) => state.exchangeRates.find((r) => r.currencyCode === code)?.unitsPerEur || 1;
const currencies = () => Object.fromEntries(state.exchangeRates.map((r) => [r.currencyCode, r.currencyCode + " · " + r.currencyName]));

function addTrip(o) {
  const t = { id: uid("trip"), title: "", destination: "", countryCode: "", countryName: "", currencyCode: "EUR", exchangeRateToEur: 1, style: "CITY", travelersCount: 1, budgetEur: 0, handLuggageLimitKg: 8, checkedLuggageLimitKg: 20, status: "PLANNED", notes: "", isTrashed: false, ...o };
  state.trips.push(t); state.selectedTripId = t.id;
  for (let i = 1; i <= t.travelersCount; i++) state.travelers.push({ id: uid("trv"), tripId: t.id, name: i === 1 ? "Ich" : "Person " + i, role: "Erwachsener", handLimitKg: t.handLuggageLimitKg, checkedLimitKg: t.checkedLuggageLimitKg });
  state.packing.push(...generateSmartPackingList(t.id, t.style, t.endDateEpochDay - t.startDateEpochDay + 1, t.travelersCount));
  // Fristen, die beim Anlegen schon vorbei sind, werden heute fällig statt rückwirkend überfällig
  state.checklist.push(...generateDefaultChecklist(t.id, t.startDateEpochDay).map((c) => ({ ...c, dueEpochDay: Math.max(c.dueEpochDay, Math.min(todayEpochDay(), t.startDateEpochDay)) })));
  return t;
}
const addLeg = (o) => state.itinerary.push({ id: uid("it"), tripId: trip().id, type: "FLIGHT", title: "", dateEpochDay: trip().startDateEpochDay, startTime: "", endTime: "", location: "", bookingCode: "", seatOrRoom: "", gateOrPlatform: "", isConfirmed: true, isCompleted: false, notes: "", ...o });
const addExpense = (o) => { const x = { id: uid("ex"), tripId: trip().id, title: "", category: "FOOD", amountOriginal: 0, currencyCode: "EUR", paidBy: names()[0], splitAmong: "Alle", dateEpochDay: todayEpochDay(), notes: "", ...o }; x.exchangeRateToEur = rate(x.currencyCode); x.amountEur = convertCurrency(x.amountOriginal, x.exchangeRateToEur, 1); state.expenses.push(x); return x; };
const addDoc = (o) => state.documents.push({ id: uid("doc"), tripId: trip().id, docType: "PASSPORT", title: "", documentNumber: "", holderName: names()[0], expiryEpochDay: null, notes: "", ...o });

// ---------- Erinnerungen ----------
async function remind(ask = false) {
  const LN = Cap.LocalNotifications;
  if (!LN) return !ask;
  try {
    const old = ((await LN.getPending()).notifications || []).map((n) => ({ id: n.id }));
    if (old.length) await LN.cancel({ notifications: old });
    if (!state.settings.remindersEnabled) return true;
    const perm = ask ? await LN.requestPermissions() : await LN.checkPermissions();
    if (perm.display !== "granted") return false;
    const notifications = [], today = todayEpochDay();
    const add = (day, hour, title, body) => { const at = new Date(); at.setDate(at.getDate() + day - today); at.setHours(hour, 0, 0, 0); if (at.getTime() > Date.now() + 60000 && notifications.length < 60) notifications.push({ id: 6100 + notifications.length, title, body, schedule: { at, allowWhileIdle: true } }); };
    for (const t of trips().filter((x) => x.startDateEpochDay >= today)) {
      const open = state.checklist.filter((c) => c.tripId === t.id && !c.isDone && c.dueEpochDay > today && c.dueEpochDay <= t.startDateEpochDay);
      for (const d of [...new Set(open.map((c) => c.dueEpochDay))]) { const l = open.filter((c) => c.dueEpochDay === d); add(d, 9, t.title, l.length === 1 ? l[0].title : l[0].title + " und " + (l.length - 1) + " weitere Aufgaben"); }
      const n = Number(state.settings.reminderDaysBefore) || 7;
      add(t.startDateEpochDay - n, 18, "Noch " + count(n, "Tag", "Tage") + " bis " + t.destination, "Sieh nach, was für die Reise noch fehlt.");
    }
    if (notifications.length) await LN.schedule({ notifications });
    return true;
  } catch { return false; }
}

// ---------- Reise ----------
const LEG_ICON = { FLIGHT: "plane", TRAIN: "bolt", HOTEL: "home", CAR: "car", FERRY: "share", ACTIVITY: "star", RESTAURANT: "food", TRANSFER: "car" };
const STEP_ICON = { doc: "folder", task: "check", pack: "bag", plan: "calendar", money: "coins" };
function ticket(leg) {
  const route = String(leg.location || "").split("→").map((s) => s.trim()).filter(Boolean), today = todayEpochDay(), d = leg.dateEpochDay - today;
  return '<div class="ticket"><div class="ticket-top"><div class="row"><span class="ticket-kind">' + icon(LEG_ICON[leg.type] || "plane") + esc(ITINERARY_TYPES[leg.type]?.label || "Etappe") + "</span><b>" + (d === 0 ? "Heute" : d === 1 ? "Morgen" : weekday(leg.dateEpochDay) + ", " + formatShortDate(leg.dateEpochDay)) + '</b></div><div class="ticket-title">' + esc(leg.title) + "</div>" + (route.length > 1 ? '<div class="route"><span>' + esc(route[0]) + "</span>" + icon("plane") + "<span>" + esc(route[route.length - 1]) + "</span></div>" : route.length ? '<div class="muted">' + esc(route[0]) + "</div>" : "") + '</div><div class="ticket-stub">' + [["Zeit", leg.startTime], ["Gate / Gleis", leg.gateOrPlatform], ["Platz", leg.seatOrRoom], ["Code", leg.bookingCode]].filter((x) => x[1]).slice(0, 4).map(([l, v]) => "<div><small>" + l + "</small><b>" + esc(v) + "</b></div>").join("") + "</div></div>";
}
function renderTrip() {
  const t = trip(), r = report(), today = todayEpochDay(), p = tripPhase(t, today), leg = nextLeg(of("itinerary"), today, clock()), steps = nextSteps({ trip: t, report: r, checklist: of("checklist"), itinerary: of("itinerary") }, today);
  const lists = Object.fromEntries(["itinerary", "packing", "expenses", "documents", "checklist", "journal"].map((k) => [k, of(k)])), hits = searchTrip(query, lists), land = findCountryByCode(t.countryCode);
  const spentToday = lists.expenses.filter((e) => e.dateEpochDay === today).reduce((a, e) => a + e.amountEur, 0), left = Math.max(0, r.budget.remainingEur + spentToday) / Math.max(1, t.endDateEpochDay - Math.max(today, t.startDateEpochDay) + 1);
  const big = p.phase === "before" ? [p.days, p.days === 1 ? "Tag bis zur Abreise" : "Tage bis zur Abreise"] : p.phase === "during" ? ["Tag " + p.day, "von " + p.length] : ["Zurück", p.days === 1 ? "seit gestern" : "seit " + p.days + " Tagen"];
  const allTasks = lists.checklist, phases = Object.values(CHECKLIST_PHASES).map((ph) => [ph, allTasks.filter((c) => c.phase === ph.id)]).filter((x) => x[1].length);
  return (trips().length > 1 ? '<div class="chip-row">' + trips().map((x) => chip("useTrip:" + x.id, esc(x.destination || x.title), x.id === t.id)).join("") + "</div>" : "")
    + '<div class="card hero-card voyage"><div class="row"><div><div class="hero-val">' + esc(big[0]) + "</div><div>" + esc(big[1]) + '</div></div><div class="score-ring" style="--p:' + r.overallScore + '"><span>' + r.overallScore + '%</span></div></div><div class="muted" style="margin-top:10px">' + esc(formatDate(t.startDateEpochDay) + " bis " + formatDate(t.endDateEpochDay) + " · " + count(t.travelersCount, "Person", "Personen")) + "</div>"
    + (p.phase === "before" ? '<div class="kpi-grid-4">' + kpi("Gepackt", r.packingScore + "%") + kpi("Papiere", r.documentsScore + "%") + kpi("Aufgaben", r.checklistScore + "%") + kpi("Plan", r.planBudgetScore + "%") + "</div>" : p.phase === "during" ? '<div class="kpi-grid">' + kpi("Heute ausgegeben", money(spentToday)) + kpi("Heute noch übrig", t.budgetEur > 0 ? money(left - spentToday) : "kein Budget") + "</div>" : '<div class="kpi-grid">' + kpi("Ausgegeben", money(r.budget.spentEur)) + kpi("Pro Tag", money(r.budget.spentEur / r.budget.tripDays)) + "</div>") + "</div>"
    + '<div class="search wide">' + icon("search") + '<input id="tsearch" type="search" placeholder="Buchungscode, Gepäck, Dokument …" value="' + esc(query) + '" aria-label="Ganze Reise durchsuchen" /></div>'
    + (query.trim().length > 1 ? card(hits.length ? count(hits.length, "Treffer", "Treffer") : "Keine Treffer", hits.map((h) => '<button class="list-item hit" data-act="hit:' + h.kind + '"><div><b>' + esc(h.title) + '</b><div class="small">' + esc(h.type + (h.detail ? " · " + h.detail : "")) + "</div></div></button>").join("") || '<p class="muted">Prüfe die Schreibweise.</p>', "wide") : "")
    + (leg && p.phase !== "after" ? ticket(leg) : "")
    + card(p.phase === "after" ? "Nach der Reise" : "Als Nächstes", steps.length ? steps.slice(0, 5).map((s) => '<div class="list-item"><div class="step"><i class="step-ic' + (s.rank < 2 ? " hot" : "") + '">' + icon(STEP_ICON[s.kind]) + "</i><div><b>" + esc(s.title) + '</b><div class="small">' + esc(s.detail) + "</div></div></div>" + (s.kind === "task" ? tick("task:" + s.id, false, s.title + " erledigt") : iconBtn("hit:" + s.kind, "edit", s.title + ": öffnen")) + "</div>").join("") + (steps.length > 5 ? '<p class="small">Danach ' + count(steps.length - 5, "weiterer Punkt", "weitere Punkte") + "</p>" : "") : '<div class="done">' + icon("check") + "<div><b>Nichts offen</b><br><span class=\"small\">" + (p.phase === "before" ? "Du bist im Zeitplan." : "Genieß die Reise.") + "</span></div></div>")
    + '<div class="quick wide">' + btn("money", icon("coins") + "Ausgabe") + btn("goSub:more:3", icon("camera") + "Scannen") + btn("diary", icon("edit") + "Notiz") + "</div>"
    + (land ? card("Vor Ort in " + land.countryName, '<div class="kpi-grid" style="margin:0">' + kpi("Notruf", land.emergencyGeneral) + kpi("Währung", land.currencyCode) + kpi("Stecker", land.plugTypes) + kpi("Zeit zu Deutschland", land.timeOffsetFromCetHours ? (land.timeOffsetFromCetHours > 0 ? "+" : "") + fmt(land.timeOffsetFromCetHours) + " h" : "gleich") + "</div><p>" + btn("goSub:more:1", "Reiseinfos öffnen", "btn-sm") + "</p>", "wide") : "")
    + card("Aufgaben (" + allTasks.filter((c) => c.isDone).length + " von " + allTasks.length + ")", phases.map(([ph, l]) => { const open = l.filter((c) => !c.isDone).length; return '<details class="lib"' + (l.some((c) => !c.isDone && c.dueEpochDay <= today) ? " open" : "") + "><summary><b>" + esc(ph.label) + '</b> <span class="small">' + (open ? open + " offen" : "erledigt") + "</span></summary>" + l.map((c) => '<div class="list-item"><div' + (c.isDone ? ' class="struck"' : "") + ">" + esc(c.title) + (c.isHighPriority && !c.isDone ? " " + badge("Wichtig", "warn") : "") + '</div><div class="row-wrap">' + tick("task:" + c.id, c.isDone, c.title) + iconBtn("editTask:" + c.id, "edit", c.title + " bearbeiten") + "</div></div>").join("") + "</details>"; }).join("") + '<div class="row-wrap" style="margin-top:12px">' + btn("editTask", icon("plus") + "Aufgabe") + "</div>", "wide");
}
function tripForm(t) {
  const today = todayEpochDay(), x = t || { countryCode: "", style: "CITY", travelersCount: 2, startDateEpochDay: today + 14, endDateEpochDay: today + 18, budgetEur: "", handLuggageLimitKg: 8, checkedLuggageLimitKg: 20 };
  form(t ? "Reise bearbeiten" : "Neue Reise", field("td", "Wohin?", x.destination, "text", 'placeholder="z. B. Lissabon"') + field("tt", "Name der Reise (freiwillig)", x.title) + '<div class="field-grid">' + field("ts", "Abreise", isoFromEpochDay(x.startDateEpochDay), "date") + field("te", "Rückreise", isoFromEpochDay(x.endDateEpochDay), "date") + "</div>" + select("tc", "Land", { "": "Anderes Land", ...Object.fromEntries([...COUNTRIES].sort((a, b) => a.countryName.localeCompare(b.countryName)).map((c) => [c.countryCode, c.countryName])) }, x.countryCode) + select("tst", "Art der Reise", labels(TRIP_STYLES), x.style) + '<div class="field-grid">' + (t ? "" : field("tn", "Personen", x.travelersCount, "number")) + field("tb", "Budget (€)", x.budgetEur === "" ? "" : fmt(x.budgetEur, 2).replace(/\./g, ""), "number") + field("th", "Handgepäck (kg)", fmt(x.handLuggageLimitKg), "number") + field("tk", "Koffer (kg)", fmt(x.checkedLuggageLimitKg), "number") + "</div>" + field("tno", "Notizen", x.notes, "textarea") + (t ? "" : '<p class="small">Packliste und Aufgaben werden passend zu Dauer und Art der Reise angelegt. Du kannst alles ändern.</p>'), () => {
    if (!val("td")) return need("Wohin geht die Reise?");
    const s = epochDayFromIso(val("ts")), e = epochDayFromIso(val("te")), c = findCountryByCode(val("tc"));
    if (s == null || e == null) return need("Trage Abreise und Rückreise ein.");
    if (e < s) return need("Die Rückreise liegt vor der Abreise.");
    if (e - s > 730) return need("Eine Reise kann höchstens zwei Jahre dauern.");
    const o = { destination: val("td"), title: val("tt") || val("td"), startDateEpochDay: s, endDateEpochDay: e, countryCode: c?.countryCode || "", countryName: c?.countryName || "", currencyCode: c?.currencyCode || "EUR", style: val("tst"), budgetEur: Math.max(0, num(val("tb"))), handLuggageLimitKg: Math.max(0.5, num(val("th"), 8)), checkedLuggageLimitKg: Math.max(0.5, num(val("tk"), 20)), notes: val("tno") };
    if (t) { const d = s - t.startDateEpochDay; for (const k of state.checklist) if (k.tripId === t.id && k.dueEpochDay != null) k.dueEpochDay += d; Object.assign(t, o); } else { addTrip({ ...o, travelersCount: Math.round(Math.min(20, Math.max(1, num(val("tn"), 1)))) }); state.settings.onboardingDone = true; tab = 0; }
    changed(t ? "Reise gespeichert." : "Reise nach " + o.destination + " angelegt.", true);
  }, t ? btn("del:trips:" + t.id, icon("trash"), "btn-danger", 'aria-label="Reise löschen"') : "");
}

// ---------- Plan ----------
function renderPlan() {
  const t = trip(), today = todayEpochDay(), plan = dayPlan(t, of("itinerary"));
  return '<div class="row-wrap wide" style="margin-bottom:12px">' + btn("leg", icon("plus") + "Etappe", "btn-primary") + btn("boarding", icon("plane") + "Bordkarte einlesen") + "</div><div class=\"wide timeline\">"
    + plan.map((d) => '<section class="day' + (d.day === today ? " now" : "") + '"><div class="day-head"><b>' + weekday(d.day, "long") + ", " + formatShortDate(d.day) + "</b><span class=\"small\">" + (d.day === today ? "Heute" : d.number ? "Tag " + d.number : "Außerhalb der Reise") + "</span></div>"
      + d.items.map((i) => '<div class="stop' + (i.isCompleted ? " past" : "") + '"><i class="step-ic">' + icon(LEG_ICON[i.type] || "star") + '</i><button class="hit" data-act="leg:' + i.id + '"><b>' + esc((i.startTime ? i.startTime + "  " : "") + i.title) + '</b><div class="small">' + esc([i.location, i.endTime ? "bis " + i.endTime : "", i.bookingCode && "Code " + i.bookingCode, i.gateOrPlatform && "Gate/Gleis " + i.gateOrPlatform, i.seatOrRoom].filter(Boolean).join(" · ")) + "</div>" + (i.isConfirmed ? "" : badge("Noch nicht gebucht", "warn")) + "</button>" + tick("legDone:" + i.id, i.isCompleted, i.title + " erledigt") + "</div>").join("")
      + '<button class="add-line" data-act="legOn:' + d.day + '">' + icon("plus") + (d.items.length ? "Noch etwas" : "Tag planen") + "</button></section>").join("") + "</div>";
}
function legForm(i, day) {
  const t = trip(), x = i || { type: of("itinerary").length ? "ACTIVITY" : "FLIGHT", dateEpochDay: day ?? t.startDateEpochDay, isConfirmed: true };
  form(i ? "Etappe bearbeiten" : "Neue Etappe", select("ly", "Art", labels(ITINERARY_TYPES), x.type) + field("lt", "Titel", x.title, "text", 'placeholder="z. B. Flug nach Lissabon"') + '<div class="field-grid">' + field("ld", "Datum", isoFromEpochDay(x.dateEpochDay), "date") + field("ls", "Beginn", x.startTime, "time") + field("le", "Ende", x.endTime, "time") + field("lc", "Buchungscode", x.bookingCode, "text", 'autocapitalize="characters" autocorrect="off"') + "</div>" + field("ll", "Ort oder Strecke", x.location, "text", 'placeholder="z. B. FRA → LIS"') + '<div class="field-grid">' + field("lg", "Gate oder Gleis", x.gateOrPlatform) + field("lr", "Sitz oder Zimmer", x.seatOrRoom) + "</div>" + '<label class="switch-row"><span>Schon gebucht</span><input type="checkbox" id="lok"' + (x.isConfirmed ? " checked" : "") + " /></label>" + field("ln", "Notiz", x.notes, "textarea"), () => {
    const d = epochDayFromIso(val("ld")); if (d == null) return need("Wähle ein Datum.");
    const o = { type: val("ly"), title: val("lt") || ITINERARY_TYPES[val("ly")].label, dateEpochDay: d, startTime: val("ls"), endTime: val("le"), bookingCode: val("lc"), location: val("ll"), gateOrPlatform: val("lg"), seatOrRoom: val("lr"), isConfirmed: document.getElementById("lok").checked, notes: val("ln") };
    if (i) Object.assign(i, o); else addLeg(o);
    changed("Etappe gespeichert.", true);
  }, i ? btn("del:itinerary:" + i.id, icon("trash"), "btn-danger", 'aria-label="Etappe löschen"') : "");
}

// ---------- Packen ----------
function renderPack() {
  const all = of("packing"), key = packReturn ? "isReturnChecked" : "isPacked", done = all.filter((p) => p[key]).length, l = report().luggage;
  const bags = Object.keys(LUGGAGE_TYPES).filter((b) => all.some((p) => p.luggageType === b));
  if (packBag !== "ALL" && !bags.includes(packBag)) packBag = "ALL";
  const list = all.filter((p) => (packBag === "ALL" || p.luggageType === packBag) && (packFilter === "ALL" || (packFilter === "MUST" ? p.isMustHave : !p[key])));
  const groups = Object.values(PACKING_CATEGORIES).map((c) => [c, list.filter((p) => p.category === c.id)]).filter((g) => g[1].length);
  const scale = (label, now, max) => '<div class="scale"><div class="row"><span>' + label + "</span><b" + (now > max ? ' class="danger"' : "") + ">" + fmt(now) + " von " + fmt(max) + " kg</b></div>" + bar(100 * now / Math.max(0.1, max), now > max ? "over" : "") + "</div>";
  return '<div class="seg wide" role="tablist"><button data-act="packMode:0" class="' + (packReturn ? "" : "on") + '">Hinreise</button><button data-act="packMode:1" class="' + (packReturn ? "on" : "") + '">Rückreise</button></div>'
    + card("", '<div class="row"><div><div class="hero-val">' + done + '<span class="of"> von ' + all.length + '</span></div><div class="muted">' + (packReturn ? "wieder eingepackt" : "eingepackt") + '</div></div><div class="suitcase" style="--p:' + (all.length ? 100 * done / all.length : 0) + '%" aria-hidden="true"></div></div>' + scale("Handgepäck", l.handKg, l.handLimitKg) + scale("Koffer", l.checkedKg, l.checkedLimitKg) + (l.daypackKg || l.wornGrams ? '<p class="small">Dazu ' + [l.daypackKg ? fmt(l.daypackKg) + " kg im Rucksack" : "", l.wornGrams ? kg(l.wornGrams) + " am Körper" : ""].filter(Boolean).join(" und ") + "</p>" : ""), "wide")
    + '<div class="chip-row">' + chip("packFilter:OPEN", "Offen " + (all.length - done), packFilter === "OPEN") + chip("packFilter:MUST", "Wichtig", packFilter === "MUST") + chip("packFilter:ALL", "Alle", packFilter === "ALL") + '<span class="sep"></span>' + bags.map((b) => chip("packBag:" + b, esc(LUGGAGE_TYPES[b].shortLabel), packBag === b)).join("") + "</div>"
    + '<div class="row-wrap wide" style="margin-bottom:12px">' + btn("item", icon("plus") + "Gegenstand", "btn-primary") + btn("smart", "Vorschläge ergänzen") + btn("pharmacy", "Reiseapotheke") + "</div>"
    + (groups.length ? groups.map(([c, l2]) => card(c.label, l2.map((p) => '<div class="list-item"><button class="hit" data-act="pack:' + p.id + '"><span class="' + (p[key] ? "struck" : "") + '">' + (p.quantity > 1 ? "<b>" + p.quantity + " ×</b> " : "") + esc(p.name) + "</span>" + (p.isMustHave && !p[key] ? " " + badge("Wichtig", "warn") : "") + '<div class="small">' + esc(LUGGAGE_TYPES[p.luggageType]?.shortLabel || "") + " · " + kg(p.unitWeightGrams * p.quantity) + '</div></button><div class="row-wrap">' + tick("pack:" + p.id, p[key], p.name) + iconBtn("item:" + p.id, "edit", p.name + " bearbeiten") + "</div></div>").join(""))).join("") : card("", all.length && packFilter === "OPEN" ? '<div class="done">' + icon("check") + "<b>" + (packReturn ? "Alles wieder dabei" : "Alles eingepackt") + "</b></div>" : empty(all.length ? "Hier passt nichts zum Filter." : "Noch nichts auf der Liste. Die Vorschläge richten sich nach Dauer und Art der Reise.")));
}
function itemForm(p) {
  const x = p || { category: "CLOTHING", luggageType: "CHECKED", quantity: 1, unitWeightGrams: "", isMustHave: false };
  form(p ? "Gegenstand bearbeiten" : "Neuer Gegenstand", field("in", "Was?", x.name) + '<div class="field-grid">' + select("ic", "Bereich", labels(PACKING_CATEGORIES), x.category) + select("il", "Wohin?", labels(LUGGAGE_TYPES), x.luggageType) + field("iq", "Anzahl", x.quantity, "number") + field("iw", "Gewicht je Stück (g)", x.unitWeightGrams, "number") + '</div><label class="switch-row"><span>Darf nicht fehlen</span><input type="checkbox" id="im"' + (x.isMustHave ? " checked" : "") + " /></label>", () => {
    if (!val("in")) return need("Was möchtest du einpacken?");
    const o = { name: val("in"), category: val("ic"), luggageType: val("il"), quantity: Math.round(Math.min(99, Math.max(1, num(val("iq"), 1)))), unitWeightGrams: Math.round(Math.max(0, num(val("iw"), 0))), isMustHave: document.getElementById("im").checked };
    if (p) Object.assign(p, o); else state.packing.push({ id: uid("pk"), tripId: trip().id, assignedTo: "Alle", isPacked: false, isReturnChecked: false, notes: "", ...o });
    changed("Gespeichert.", true);
  }, p ? btn("drop:packing:" + p.id, icon("trash"), "btn-danger", 'aria-label="Gegenstand löschen"') : "");
}

// ---------- Kasse ----------
function renderMoney() { return subTabs("money", ["Ausgaben", "Abrechnung", "Umrechnen", "Rechner"]) + [expenses, settle, convert, calculators][sub.money](); }
function expenses() {
  const b = report().budget, list = [...of("expenses")].sort((a, c) => c.dateEpochDay - a.dateEpochDay), days = [...new Set(list.map((e) => e.dateEpochDay))];
  return '<div class="card hero-card"><div class="muted">Ausgegeben</div><div class="hero-val">' + money(b.spentEur) + "</div>" + (b.budgetEur ? bar(b.usedPercent) + "<div>" + (b.isOverBudget ? money(-b.remainingEur) + " über dem Budget" : "Noch " + money(b.remainingEur) + " von " + money(b.budgetEur)) + "</div>" : "<div>Kein Budget festgelegt</div>") + '<div style="margin-top:12px">' + btn("money", icon("plus") + "Ausgabe eintragen") + "</div></div>"
    + (b.categoryBreakdown.length ? card("Wofür?", b.categoryBreakdown.map((c) => '<div class="row"><span>' + esc(c.label) + "</span><b>" + money(c.amountEur) + "</b></div>" + bar(c.sharePercent)).join("")) : "")
    + (list.length ? days.map((d) => card(d === todayEpochDay() ? "Heute" : weekday(d, "long") + ", " + formatShortDate(d), list.filter((e) => e.dateEpochDay === d).map((e) => '<button class="list-item hit" data-act="money:' + e.id + '"><div><b>' + esc(e.title) + '</b><div class="small">' + esc((EXPENSE_CATEGORIES[e.category]?.label || "") + " · " + e.paidBy + " hat bezahlt") + '</div></div><div class="amount"><b>' + money(e.amountEur) + "</b>" + (e.currencyCode !== "EUR" ? '<div class="small">' + money(e.amountOriginal, e.currencyCode) + "</div>" : "") + "</div></button>").join(""))).join("") : card("", empty("Noch keine Ausgaben. Trage Flug und Unterkunft ein, dann siehst du, was für unterwegs übrig ist.")));
}
function expenseForm(e) {
  const t = trip(), n = names(), x = e || { currencyCode: t.currencyCode && state.exchangeRates.some((r) => r.currencyCode === t.currencyCode) && tripPhase(t, todayEpochDay()).phase === "during" ? t.currencyCode : "EUR", category: "FOOD", paidBy: n[0], splitAmong: "Alle", dateEpochDay: todayEpochDay() };
  const among = !x.splitAmong || x.splitAmong === "Alle" ? n : x.splitAmong.split(",").map((s) => s.trim());
  form(e ? "Ausgabe bearbeiten" : "Neue Ausgabe", '<div class="field-grid">' + field("ea", "Betrag", e ? fmt(x.amountOriginal, 2).replace(/\./g, "") : "", "number") + select("eu", "Währung", Object.fromEntries(state.exchangeRates.map((r) => [r.currencyCode, r.currencyCode])), x.currencyCode) + "</div>" + field("et", "Wofür?", x.title, "text", 'placeholder="z. B. Abendessen"') + '<div class="field-grid">' + select("ec", "Kategorie", labels(EXPENSE_CATEGORIES), x.category) + field("ed", "Datum", isoFromEpochDay(x.dateEpochDay), "date") + "</div>" + (n.length > 1 ? select("ep", "Bezahlt von", Object.fromEntries([...new Set([...n, x.paidBy])].map((p) => [p, p])), x.paidBy) + '<p class="small">Für wen?</p>' + n.map((p, i) => '<label class="switch-row"><span>' + esc(p) + '</span><input type="checkbox" class="share" data-name="' + i + '"' + (among.includes(p) ? " checked" : "") + " /></label>").join("") : ""), () => {
    const a = num(val("ea")); if (!(a > 0)) return need("Trage einen Betrag ein.");
    const who = n.length > 1 ? [...document.querySelectorAll(".share:checked")].map((c) => n[c.dataset.name]) : n;
    if (!who.length) return need("Wähle mindestens eine Person.");
    const o = { title: val("et") || EXPENSE_CATEGORIES[val("ec")].label, amountOriginal: a, currencyCode: val("eu"), category: val("ec"), dateEpochDay: epochDayFromIso(val("ed")) ?? todayEpochDay(), paidBy: n.length > 1 ? val("ep") : x.paidBy, splitAmong: who.length === n.length ? "Alle" : who.join(", ") };
    if (e) { const same = e.currencyCode === o.currencyCode && e.exchangeRateToEur > 0; Object.assign(e, o); if (!same) e.exchangeRateToEur = rate(o.currencyCode); e.amountEur = convertCurrency(a, e.exchangeRateToEur, 1); } else addExpense(o);
    changed("Ausgabe gespeichert.", true);
  }, e ? btn("del:expenses:" + e.id, icon("trash"), "btn-danger", 'aria-label="Ausgabe löschen"') : "");
}
function settle() {
  const b = report().budget, people = of("travelers");
  return card("Wer zahlt wem?", b.transfers.length ? b.transfers.map((t) => '<div class="transfer"><b>' + esc(t.fromPerson) + "</b><span>" + money(t.amountEur) + "</span><b>" + esc(t.toPerson) + "</b></div>").join("") + '<p class="small">So sind mit möglichst wenigen Zahlungen alle quitt.</p>' + btn("shareSettle", icon("share") + "Abrechnung teilen", "btn-block") : '<div class="done">' + icon("check") + "<b>Alle sind quitt</b></div>")
    + card("Stand", b.balances.map((p) => '<div class="list-item"><div><b>' + esc(p.name) + '</b><div class="small">' + money(p.paidEur) + " bezahlt, Anteil " + money(p.fairShareEur) + "</div></div>" + badge((p.netBalanceEur > 0 ? "+" : "") + money(p.netBalanceEur), p.netBalanceEur >= 0 ? "good" : "bad") + "</div>").join(""))
    + card("Mitreisende", people.map((p) => '<div class="list-item"><div><b>' + esc(p.name) + '</b></div><div class="row-wrap">' + iconBtn("person:" + p.id, "edit", p.name + " umbenennen") + (people.length > 1 ? iconBtn("dropPerson:" + p.id, "trash", p.name + " entfernen", "btn-danger") : "") + "</div></div>").join("") + '<p>' + btn("person", icon("plus") + "Person") + "</p>");
}
const cf = (k, label) => '<label class="fld">' + esc(label) + '<input data-calc="' + k + '" inputmode="decimal" value="' + fmt(calc[k], 2).replace(/\./g, "") + '" /></label>';
const grid = (x) => '<div class="field-grid">' + x + "</div>";
function convert() {
  const cur = Object.fromEntries(state.exchangeRates.map((r) => [r.currencyCode, r.currencyCode + " · " + r.currencyName])), a = rate(calc.from), b = rate(calc.to);
  return card("Währung umrechnen", cf("amount", "Betrag") + grid(select("from", "Von", cur, calc.from, "data-calc") + select("to", "Nach", cur, calc.to, "data-calc")) + '<div class="result">' + money(convertCurrency(calc.amount, a, b), calc.to) + '</div><p class="small">1 ' + calc.from + " = " + fmt(b / a, 4) + " " + calc.to + "</p>" + btn("swapCur", "Richtung tauschen"))
    + card("Deine Kurse", '<p class="muted">Die App lädt keine Kurse. Trage vor der Reise den Kurs deiner Bank ein, je 1 Euro.</p>' + state.exchangeRates.filter((r) => r.currencyCode !== "EUR").map((r) => '<button class="list-item hit" data-act="rate:' + r.currencyCode + '"><div>' + esc(r.currencyName) + "</div><b>" + fmt(r.unitsPerEur, 4) + " " + r.currencyCode + "</b></button>").join(""));
}
function calculators() {
  const t = calculateTipSplit(calc.bill, calc.tip, Math.round(calc.people)), z = calculateTimezoneArrival(Math.round(calc.hour), Math.round(calc.min), calc.dur * 60, calc.shift), d = planDailyBudget(calc.total, Math.round(calc.days), Math.round(calc.persons), calc.buffer), hh = (n) => String(n).padStart(2, "0");
  return card("Trinkgeld und Rechnung teilen", grid(cf("bill", "Rechnung") + cf("tip", "Trinkgeld (%)") + cf("people", "Personen")) + res("Trinkgeld", fmt(t.tipAmount, 2)) + res("Gesamt", fmt(t.totalAmount, 2)) + res("Pro Person", fmt(t.perPersonAmount, 2)))
    + card("Ankunft in Ortszeit", grid(cf("hour", "Abflug (Stunde)") + cf("min", "Abflug (Minute)") + cf("dur", "Flugdauer (Stunden)") + cf("shift", "Zeitunterschied (Stunden)")) + '<div class="result">' + hh(z.localArrivalHour) + ":" + hh(z.localArrivalMinute) + " Uhr</div><p>" + (z.dayShift === 0 ? "am selben Tag" : z.dayShift === 1 ? "am nächsten Tag" : z.dayShift === -1 ? "am Vortag" : z.dayShift + " Tage später") + '</p><p class="small">' + esc(z.jetlagOrientation.replace(" (unverbindliche Orientierung)", "").replace(" – ", ", ")) + "</p>")
    + card("Was darf ein Tag kosten?", grid(cf("total", "Budget (€)") + cf("days", "Tage") + cf("persons", "Personen") + cf("buffer", "Reserve (%)")) + res("Reserve", money(d.reserveBufferEur)) + res("Pro Tag", money(d.perDayTotalEur)) + res("Pro Tag und Person", money(d.perDayPerPersonEur)))
    + card("CO₂ im Vergleich", cf("km", "Strecke (km)") + [["Bahn", "BAHN"], ["Fernbus", "FERNBUS"], ["Auto", "PKW"], ["Flug", "FLUG"]].map(([l, m]) => { const n = estimateCo2OrientationKg(calc.km, m); return '<div class="row"><span>' + l + "</span><b>" + fmt(n, 0) + " kg</b></div>" + bar(100 * n / Math.max(1, estimateCo2OrientationKg(calc.km, "FLUG"))); }).join("") + '<p class="small">Grobe Durchschnittswerte je Person.</p>');
}

// ---------- Mehr ----------
function renderMore() { return subTabs("more", ["Papiere", "Land", "Notfall", "Scannen", "Tagebuch", "Rückblick", "Daten", "Einstellungen", "Papierkorb"]) + [papers, land, emergency, scan, diary, review, data, settings, trash][sub.more](); }
const SEV = { VALID: ["Gültig", "good"], NO_EXPIRY: ["Ohne Ablauf", "info"], SIX_MONTH_NOTICE: ["Prüfen", "warn"], EXPIRING_SOON: ["Läuft ab", "warn"], EXPIRED: ["Abgelaufen", "bad"] };
function papers() {
  const l = report().documentStatuses;
  return '<div class="row-wrap wide" style="margin-bottom:12px">' + btn("doc", icon("plus") + "Dokument", "btn-primary") + btn("goSub:more:3", icon("camera") + "Scannen") + "</div>"
    + (l.length ? l.map((s) => { const d = s.document; return '<div class="card"><div class="row"><button class="hit" data-act="doc:' + d.id + '"><b class="big">' + esc(d.title) + '</b><div class="small">' + esc([TRAVEL_DOC_TYPES[d.docType]?.label, d.holderName].filter(Boolean).join(" · ")) + "</div></button>" + badge(...SEV[s.severity]) + "</div>" + (d.documentNumber ? '<button class="number" data-act="copy:' + d.id + '" aria-label="Nummer kopieren"><small>Nummer, zum Kopieren tippen</small><b>' + esc(d.documentNumber) + "</b></button>" : "") + '<p class="small">' + esc(d.expiryEpochDay != null ? "Gültig bis " + formatDate(d.expiryEpochDay) + (s.severity === "VALID" ? "" : ". " + s.hint.replace(" – ", ": ")) : d.notes || "Kein Ablaufdatum eingetragen") + "</p></div>"; }).join("") : card("", empty("Speichere Pass, Versicherung und Tickets. Die App warnt dich, wenn etwas vor oder während der Reise abläuft.")));
}
function docForm(d) {
  const x = d || { docType: "PASSPORT", holderName: names()[0] };
  form(d ? "Dokument bearbeiten" : "Neues Dokument", select("dy", "Art", labels(TRAVEL_DOC_TYPES), x.docType) + field("dt", "Bezeichnung (freiwillig)", x.title) + field("dn", "Nummer", x.documentNumber, "text", 'autocapitalize="characters" autocorrect="off"') + '<div class="field-grid">' + field("dh", "Gehört", x.holderName) + field("de", "Gültig bis", isoFromEpochDay(x.expiryEpochDay), "date") + "</div>" + field("do", "Notiz", x.notes, "textarea"), () => {
    const o = { docType: val("dy"), title: val("dt") || TRAVEL_DOC_TYPES[val("dy")].label, documentNumber: val("dn"), holderName: val("dh"), expiryEpochDay: epochDayFromIso(val("de")), notes: val("do") };
    if (d) Object.assign(d, o); else addDoc(o);
    changed("Dokument gespeichert.", true);
  }, d ? btn("del:documents:" + d.id, icon("trash"), "btn-danger", 'aria-label="Dokument löschen"') : "");
}
const countryBody = (c) => '<div class="kpi-grid" style="margin:0 0 8px">' + kpi("Notruf", c.emergencyGeneral) + kpi("Polizei", c.emergencyPolice) + kpi("Rettung", c.emergencyMedical) + kpi("Währung", c.currencyCode) + "</div>" + line("Steckdose", c.plugTypes + ", " + c.voltage) + line("Trinkgeld", c.tippingCulture) + line("Einreise", c.entryOrientation) + (c.phrases?.length ? "<h3>Kleiner Sprachführer</h3>" + c.phrases.map((p) => res(p.german, p.local)).join("") : "");
function land() {
  const c = findCountryByCode(trip().countryCode);
  return (c ? card(c.countryName, countryBody(c)) : "") + card("Andere Länder", field("landq", "Land, Region oder Währung", landQuery, "search") + '<div id="landlist">' + landList() + "</div>") + card("Flughäfen", field("airq", "Stadt, Land oder Kürzel", airQuery, "search") + '<div id="airlist">' + airList() + '</div><p class="small">' + AIRPORTS.length + " Flughäfen, ohne Internet verfügbar</p>") + card("Handgepäck nach Airline", AIRLINE_CABIN_RULES.map((a) => lib(a.airline, a.cabinDimensionsCm, line("Kabine", "bis " + fmt(a.cabinWeightKg) + " kg") + line("Koffer", "bis " + fmt(a.checkedWeightKg) + " kg") + "<p>" + esc(a.note.replace(" – ", ". ")) + "</p>")).join("") + '<p class="small">Richtwerte. Es gelten die Bedingungen deines Tickets.</p>') + '<p class="small wide">' + esc(GUIDE_DISCLAIMER) + "</p>";
}
const landList = () => searchCountries(landQuery).map((c) => lib(c.countryName, c.currencyCode + " · Notruf " + c.emergencyGeneral, countryBody(c))).join("") || '<p class="muted">Dieses Land ist noch nicht dabei.</p>';
const airList = () => searchAirports(airQuery).slice(0, 12).map((a) => lib(a.iata + " " + a.city, a.country, line("Flughafen", a.name) + line("In die Stadt", a.transferHint))).join("") || '<p class="muted">Kein Flughafen gefunden.</p>';
function emergency() {
  const c = findCountryByCode(trip().countryCode);
  return (c ? card("Notruf in " + c.countryName, '<a class="btn btn-block sos" href="tel:' + String(c.emergencyGeneral).replace(/[^0-9+]/g, "").slice(0, 12) + '">' + esc(c.emergencyGeneral) + "</a>" + res("Polizei", c.emergencyPolice) + res("Rettungsdienst", c.emergencyMedical)) : "")
    + card("Was tun, wenn …", EMERGENCY_GUIDES.map((g) => lib(g.title, "", "<ol>" + g.steps.map((s) => "<li>" + esc(s.replace(/^\d+\.\s*/, "")) + "</li>").join("") + "</ol>")).join(""))
    + card("Zum Vorzeigen", MEDICAL_PHRASE_CARDS.map((m) => lib(m.language, "", res("Hilfe!", m.emergencyCall) + res("Ich brauche einen Arzt", m.needDoctor) + res("Rufen Sie einen Krankenwagen", m.callAmbulance) + res("Wo ist die Apotheke?", m.pharmacy) + res("Ich bin allergisch gegen", m.allergyPrefix) + res("Mein Pass ist weg", m.lostPassport))).join("")) + '<p class="small wide">' + esc(EMERGENCY_ORIENTATION_NOTICE) + "</p>";
}
const KIND = { FLIGHT_BOARDING: "Flug", TRAIN_TICKET: "Bahnticket", HOTEL_VOUCHER: "Unterkunft", TRAVEL_EXPENSE: "Beleg", ID_PASSPORT: "Ausweis", GENERAL_NOTE: "Text" };
function scan() {
  const o = ocrResult;
  return card("Ticket, Beleg oder Ausweis", '<p class="muted">Der Text wird nur auf deinem iPhone gelesen.</p>' + btn("scan", icon("camera") + "Mit der Kamera scannen", "btn-primary btn-block") + '<label class="fld" style="margin-top:12px">Oder Text einfügen<textarea id="ocrtext" rows="5">' + esc(ocrText) + "</textarea></label>" + btn("parse", "Auswerten"))
    + (o ? card("Erkannt: " + (KIND[o.detectedKind] || "Text"), res("Titel", o.suggestedTitle) + [["Code oder Nummer", o.bookingOrDocNumber], ["Strecke oder Ort", o.routeOrLocation], ["Gate oder Gleis", o.gateOrPlatform], ["Platz", o.seatInfo], ["Datum", o.detectedDateEpochDay != null ? formatDate(o.detectedDateEpochDay) : ""], ["Uhrzeit", o.detectedTime], ["Betrag", o.detectedAmount != null ? money(o.detectedAmount, o.detectedCurrency) : ""], ["Gültig bis", o.detectedExpiryEpochDay != null ? formatDate(o.detectedExpiryEpochDay) : ""]].filter((x) => x[1]).map((x) => res(...x)).join("") + '<div class="row-wrap" style="margin-top:12px">' + (o.itineraryType ? btn("ocr:leg", "In den Plan", "btn-primary") : "") + (o.detectedAmount != null ? btn("ocr:money", "Als Ausgabe", o.itineraryType ? "" : "btn-primary") : "") + btn("ocr:doc", "Zu den Papieren") + btn("ocr:drop", "Verwerfen") + "</div>") : "");
}
function diary() {
  const l = [...of("journal")].sort((a, b) => b.dateEpochDay - a.dateEpochDay);
  return '<div class="wide" style="margin-bottom:12px">' + btn("diary", icon("plus") + "Eintrag", "btn-primary") + "</div>" + (l.length ? l.map((j) => '<div class="card"><button class="hit" data-act="diary:' + j.id + '"><div class="small">' + weekday(j.dateEpochDay, "long") + ", " + formatDate(j.dateEpochDay) + '</div><b class="big">' + esc(j.title) + "</b>" + (j.content ? '<p style="white-space:pre-wrap">' + esc(j.content) + "</p>" : "") + "</button></div>").join("") : card("", empty("Halte fest, was du erlebst. Ein Satz am Abend reicht.")));
}
function diaryForm(j) {
  const x = j || { dateEpochDay: todayEpochDay() };
  form(j ? "Eintrag bearbeiten" : "Neuer Eintrag", field("jt", "Überschrift", x.title) + field("jc", "Was war los?", x.content, "textarea") + field("jd", "Datum", isoFromEpochDay(x.dateEpochDay), "date"), () => {
    if (!val("jt") && !val("jc")) return need("Schreib ein paar Worte.");
    const o = { title: val("jt") || val("jc").split(/[.\n]/)[0].slice(0, 40), content: val("jc"), dateEpochDay: epochDayFromIso(val("jd")) ?? todayEpochDay() };
    if (j) Object.assign(j, o); else state.journal.push({ id: uid("jn"), tripId: trip().id, mood: "Gut", ...o });
    changed("Eintrag gespeichert.", true);
  }, j ? btn("del:journal:" + j.id, icon("trash"), "btn-danger", 'aria-label="Eintrag löschen"') : "");
}
function review() {
  const an = buildDeepAnalytics({ allTrips: trips(), selectedTrip: trip(), itinerary: of("itinerary"), packing: of("packing"), expenses: of("expenses"), documents: of("documents"), journal: of("journal"), report: report() }), top = Math.max(1, ...an.dailySpend.map((d) => d.amountEur));
  return card("Alle Reisen", '<div class="kpi-grid" style="margin:0">' + kpi("Reisen", an.portfolio.totalTrips) + kpi("Länder", an.portfolio.uniqueCountries) + kpi("Reisetage", an.portfolio.totalTravelDays) + kpi("Budget gesamt", money(an.portfolio.totalBudgetEur)) + "</div>")
    + (an.dailySpend.length ? card("Ausgaben je Tag", '<div class="bars">' + an.dailySpend.map((d) => "<div><span>" + fmt(d.amountEur, 0) + '</span><i class="on" style="height:' + (8 + 92 * d.amountEur / top) + 'px"></i><small>' + d.label + "</small></div>").join("") + '</div><p class="small">In Euro</p>') : "")
    + (an.topHeavyItems.length ? card("Am schwersten im Gepäck", an.topHeavyItems.map((h) => '<div class="row"><span>' + esc(h.item.name) + "</span><b>" + kg(h.totalGrams) + "</b></div>" + bar(100 * h.totalGrams / Math.max(1, an.topHeavyItems[0].totalGrams))).join("")) : "")
    + card("Meilensteine (" + an.milestones.filter((m) => m.unlocked).length + " von " + an.milestones.length + ")", an.milestones.map((m) => '<div class="list-item"><div><b>' + esc(m.title) + '</b><div class="small">' + esc(m.description) + "</div></div>" + badge(m.unlocked ? "Geschafft" : m.progressLabel, m.unlocked ? "good" : "info") + "</div>").join(""));
}
const fileBtn = (id, label, accept) => '<label class="btn">' + label + '<input id="' + id + '" type="file" accept="' + accept + '" hidden /></label>';
const data = () => card("Reise teilen", '<div class="row-wrap">' + btn("shareTrip", "Übersicht") + btn("csv", "Tabelle (CSV)") + "</div>")
  + card("Offene Sicherung (JSON)", '<p class="muted">Enthält alle Reisen in lesbarer Form, auch Dokumentnummern. Gib sie nur an Personen, denen du vertraust.</p><div class="row-wrap">' + btn("json", "Exportieren") + fileBtn("jsonimp", "Einlesen", ".json,application/json") + "</div>")
  + card("Verschlüsselte Sicherung", '<p class="muted">Ohne Passwort lässt sich die Datei nicht öffnen. Bewahre es gut auf.</p>' + field("bkpw", "Passwort (mindestens 6 Zeichen)", "", "password", 'autocomplete="off"') + '<div class="row-wrap">' + btn("backup", "Sichern", "btn-primary") + fileBtn("bkimp", "Wiederherstellen", ".rlbak,application/octet-stream") + "</div>");
function settings() {
  const s = state.settings;
  return card("Reisen", trips().map((t) => '<div class="list-item"><button class="hit" data-act="useTrip:' + t.id + '"><b>' + esc(t.title) + "</b> " + (t.id === trip().id ? badge("Aktiv", "good") : "") + '<div class="small">' + formatDate(t.startDateEpochDay) + " bis " + formatDate(t.endDateEpochDay) + "</div></button>" + iconBtn("trip:" + t.id, "edit", t.title + " bearbeiten") + "</div>").join("") + '<p class="row-wrap">' + btn("trip", icon("plus") + "Reise") + btn("example", "Beispielreise") + "</p>")
    + card("Aussehen", '<div class="row-wrap">' + COLOR_WORLDS.map((w) => chip("world:" + w.id, '<i class="dot" style="background:' + w.heroEnd + '"></i>' + esc({ ocean: "Ozean", alpine: "Alpen", sunset: "Terrakotta", nordic: "Nordlicht", desert: "Wüste" }[w.id]), s.colorWorld === w.id)).join("") + "</div>" + sw("darkMode", "Dunkles Design", s.darkMode) + sw("highContrast", "Hoher Kontrast", s.highContrast) + sw("reducedMotion", "Weniger Bewegung", s.reducedMotion))
    + card("Erinnerungen", sw("remindersEnabled", "An Aufgaben und Abreise erinnern", s.remindersEnabled) + (s.remindersEnabled ? select("remdays", "Vor der Abreise", { 1: "1 Tag", 3: "3 Tage", 7: "7 Tage", 14: "14 Tage" }, s.reminderDaysBefore) : ""))
    + card("App-Sperre", s.pinHash ? (biometry ? sw("biometricsEnabled", "Mit " + biometry + " entsperren", s.biometricsEnabled) : "") + btn("lockOff", "Sperre ausschalten") : '<p class="muted">Schützt Dokumentnummern und Buchungen.</p>' + field("newpin", "Neue PIN (4 bis 8 Ziffern)", "", "password", 'inputmode="numeric" maxlength="8" autocomplete="off"') + btn("lockOn", "Sperre einschalten", "btn-primary"))
    + card("Info und Datenschutz", '<p>Deine Reisedaten liegen nur auf diesem Gerät. Es gibt kein Konto, keine Werbung und kein Tracking.</p><div class="row-wrap"><a class="btn" href="' + WEB + 'privacy.html" target="_blank" rel="noopener">Datenschutzerklärung</a><a class="btn" href="' + WEB + 'support.html" target="_blank" rel="noopener">Hilfe und Kontakt</a></div><p class="small">ReiseLotse ' + VERSION + "</p>" + btn("reset", "Alle Daten zurücksetzen", "btn-danger btn-block"));
}
const TRASH = { trips: "Reise", itinerary: "Etappe", expenses: "Ausgabe", documents: "Dokument", journal: "Tagebuch" };
function trash() {
  const l = Object.entries(TRASH).flatMap(([k, t]) => state[k].filter((x) => x.isTrashed).map((x) => ({ k, t, x })));
  return card("Papierkorb", l.length ? l.map((d) => '<div class="list-item"><div><b>' + esc(d.x.title) + '</b><div class="small">' + d.t + '</div></div><div class="row-wrap">' + btn("restore:" + d.k + ":" + d.x.id, "Zurückholen", "btn-sm") + iconBtn("purge:" + d.k + ":" + d.x.id, "trash", "Endgültig löschen", "btn-danger") + "</div></div>").join("") : empty("Der Papierkorb ist leer."), "wide");
}

// ---------- Aktionen ----------
async function importText(read) {
  try {
    const lists = readPayload(await read()), n = lists.trips.filter((t) => !t.isTrashed).length;
    openModal("<h3>Sicherung einlesen?</h3><p>Sie enthält " + count(n, "Reise", "Reisen") + ' und ersetzt alle Reisen auf diesem Gerät.</p><div class="row">' + btn("close", "Abbrechen") + '<button class="btn btn-primary" id="impok">Ersetzen</button></div>');
    document.getElementById("impok").onclick = () => {
      for (const k of LISTS) state[k] = lists[k];
      if (lists.exchangeRates.length) state.exchangeRates = lists.exchangeRates;
      state.selectedTripId = null; state.settings.onboardingDone = true; closeModal(); changed("Sicherung eingelesen.", true);
    };
  } catch (e) { toast(/ReiseLotse|Backup/.test(e?.message || "") ? e.message : "Die Datei lässt sich nicht lesen. Stimmt das Passwort?"); }
}
async function resetAll() {
  try { const p = await Cap.LocalNotifications?.getPending(); if (p?.notifications?.length) await Cap.LocalNotifications.cancel({ notifications: p.notifications.map((n) => ({ id: n.id })) }); } catch {}
  try { await Native?.setPrivacy?.({ on: false }); } catch {}
  clearState(); location.reload();
}
const go = (t, key, i) => { tab = t; if (key) sub[key] = i; render(); };
const settleText = () => { const b = report().budget; return trip().title + "\nAusgegeben: " + money(b.spentEur) + "\n\n" + b.transfers.map((t) => t.fromPerson + " zahlt " + money(t.amountEur) + " an " + t.toPerson).join("\n") + "\n"; };
const TAB_OF = { itinerary: 1 };
const A = {
  close: closeModal,
  trip: (id) => tripForm(id ? byId("trips", id) : null), useTrip: (id) => { state.selectedTripId = id; packBag = "ALL"; tab = 0; changed(); },
  hit: (kind) => { query = ""; ({ plan: () => go(1), pack: () => go(2), money: () => go(3, "money", tripPhase(trip(), todayEpochDay()).phase === "after" ? 1 : 0), doc: () => go(4, "more", 0), diary: () => go(4, "more", 4), task: () => go(0) })[kind](); },
  goSub: (key, i) => go({ money: 3, more: 4 }[key], key, Number(i)),
  task: (id) => { const c = byId("checklist", id); c.isDone = !c.isDone; changed(c.isDone ? "Erledigt." : null, true); },
  editTask: (id) => { const c = id ? byId("checklist", id) : null, x = c || { phase: "ONE_WEEK", dueEpochDay: Math.max(todayEpochDay(), trip().startDateEpochDay - 7) }; form(c ? "Aufgabe bearbeiten" : "Neue Aufgabe", field("ct", "Was ist zu tun?", x.title) + '<div class="field-grid">' + select("cp", "Abschnitt", labels(CHECKLIST_PHASES), x.phase) + field("cd", "Dran am", isoFromEpochDay(x.dueEpochDay), "date") + '</div><label class="switch-row"><span>Wichtig</span><input type="checkbox" id="ci"' + (x.isHighPriority ? " checked" : "") + " /></label>", () => { if (!val("ct")) return need("Was ist zu tun?"); const o = { title: val("ct"), phase: val("cp"), dueEpochDay: epochDayFromIso(val("cd")), isHighPriority: document.getElementById("ci").checked }; if (c) Object.assign(c, o); else state.checklist.push({ id: uid("cl"), tripId: trip().id, isDone: false, ...o }); changed("Aufgabe gespeichert.", true); }, c ? btn("drop:checklist:" + c.id, icon("trash"), "btn-danger", 'aria-label="Aufgabe löschen"') : ""); },
  leg: (id) => legForm(id ? byId("itinerary", id) : null), legOn: (d) => legForm(null, Number(d)), legDone: (id) => { const i = byId("itinerary", id); i.isCompleted = !i.isCompleted; changed(i.isCompleted ? i.title + " erledigt." : null, true); },
  boarding: () => { openModal('<h3>Bordkarte einlesen</h3><p class="muted">Füge den Text aus dem Barcode deiner Bordkarte ein. Er beginnt mit M1. Ein Foto der Bordkarte liest du unter „Scannen“ ein.</p>' + field("bc", "Barcode-Text", "", "textarea") + '<div class="row">' + btn("close", "Abbrechen") + btn("bcRead", "Übernehmen", "btn-primary") + "</div>"); },
  bcRead: () => { const d = decodeIataBcbp(document.getElementById("bc").value); if (!d) return toast("Das ist kein gültiger Barcode-Text einer Bordkarte."); addLeg({ type: "FLIGHT", title: "Flug " + d.flightNumber, location: d.fromAirport + " → " + d.toAirport, bookingCode: d.pnrCode, seatOrRoom: d.seatNumber, notes: d.passengerName + ", " + d.compartmentCode }); closeModal(); changed("Flug " + d.flightNumber + " übernommen. Trage noch Datum und Uhrzeit ein.", true); },
  packMode: (m) => { packReturn = m === "1"; render(); }, packFilter: (f) => { packFilter = f; render(); }, packBag: (b) => { packBag = packBag === b ? "ALL" : b; render(); },
  pack: (id) => { const p = byId("packing", id), k = packReturn ? "isReturnChecked" : "isPacked"; p[k] = !p[k]; changed(p[k] ? p.name + " eingepackt." : null, true); }, item: (id) => itemForm(id ? byId("packing", id) : null),
  smart: () => { const t = trip(), have = new Set(of("packing").map((p) => p.name.toLowerCase())), l = generateSmartPackingList(t.id, t.style, t.endDateEpochDay - t.startDateEpochDay + 1, of("travelers").length || 1).filter((p) => !have.has(p.name.toLowerCase())); if (!l.length) return toast("Alle Vorschläge stehen schon auf deiner Liste."); state.packing.push(...l); changed(count(l.length, "Vorschlag ergänzt.", "Vorschläge ergänzt."), true); },
  pharmacy: () => { const have = new Set(of("packing").map((p) => p.name)), l = PHARMACY_TEMPLATES.filter((p) => !have.has(p.name)); if (!l.length) return toast("Die Reiseapotheke steht schon auf deiner Liste."); state.packing.push(...l.map((p) => ({ id: uid("pk"), tripId: trip().id, name: p.name, category: "HEALTH", luggageType: "HAND_LUGGAGE", quantity: 1, unitWeightGrams: p.weightGrams, assignedTo: "Alle", isMustHave: false, isPacked: false, isReturnChecked: false, notes: p.note || "" }))); changed("Reiseapotheke ergänzt.", true); },
  money: (id) => expenseForm(id ? byId("expenses", id) : null),
  person: (id) => { const p = id ? byId("travelers", id) : null; form(p ? "Name ändern" : "Neue Person", field("pn", "Name", p?.name), () => { const n = val("pn").replace(/,/g, " "); if (!n) return need("Wie heißt die Person?"); if (of("travelers").some((x) => x !== p && x.name === n)) return need("Diesen Namen gibt es schon."); if (p) { for (const e of state.expenses) if (e.tripId === p.tripId) { if (e.paidBy === p.name) e.paidBy = n; e.splitAmong = String(e.splitAmong || "Alle").split(",").map((s) => (s.trim() === p.name ? n : s.trim())).join(", "); } p.name = n; } else { state.travelers.push({ id: uid("trv"), tripId: trip().id, name: n, role: "Erwachsener", handLimitKg: trip().handLuggageLimitKg, checkedLimitKg: trip().checkedLuggageLimitKg }); trip().travelersCount = of("travelers").length; } changed("Gespeichert.", true); }); },
  dropPerson: (id) => { const p = byId("travelers", id); if (of("expenses").some((e) => e.paidBy === p.name || String(e.splitAmong).split(",").some((s) => s.trim() === p.name))) return toast(p.name + " steht noch in Ausgaben. Ändere sie zuerst."); state.travelers = state.travelers.filter((x) => x.id !== id); trip().travelersCount = of("travelers").length; changed(p.name + " entfernt.", true); },
  shareSettle: () => shareFile("ReiseLotse-Abrechnung.txt", settleText(), "Abrechnung"), swapCur: () => { [calc.from, calc.to] = [calc.to, calc.from]; render(); },
  rate: (code) => { const r = state.exchangeRates.find((x) => x.currencyCode === code); form("Kurs für " + r.currencyName, field("rv", "1 Euro sind … " + code, fmt(r.unitsPerEur, 4).replace(/\./g, ""), "number"), () => { const n = num(val("rv")); if (!(n > 0)) return need("Trage einen Kurs größer als 0 ein."); r.unitsPerEur = n; r.updatedAt = Date.now(); changed("Kurs gespeichert. Er gilt für neue Ausgaben.", true); }); },
  doc: (id) => docForm(id ? byId("documents", id) : null), copy: async (id) => { try { await navigator.clipboard.writeText(byId("documents", id).documentNumber); toast("Nummer kopiert."); } catch { toast("Kopieren hat nicht geklappt."); } }, diary: (id) => diaryForm(id ? byId("journal", id) : null),
  parse: () => { ocrText = val("ocrtext"); if (!ocrText) return toast("Füge zuerst Text ein."); ocrResult = parseTravelOcr(ocrText); render(); },
  scan: async () => { try { const shot = await Native?.scanDocument?.(); if (!shot) return toast("Der Scanner ist hier nicht verfügbar. Füge den Text ein."); const page = shot.pages?.[0]; if (!page) return; ocrText = (await Native.recognize({ data: page }))?.text || ""; ocrResult = ocrText ? parseTravelOcr(ocrText) : null; render(); if (!ocrText) toast("Kein Text erkannt. Versuche es mit mehr Licht."); } catch (e) { if (/cancel/i.test(String(e?.message))) return; toast("Der Scan hat nicht geklappt. Erlaube die Kamera in den iOS-Einstellungen oder füge den Text ein."); } },
  ocr: (kind) => { const o = ocrResult; ocrResult = null; ocrText = ""; if (kind === "drop") return render(); if (kind === "leg") { addLeg({ type: o.itineraryType, title: o.suggestedTitle, dateEpochDay: o.detectedDateEpochDay ?? trip().startDateEpochDay, startTime: o.detectedTime ? o.detectedTime.padStart(5, "0") : "", location: o.routeOrLocation, bookingCode: o.bookingOrDocNumber, gateOrPlatform: o.gateOrPlatform, seatOrRoom: o.seatInfo }); tab = 1; } else if (kind === "money") { addExpense({ title: o.suggestedTitle, category: o.suggestedExpenseCategory, amountOriginal: o.detectedAmount, currencyCode: state.exchangeRates.some((r) => r.currencyCode === o.detectedCurrency) ? o.detectedCurrency : "EUR", dateEpochDay: o.detectedDateEpochDay ?? todayEpochDay() }); tab = 3; sub.money = 0; } else { addDoc({ docType: o.docType, title: o.suggestedTitle, documentNumber: o.bookingOrDocNumber, expiryEpochDay: o.detectedExpiryEpochDay }); sub.more = 0; } changed("Übernommen.", true); },
  del: (k, id) => { byId(k, id).isTrashed = true; closeModal(); changed("Gelöscht. Liegt im Papierkorb.", true); }, drop: (k, id) => { state[k] = state[k].filter((x) => x.id !== id); closeModal(); changed("Gelöscht.", true); },
  restore: (k, id) => { byId(k, id).isTrashed = false; changed("Zurückgeholt.", true); }, purge: (k, id) => { if (k === "trips") for (const l of LISTS) if (l !== "trips") state[l] = state[l].filter((x) => x.tripId !== id); state[k] = state[k].filter((x) => x.id !== id); changed("Endgültig gelöscht.", true); },
  shareTrip: () => shareFile("ReiseLotse-Reise.txt", buildShareSummary(trip(), report()), trip().title), csv: () => shareFile("ReiseLotse-Tabelle.csv", "\uFEFF" + buildTripCsv(trip(), of("expenses"), of("packing")), "ReiseLotse-Tabelle"), json: () => shareFile("ReiseLotse-Daten.json", JSON.stringify(backupPayload(state), null, 2), "ReiseLotse-Daten"),
  backup: async () => { const pw = val("bkpw"); if (pw.length < 6) return toast("Das Passwort braucht mindestens 6 Zeichen."); try { await shareFile("ReiseLotse.rlbak", bytesToBase64(await encryptBackupPayload(backupPayload(state), pw)), "ReiseLotse-Sicherung", true); } catch { toast("Die Sicherung hat nicht geklappt."); } },
  example: () => { const d = createDemoState(), map = uid("trip"); for (const k of LISTS) state[k].push(...d[k].map((x) => (k === "trips" ? { ...x, id: map } : { ...x, tripId: map }))); state.selectedTripId = map; state.settings.onboardingDone = true; tab = 0; changed("Beispielreise angelegt.", true); },
  world: (id) => { state.settings.colorWorld = id; changed(); },
  lockOn: () => { const pin = val("newpin"); if (!/^\d{4,8}$/.test(pin)) return toast("Die PIN braucht 4 bis 8 Ziffern."); state.settings.pinHash = hashPin(pin); try { Native?.setPrivacy?.({ on: true }); } catch {} changed("App-Sperre ist an."); },
  lockOff: () => { Object.assign(state.settings, { pinHash: null, biometricsEnabled: false }); try { Native?.setPrivacy?.({ on: false }); } catch {} changed("App-Sperre ist aus."); },
  reset: () => openModal('<h3>Alle Daten zurücksetzen?</h3><p>Alle Reisen, Dokumente, Ausgaben und Einstellungen auf diesem Gerät werden gelöscht. Das lässt sich nicht rückgängig machen. Sichere deine Daten vorher unter „Daten“.</p><div class="row">' + btn("close", "Abbrechen") + btn("resetNow", "Alles löschen", "btn-danger") + "</div>"), resetNow: resetAll,
};
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab],[data-sub],[data-act]");
  if (!t) return;
  if (t.dataset.tab) { tab = Number(t.dataset.tab); haptic(); return render(); }
  if (t.dataset.sub) { const [k, i] = t.dataset.sub.split(":"); sub[k] = Number(i); return render(); }
  const [n, ...a] = t.dataset.act.split(":"); A[n]?.(...a);
});
document.addEventListener("change", async (e) => {
  const t = e.target, d = t.dataset;
  if (d.calc) { calc[d.calc] = t.tagName === "SELECT" ? t.value : num(t.value, calcDef[d.calc]); render(); }
  else if (d.set) { state.settings[d.set] = t.checked; if (d.set === "remindersEnabled" && t.checked) { persist(); if (!(await remind(true))) { state.settings.remindersEnabled = false; toast("Erlaube Mitteilungen in den iOS-Einstellungen."); } } changed(); }
  else if (t.id === "remdays") { state.settings.reminderDaysBefore = Number(t.value); changed(); }
  else if (t.id === "jsonimp" && t.files[0]) { const f = t.files[0]; t.value = ""; importText(async () => JSON.parse(await f.text())); }
  else if (t.id === "bkimp" && t.files[0]) { const f = t.files[0], pw = val("bkpw"); t.value = ""; if (!pw) return toast("Gib zuerst das Passwort der Sicherung ein."); importText(async () => decryptBackupPayload(new Uint8Array(await f.arrayBuffer()), pw)); }
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "landq") { landQuery = t.value; document.getElementById("landlist").innerHTML = landList(); }
  if (t.id === "airq") { airQuery = t.value; document.getElementById("airlist").innerHTML = airList(); }
  if (t.id !== "tsearch") return;
  query = t.value;
  if (e.isComposing) return;
  const at = t.selectionStart; render(); const n = document.getElementById("tsearch"); n.focus(); n.setSelectionRange(at, at);
});

// ---------- Rahmen ----------
function renderOnboarding(app) {
  app.innerHTML = '<div class="onboarding"><div class="card hero-card voyage"><h1>Wohin geht es?</h1><p>ReiseLotse packt mit dir, hält Plan und Papiere bereit und rechnet die Reisekasse ab. Auch ohne Netz.</p><p>Kein Konto, keine Werbung. Alles bleibt auf deinem Gerät.</p></div>' + btn("trip", icon("plus") + "Erste Reise anlegen", "btn-primary btn-block") + '<p class="muted" style="text-align:center">Erst einmal umsehen?</p>' + btn("example", "Beispielreise nach Lissabon", "btn-block") + (state.trips.some((t) => t.isTrashed) ? '<div style="margin-top:20px">' + trash() + "</div>" : "") + "</div>";
}
function renderLock(app) {
  app.innerHTML = '<div class="lock-screen">' + icon("lock") + '<h2>ReiseLotse ist gesperrt</h2><input id="pin" type="password" inputmode="numeric" maxlength="8" placeholder="PIN" aria-label="PIN" style="max-width:220px;text-align:center;font-size:22px;letter-spacing:6px" /><p class="danger" id="pinerr"></p><div class="row-wrap" style="justify-content:center"><button class="btn btn-primary" id="unlock">Entsperren</button>' + (biometry && state.settings.biometricsEnabled ? '<button class="btn" id="bio">' + esc(biometry) + "</button>" : "") + "</div></div>";
  const open = () => { if (verifyPin(val("pin"), state.settings.pinHash)) { locked = false; render(); } else document.getElementById("pinerr").textContent = "Die PIN stimmt nicht."; };
  document.getElementById("unlock").onclick = open; document.getElementById("pin").onkeydown = (e) => { if (e.key === "Enter") open(); };
  const b = document.getElementById("bio"); if (b) b.onclick = biometric;
}
async function biometric() { try { if ((await Native?.authenticate?.({ reason: "ReiseLotse entsperren" }))?.ok) { locked = false; render(); } } catch {} }

const TABS = [["plane", "Reise"], ["calendar", "Plan"], ["bag", "Packen"], ["coins", "Kasse"], ["more", "Mehr"]];
const view = { at: "", top: 0 };
function render() {
  const app = document.getElementById("app"); view.top = document.getElementById("content")?.scrollTop ?? 0; applyTheme();
  if (locked) { closeModal(); return renderLock(app); }
  if (!state.settings.onboardingDone || !trip()) return renderOnboarding(app);
  const t = trip();
  app.innerHTML = '<header class="topbar"><div><h1>' + (tab ? TABS[tab][1] : esc(t.destination || t.title)) + '</h1><div class="topbar-sub">' + esc(tab ? t.title : t.title === t.destination ? t.countryName || "Deine Reise" : t.title) + "</div></div>" + (tab ? "" : '<div class="row-wrap">' + iconBtn("trip:" + t.id, "edit", "Reise bearbeiten") + iconBtn("trip", "plus", "Neue Reise") + "</div>") + '</header><main class="content scroll" id="content">' + [renderTrip, renderPlan, renderPack, renderMoney, renderMore][tab]() + '</main><nav class="tabbar" aria-label="Bereiche">' + TABS.map((x, i) => '<button class="tab' + (i === tab ? " active" : "") + '" data-tab="' + i + '"' + (i === tab ? ' aria-current="page"' : "") + ">" + icon(x[0]) + x[1] + "</button>").join("") + "</nav>";
  const c = document.getElementById("content"), at = tab + ":" + Object.values(sub).join() + t.id; if (at === view.at) c.scrollTop = view.top; view.at = at; revealActive(c);
}
render(); remind();
(async () => { try { biometry = (await Native?.features?.())?.biometry || ""; } catch {} try { await Native?.setPrivacy?.({ on: Boolean(state.settings.pinHash) }); } catch {} if (biometry && !document.querySelector(".modal-sheet")) render(); if (locked && biometry && state.settings.biometricsEnabled) biometric(); })();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { if (state.settings.pinHash) { locked = true; render(); } } else if (!document.querySelector(".modal-sheet") && !locked && document.activeElement?.tagName !== "INPUT") render(); });
// Zugriff für die automatischen Aufnahmen (ci/demo.js); im Store-Build ist __demo nie gesetzt.
if (window.__demo) window.__gp = { addTrip, addLeg, addExpense, addDoc, LISTS, backupPayload, readPayload, encryptBackupPayload, decryptBackupPayload, createDemoState, A, get state() { return state; }, set state(v) { state = v; persist(); render(); }, go(t, k, i) { tab = t; if (k) sub[k] = i; render(); }, set(o) { if ("packFilter" in o) packFilter = o.packFilter; if ("packBag" in o) packBag = o.packBag; if ("query" in o) query = o.query; render(); } };
