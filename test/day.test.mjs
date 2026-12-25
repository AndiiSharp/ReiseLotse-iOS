import test from "node:test";
import assert from "node:assert/strict";
import { backupPayload, dayPlan, nextLeg, nextSteps, readPayload, searchTrip, tripPhase } from "../src-web/day.js";
import { buildReadinessReport, createStarterDemoTrip, decryptBackupPayload, encryptBackupPayload } from "../src-web/domain.js";

const T = 20000;
const demo = (patch = {}) => { const d = createStarterDemoTrip(T); return { ...d, ...patch }; };
const steps = (d, today) => nextSteps({ ...d, report: buildReadinessReport(d.trip, d.itinerary, d.packing, d.expenses, d.documents, d.checklist, ["Ich", "Begleitung"], today) }, today);
const asState = (d) => ({ trips: [d.trip], travelers: d.travelers, itinerary: d.itinerary, packing: d.packing, expenses: d.expenses, documents: d.documents, checklist: d.checklist, journal: d.journal, exchangeRates: [{ currencyCode: "USD", currencyName: "US-Dollar", unitsPerEur: 1.1 }] });

test("Reisephase zählt Tage richtig", () => {
  const trip = { startDateEpochDay: T, endDateEpochDay: T + 4 };
  assert.deepEqual(tripPhase(trip, T - 3), { phase: "before", days: 3, length: 5 });
  assert.deepEqual(tripPhase(trip, T), { phase: "during", day: 1, length: 5 });
  assert.deepEqual(tripPhase(trip, T + 4), { phase: "during", day: 5, length: 5 });
  assert.deepEqual(tripPhase(trip, T + 6), { phase: "after", days: 2, length: 5 });
});

test("abgelaufener Pass steht vor allem anderen", () => {
  const d = demo(); d.documents[0].expiryEpochDay = T - 5;
  const s = steps(d, T);
  assert.equal(s[0].kind, "doc"); assert.match(s[0].title, /abgelaufen/);
});

test("Aufgaben erscheinen erst, wenn sie dran sind", () => {
  const d = demo(); d.checklist.forEach((c) => { c.isDone = false; });
  assert.ok(!steps(d, T).some((s) => s.title.startsWith("Kühlschrank")));
  assert.ok(steps(d, d.trip.startDateEpochDay - 1).some((s) => s.title.startsWith("Kühlschrank")));
});

test("Pflichtgepäck wird erst kurz vor der Abreise dringend", () => {
  const d = demo(); d.packing.forEach((p) => { p.isPacked = false; });
  assert.ok(!steps(d, d.trip.startDateEpochDay - 10).some((s) => s.kind === "pack"));
  assert.ok(steps(d, d.trip.startDateEpochDay - 2).some((s) => s.kind === "pack"));
});

test("fehlende Unterkunft und leerer Plan werden gemeldet", () => {
  const d = demo(); d.itinerary = d.itinerary.filter((i) => i.type !== "HOTEL");
  assert.ok(steps(d, T).some((s) => /Unterkunft/.test(s.title)));
  d.itinerary = [];
  assert.ok(steps(d, T).some((s) => /Anreise/.test(s.title)));
});

test("nach der Reise geht es nur noch um die Kasse", () => {
  const d = demo(); d.checklist.forEach((c) => { c.isDone = true; });
  const s = steps(d, d.trip.endDateEpochDay + 2);
  assert.deepEqual(s.map((x) => x.kind), ["money"]);
});

test("Tagesplan zeigt leere Tage und Etappen außerhalb der Reise", () => {
  const trip = { startDateEpochDay: T, endDateEpochDay: T + 2 };
  const p = dayPlan(trip, [{ dateEpochDay: T, startTime: "14:00", title: "b" }, { dateEpochDay: T, startTime: "09:00", title: "a" }, { dateEpochDay: T - 1, title: "Anreise" }]);
  assert.deepEqual(p.map((x) => x.number), [null, 1, 2, 3]);
  assert.deepEqual(p[1].items.map((i) => i.title), ["a", "b"]);
  assert.equal(p[2].items.length, 0);
});

test("nächste Etappe überspringt Vergangenes von heute", () => {
  const l = [{ title: "früh", dateEpochDay: T, startTime: "08:00" }, { title: "spät", dateEpochDay: T, startTime: "18:00" }];
  assert.equal(nextLeg(l, T, "12:00").title, "spät");
  assert.equal(nextLeg(l, T, "19:00"), null);
});

test("Suche findet Buchungscode und verlangt alle Wörter", () => {
  const d = demo();
  assert.ok(searchTrip("rl84kp", d).some((h) => h.kind === "plan"));
  assert.equal(searchTrip("lissabon quatsch", d).length, 0);
  assert.equal(searchTrip("a", d).length, 0);
});

test("offene Sicherung ist Android-tauglich und kommt vollständig zurück", async () => {
  const d = demo(), s = asState(d), p = backupPayload(s);
  assert.ok(p.itinerary.every((i) => Number.isInteger(i.id) && i.tripId === 1 && typeof i.terminalOrPlatform === "string"));
  assert.equal(p.journal[0].headline, d.journal[0].title);
  const back = readPayload(await decryptBackupPayload(await encryptBackupPayload(p, "geheim"), "geheim"));
  for (const k of ["packing", "itinerary", "documents", "checklist"]) assert.equal(back[k].length, d[k].length);
  assert.ok(back.packing.every((x) => x.tripId === back.trips[0].id));
  assert.equal(back.itinerary[0].gateOrPlatform, "A22");
});

test("Android-Felder werden übersetzt, Dokumente ohne Reise bleiben erhalten", () => {
  const r = readPayload({ trips: [{ id: 7, title: "Rom", destination: "Rom", startDateEpochDay: T, endDateEpochDay: T }], itinerary: [{ id: 1, tripId: 7, title: "Flug", terminalOrPlatform: "B2", seatInfo: "4C", dateEpochDay: T }], documents: [{ id: 1, tripId: 0, title: "Pass" }], journal: [{ id: 1, tripId: 7, headline: "Kolosseum" }], packing: [{ id: 1, tripId: 99, name: "fremd" }] });
  assert.equal(r.itinerary[0].gateOrPlatform, "B2"); assert.equal(r.itinerary[0].seatOrRoom, "4C");
  assert.equal(r.journal[0].title, "Kolosseum"); assert.equal(r.documents[0].tripId, "trips_7"); assert.equal(r.packing.length, 0);
});

test("fremde und leere Dateien werden abgelehnt", () => {
  for (const bad of [null, {}, { trips: [] }, { appId: "de.anders.app", trips: [{ id: 1, destination: "x", startDateEpochDay: 1, endDateEpochDay: 2 }] }]) assert.throws(() => readPayload(bad), /ReiseLotse/);
});
