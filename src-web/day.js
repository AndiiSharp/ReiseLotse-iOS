// Tagesablauf einer Reise: nächste Schritte, Tagesplan, Suche und offene Sicherung.
import { formatShortDate } from "./domain.js";

export const LISTS = ["trips", "travelers", "itinerary", "packing", "expenses", "documents", "checklist", "journal"];

/** before, during oder after, dazu der laufende Reisetag. */
export function tripPhase(trip, today) {
  const length = Math.max(1, trip.endDateEpochDay - trip.startDateEpochDay + 1);
  if (today < trip.startDateEpochDay) return { phase: "before", days: trip.startDateEpochDay - today, length };
  if (today > trip.endDateEpochDay) return { phase: "after", days: today - trip.endDateEpochDay, length };
  return { phase: "during", day: today - trip.startDateEpochDay + 1, length };
}

/** Was jetzt dran ist, Dringendes zuerst. Jeder Eintrag nennt das Ziel, das ihn erledigt. */
export function nextSteps({ trip, report, checklist = [], itinerary = [] }, today) {
  const { phase, days } = tripPhase(trip, today), out = [];
  const add = (rank, kind, title, detail, id = "") => out.push({ rank, kind, title, detail, id });
  if (phase !== "after") {
    for (const s of report.documentStatuses) {
      if (s.severity === "EXPIRED") add(0, "doc", s.document.title + " ist abgelaufen", s.hint, s.document.id);
      else if (s.severity === "EXPIRING_SOON") add(1, "doc", s.document.title + " läuft bald ab", s.hint, s.document.id);
      else if (s.severity === "SIX_MONTH_NOTICE" && phase === "before") add(4, "doc", s.document.title + " prüfen", "Weniger als 6 Monate gültig nach der Rückreise. Manche Länder verlangen das.", s.document.id);
    }
  }
  const due = checklist.filter((t) => !t.isDone && t.dueEpochDay != null && t.dueEpochDay <= today)
    .sort((a, b) => (b.isHighPriority - a.isHighPriority) || a.dueEpochDay - b.dueEpochDay);
  for (const t of due) add(t.isHighPriority ? 2 : 5, "task", t.title, t.dueEpochDay === today ? "Heute dran" : "Seit " + formatShortDate(t.dueEpochDay) + " dran", t.id);
  if (phase === "before") {
    if (days <= 3 && report.unpackedMustHaves) add(1, "pack", report.unpackedMustHaves === 1 ? "1 wichtige Sache fehlt noch im Gepäck" : report.unpackedMustHaves + " wichtige Sachen fehlen noch im Gepäck", "Als wichtig markiert und noch nicht eingepackt");
    if (report.luggage.handOverLimit) add(2, "pack", "Handgepäck ist zu schwer", kg(report.luggage.handKg) + " bei erlaubten " + kg(report.luggage.handLimitKg));
    if (report.luggage.checkedOverLimit) add(2, "pack", "Koffer ist zu schwer", kg(report.luggage.checkedKg) + " bei erlaubten " + kg(report.luggage.checkedLimitKg));
    if (!itinerary.length) add(3, "plan", "Trage deine Anreise ein", "Flug, Bahn oder Fahrt mit Uhrzeit und Buchungscode");
    else if (!itinerary.some((i) => i.type === "HOTEL") && trip.endDateEpochDay > trip.startDateEpochDay) add(4, "plan", "Noch keine Unterkunft im Plan", "Trage Hotel oder Ferienwohnung mit Adresse ein");
  }
  if (phase === "after" && report.budget.transfers.length) add(1, "money", "Reisekasse ausgleichen", report.budget.transfers.length === 1 ? "1 Zahlung offen" : report.budget.transfers.length + " Zahlungen offen");
  return out.sort((a, b) => a.rank - b.rank);
}
const kg = (n) => n.toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " kg";

const byTime = (a, b) => a.dateEpochDay - b.dateEpochDay || String(a.startTime || "").localeCompare(String(b.startTime || ""));

/** Alle Reisetage mit ihren Etappen, auch leere Tage; Etappen außerhalb des Zeitraums bekommen einen eigenen Tag. */
export function dayPlan(trip, itinerary) {
  const days = new Map();
  for (let d = trip.startDateEpochDay; d <= Math.min(trip.endDateEpochDay, trip.startDateEpochDay + 119); d++) days.set(d, []);
  for (const i of [...itinerary].sort(byTime)) { if (!days.has(i.dateEpochDay)) days.set(i.dateEpochDay, []); days.get(i.dateEpochDay).push(i); }
  return [...days].sort((a, b) => a[0] - b[0]).map(([day, items]) => ({ day, items, number: day >= trip.startDateEpochDay && day <= trip.endDateEpochDay ? day - trip.startDateEpochDay + 1 : null }));
}

/** Nächste offene Etappe; vergangene Uhrzeiten von heute zählen nicht mehr. */
export function nextLeg(itinerary, today, clock) {
  return [...itinerary].sort(byTime).find((i) => !i.isCompleted && (i.dateEpochDay > today || (i.dateEpochDay === today && (!i.startTime || i.startTime >= clock)))) || null;
}

/** Durchsucht eine Reise; alle Wörter müssen vorkommen. */
export function searchTrip(query, { itinerary = [], packing = [], expenses = [], documents = [], checklist = [], journal = [] }) {
  const words = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length || words.join("").length < 2) return [];
  const hit = (...parts) => { const t = parts.filter(Boolean).join(" ").toLowerCase(); return words.every((w) => t.includes(w)); };
  return [
    ...itinerary.filter((x) => hit(x.title, x.location, x.bookingCode, x.gateOrPlatform, x.seatOrRoom, x.notes)).map((x) => ({ kind: "plan", type: "Plan", id: x.id, title: x.title, detail: [formatShortDate(x.dateEpochDay), x.startTime, x.bookingCode].filter(Boolean).join(" · ") })),
    ...documents.filter((x) => hit(x.title, x.documentNumber, x.holderName, x.notes)).map((x) => ({ kind: "doc", type: "Dokument", id: x.id, title: x.title, detail: x.documentNumber || "" })),
    ...packing.filter((x) => hit(x.name)).map((x) => ({ kind: "pack", type: "Gepäck", id: x.id, title: x.name, detail: x.isPacked ? "Eingepackt" : "Noch offen" })),
    ...expenses.filter((x) => hit(x.title, x.paidBy, x.notes)).map((x) => ({ kind: "money", type: "Ausgabe", id: x.id, title: x.title, detail: formatShortDate(x.dateEpochDay) })),
    ...checklist.filter((x) => hit(x.title)).map((x) => ({ kind: "task", type: "Aufgabe", id: x.id, title: x.title, detail: x.isDone ? "Erledigt" : "Offen" })),
    ...journal.filter((x) => hit(x.title, x.content)).map((x) => ({ kind: "diary", type: "Tagebuch", id: x.id, title: x.title, detail: formatShortDate(x.dateEpochDay) })),
  ].slice(0, 30);
}

// Die Android-App nutzt Zahlen als Kennung und nennt drei Felder anders. Die Sicherung trägt beide Schreibweisen,
// damit dieselbe Datei auf beiden Geräten funktioniert.
const TWINS = { itinerary: [["gateOrPlatform", "terminalOrPlatform"], ["seatOrRoom", "seatInfo"]], journal: [["title", "headline"]] };

export function backupPayload(state) {
  const tripNo = new Map(state.trips.map((t, i) => [t.id, i + 1]));
  const out = { appId: "de.reiselotse.app", schemaVersion: 1, exportedAt: Date.now() };
  for (const k of LISTS) out[k] = state[k].map((x, i) => {
    const y = { ...x, id: i + 1 };
    if (k !== "trips") y.tripId = tripNo.get(x.tripId) ?? 0;
    for (const [ios, android] of TWINS[k] || []) y[android] = x[ios] ?? "";
    if (k === "journal") y.place = x.place || "";
    return y;
  });
  out.exchangeRates = state.exchangeRates.map((r) => ({ ...r }));
  return out;
}

/** Prüft eine Sicherung und übersetzt sie in die Form dieser App. Wirft bei fremden Dateien. */
export function readPayload(p) {
  if (!p || typeof p !== "object" || !Array.isArray(p.trips) || (p.appId && p.appId !== "de.reiselotse.app") || !p.trips.some((t) => t?.destination != null && Number.isFinite(t.startDateEpochDay) && Number.isFinite(t.endDateEpochDay) && !t.isTrashed)) throw new Error("In dieser Datei sind keine ReiseLotse-Reisen.");
  const out = {}, id = (k, v) => k + "_" + v;
  for (const k of LISTS) out[k] = (Array.isArray(p[k]) ? p[k] : []).filter((x) => x && x.id != null).map((x) => {
    const y = { ...x, id: id(k, x.id) };
    if (k !== "trips") y.tripId = id("trips", x.tripId);
    for (const [ios, android] of TWINS[k] || []) y[ios] = x[ios] || x[android] || "";
    return y;
  });
  const trips = new Set(out.trips.map((t) => t.id));
  for (const k of LISTS) if (k !== "trips" && k !== "documents") out[k] = out[k].filter((x) => trips.has(x.tripId));
  // Android kennt Dokumente ohne Reise; sie gehören hier zur ersten Reise
  for (const d of out.documents) if (!trips.has(d.tripId)) d.tripId = out.trips.find((t) => !t.isTrashed).id;
  out.exchangeRates = (Array.isArray(p.exchangeRates) ? p.exchangeRates : []).filter((r) => r?.currencyCode && r.unitsPerEur > 0);
  return out;
}
