import test from "node:test";
import assert from "node:assert/strict";
import {
  AIRPORTS,
  COUNTRIES,
  DEFAULT_EXCHANGE_RATES,
  DETECTED_SCAN_KIND,
  DOC_EXPIRY_SEVERITY,
  EMERGENCY_GUIDES,
  EMERGENCY_ORIENTATION_NOTICE,
  GUIDE_DISCLAIMER,
  MEDICAL_PHRASE_CARDS,
  PHARMACY_TEMPLATES,
  TRIP_STYLES,
  buildDeepAnalytics,
  buildReadinessReport,
  calculateBudgetSummary,
  calculateGroupSettlement,
  calculateLuggageWeights,
  calculateTimezoneArrival,
  calculateTipSplit,
  convertCurrency,
  createStarterDemoTrip,
  decodeIataBcbp,
  decryptBackupPayload,
  encryptBackupPayload,
  epochDayFromYmd,
  estimateCo2OrientationKg,
  evaluateDocumentExpiry,
  findCountryByCode,
  generateSmartPackingList,
  lookupAirportByCode,
  parseTravelOcr,
  planDailyBudget,
  searchAirports,
  searchCountries,
} from "../src-web/domain.js";

const baseDay = epochDayFromYmd(2026, 6, 1);

function sampleTrip() {
  return {
    id: 1,
    title: "Lissabon Test",
    destination: "Lissabon",
    countryCode: "PT",
    countryName: "Portugal",
    style: "CITY",
    startDateEpochDay: baseDay + 10,
    endDateEpochDay: baseDay + 14,
    travelersCount: 2,
    currencyCode: "EUR",
    budgetEur: 1000.0,
    handLuggageLimitKg: 8.0,
    checkedLuggageLimitKg: 20.0,
  };
}

function approx(actual, expected, eps = 0.01) {
  assert.ok(Math.abs(actual - expected) <= eps, `Expected ${actual} to be within ${eps} of ${expected}`);
}

// 1
test("documentExpiryDetectsExpired", () => {
  const doc = { tripId: 1, docType: "PASSPORT", title: "Pass", expiryEpochDay: baseDay - 5 };
  const status = evaluateDocumentExpiry(doc, baseDay, baseDay + 14);
  assert.equal(status.severity, DOC_EXPIRY_SEVERITY.EXPIRED);
});

// 2
test("documentExpiryDetectsExpiringDuringTrip", () => {
  const doc = { tripId: 1, docType: "ID_CARD", title: "Ausweis", expiryEpochDay: baseDay + 12 };
  const status = evaluateDocumentExpiry(doc, baseDay, baseDay + 14);
  assert.equal(status.severity, DOC_EXPIRY_SEVERITY.EXPIRING_SOON);
});

// 3
test("documentExpiryDetectsSixMonthPassportRule", () => {
  const doc = { tripId: 1, docType: "PASSPORT", title: "Reisepass", expiryEpochDay: baseDay + 120 };
  const status = evaluateDocumentExpiry(doc, baseDay, baseDay + 14);
  assert.equal(status.severity, DOC_EXPIRY_SEVERITY.SIX_MONTH_NOTICE);
});

// 4
test("documentExpiryValidPassport", () => {
  const doc = { tripId: 1, docType: "PASSPORT", title: "Reisepass", expiryEpochDay: baseDay + 400 };
  const status = evaluateDocumentExpiry(doc, baseDay, baseDay + 14);
  assert.equal(status.severity, DOC_EXPIRY_SEVERITY.VALID);
});

// 5
test("documentExpiryNoExpiryDate", () => {
  const doc = { tripId: 1, docType: "BOARDING_PASS", title: "Boardingpass", expiryEpochDay: null };
  const status = evaluateDocumentExpiry(doc, baseDay, baseDay + 14);
  assert.equal(status.severity, DOC_EXPIRY_SEVERITY.NO_EXPIRY);
});

// 6
test("luggageWeightDetectsHandOverLimit", () => {
  const items = [
    { tripId: 1, name: "Laptop", luggageType: "HAND_LUGGAGE", quantity: 1, unitWeightGrams: 5500 },
    { tripId: 1, name: "Kamera", luggageType: "HAND_LUGGAGE", quantity: 1, unitWeightGrams: 3200 },
    { tripId: 1, name: "Kofferinhalt", luggageType: "CHECKED", quantity: 1, unitWeightGrams: 12000 },
  ];
  const res = calculateLuggageWeights(items, 8.0, 20.0);
  assert.equal(res.handOverLimit, true);
  assert.equal(res.checkedOverLimit, false);
  approx(res.handKg, 8.7, 0.01);
  approx(res.totalKg, 20.7, 0.01);
});

// 7
test("groupSettlementMinimizesTransfers", () => {
  const expenses = [
    { tripId: 1, title: "Hotel", amountOriginal: 300, amountEur: 300, paidBy: "Anna", splitAmong: "Alle", dateEpochDay: baseDay },
    { tripId: 1, title: "Essen", amountOriginal: 90, amountEur: 90, paidBy: "Ben", splitAmong: "Alle", dateEpochDay: baseDay },
    { tripId: 1, title: "Taxi", amountOriginal: 0, amountEur: 0, paidBy: "Clara", splitAmong: "Alle", dateEpochDay: baseDay },
  ];
  const { balances, transfers } = calculateGroupSettlement(expenses, ["Anna", "Ben", "Clara"]);
  assert.equal(balances.length, 3);
  assert.equal(transfers.length, 2);
  const sumToAnna = transfers.filter((t) => t.toPerson === "Anna").reduce((s, t) => s + t.amountEur, 0);
  approx(sumToAnna, 170.0, 0.05);
});

// 8
test("budgetSummaryComputesRemainingAndOverBudget", () => {
  const trip = sampleTrip();
  const expenses = [
    { tripId: 1, title: "Flug", amountOriginal: 650, amountEur: 650, category: "TRANSPORT", dateEpochDay: baseDay },
    { tripId: 1, title: "Hotel", amountOriginal: 500, amountEur: 500, category: "LODGING", dateEpochDay: baseDay },
  ];
  const summary = calculateBudgetSummary(trip, expenses, ["Ich"], baseDay);
  assert.equal(summary.isOverBudget, true);
  approx(summary.spentEur, 1150.0, 0.01);
  approx(summary.remainingEur, -150.0, 0.01);
  assert.equal(summary.categoryBreakdown.length, 2);
});

// 9
test("readinessReportFullScoreWhenEverythingReady", () => {
  const trip = sampleTrip();
  const itinerary = [{ tripId: 1, title: "Flug", dateEpochDay: baseDay + 10, isConfirmed: true }];
  const packing = [{ tripId: 1, name: "Pass", isMustHave: true, isPacked: true, unitWeightGrams: 50, quantity: 1 }];
  const docs = [{ tripId: 1, title: "Pass", docType: "PASSPORT", expiryEpochDay: baseDay + 400 }];
  const tasks = [{ tripId: 1, title: "Check-in", isDone: true, phase: "ONE_DAY" }];
  const report = buildReadinessReport(trip, itinerary, packing, [], docs, tasks, ["Ich"], baseDay);
  assert.equal(report.overallScore, 100);
  assert.equal(report.statusLabel, "Startklar für die Abreise");
});

// 10
test("readinessReportWarnsOnExpiredPassport", () => {
  const trip = sampleTrip();
  const docs = [{ tripId: 1, title: "Pass", docType: "PASSPORT", expiryEpochDay: baseDay - 2 }];
  const report = buildReadinessReport(trip, [], [], [], docs, [], ["Ich"], baseDay);
  assert.equal(report.expiredDocumentsCount, 1);
  assert.equal(report.statusLabel, "Achtung: Dokument abgelaufen");
});

// 11
test("smartPackingScalesWithDaysAndTravelers", () => {
  const listSingle = generateSmartPackingList(1, "BEACH", 3, 1);
  const listFamily = generateSmartPackingList(1, "BEACH", 10, 3);
  const socks1 = listSingle.find((i) => i.name.includes("Socken")).quantity;
  const socksFamily = listFamily.find((i) => i.name.includes("Socken")).quantity;
  assert.ok(socksFamily > socks1);
  assert.ok(listSingle.some((i) => i.name.includes("Badekleidung")));
});

// 12
test("allEightTripStylesGenerateNonEmptyPackingLists", () => {
  for (const style of Object.keys(TRIP_STYLES)) {
    const items = generateSmartPackingList(1, style, 5, 2);
    assert.ok(items.length >= 24, `Style ${style} had only ${items.length}`);
  }
});

// 13
test("starterDemoTripIsPopulated", () => {
  const bundle = createStarterDemoTrip(baseDay);
  assert.equal(bundle.trip.countryCode, "PT");
  assert.ok(bundle.itinerary.length >= 4);
  assert.ok(bundle.packing.length >= 20);
  assert.ok(bundle.documents.length >= 3);
  assert.ok(bundle.checklist.length >= 15);
});

// 14
test("destinationGuideLibraryHas24CountriesAndSearchWorks", () => {
  assert.equal(COUNTRIES.length, 24);
  assert.ok(findCountryByCode("JP") != null);
  const asia = searchCountries("Asien");
  assert.ok(asia.some((c) => c.countryCode === "TH"));
  assert.ok(GUIDE_DISCLAIMER.includes("Unverbindliche Orientierung"));
});

// 15
test("currencyConverterCrossRateCalculation", () => {
  const gbp = convertCurrency(108.0, 1.08, 0.85);
  approx(gbp, 85.0, 0.01);
});

// 16
test("tipSplitCalculatorWorksWithRounding", () => {
  const res = calculateTipSplit(100.0, 15.0, 4, true);
  approx(res.tipAmount, 15.0, 0.01);
  approx(res.totalAmount, 115.0, 0.01);
  approx(res.perPersonAmount, 29.0, 0.01);
});

// 17
test("timezoneArrivalHandlesDayShiftWestAndEast", () => {
  const east = calculateTimezoneArrival(22, 0, 600, 8.0);
  assert.equal(east.localArrivalHour, 16);
  assert.equal(east.dayShift, 1);
  assert.ok(east.jetlagOrientation.includes("Osten"));

  const west = calculateTimezoneArrival(10, 0, 480, -6.0);
  assert.equal(west.localArrivalHour, 12);
  assert.equal(west.dayShift, 0);
  assert.ok(west.jetlagOrientation.includes("Westen"));
});

// 18
test("dailyBudgetPlannerComputesBufferAndDailyPerPerson", () => {
  const plan = planDailyBudget(2000.0, 10, 2, 10.0);
  approx(plan.reserveBufferEur, 200.0, 0.01);
  approx(plan.usableBudgetEur, 1800.0, 0.01);
  approx(plan.perDayTotalEur, 180.0, 0.01);
  approx(plan.perDayPerPersonEur, 90.0, 0.01);
});

// 19
test("ocrParsesFlightBoardingPass", () => {
  const text = [
    "BOARDING PASS",
    "Lufthansa LH 1166",
    "FRA -> LIS",
    "PNR: RL84KP",
    "GATE: A22",
    "SEAT: 14A",
    "DEPARTURE 15.06.2026 09:15",
  ].join("\n");
  const parsed = parseTravelOcr(text);
  assert.equal(parsed.detectedKind, DETECTED_SCAN_KIND.FLIGHT_BOARDING);
  assert.equal(parsed.flightOrTrainNumber, "LH 1166");
  assert.equal(parsed.routeOrLocation, "FRA → LIS");
  assert.equal(parsed.bookingOrDocNumber, "RL84KP");
  assert.equal(parsed.gateOrPlatform, "A22");
  assert.equal(parsed.seatInfo, "14A");
  assert.equal(parsed.detectedTime, "09:15");
  assert.equal(parsed.detectedDateEpochDay, epochDayFromYmd(2026, 6, 15));
});

// 20
test("ocrParsesDeutscheBahnTicket", () => {
  const text = [
    "Deutsche Bahn Online-Ticket",
    "ICE 574",
    "Auftragsnummer: AB12CD3",
    "Gleis 7",
    "Sitzplatz: 42",
    "Abfahrt: 12.07.2026 14:22",
    "Gesamtbetrag: 69,90 EUR",
  ].join("\n");
  const parsed = parseTravelOcr(text);
  assert.equal(parsed.detectedKind, DETECTED_SCAN_KIND.TRAIN_TICKET);
  assert.equal(parsed.flightOrTrainNumber, "ICE 574");
  assert.equal(parsed.bookingOrDocNumber, "AB12CD3");
  assert.equal(parsed.gateOrPlatform, "7");
  approx(parsed.detectedAmount || 0, 69.90, 0.01);
  assert.equal(parsed.detectedCurrency, "EUR");
});

// 21
test("ocrParsesHotelVoucher", () => {
  const text = [
    "Boutique Hotel Baixa",
    "Buchungscode: BX90421",
    "Check-in: 15.06.2026",
    "Check-out: 19.06.2026",
    "Total: 520,00 EUR",
  ].join("\n");
  const parsed = parseTravelOcr(text);
  assert.equal(parsed.detectedKind, DETECTED_SCAN_KIND.HOTEL_VOUCHER);
  assert.equal(parsed.bookingOrDocNumber, "BX90421");
  assert.equal(parsed.itineraryType, "HOTEL");
  approx(parsed.detectedAmount || 0, 520.0, 0.01);
});

// 22
test("ocrParsesForeignCurrencyRestaurantReceipt", () => {
  const text = [
    "Trattoria Zurich",
    "Datum: 18.08.2026",
    "Pasta 24.00 CHF",
    "Wein 14.50 CHF",
    "GESAMT 38,50 CHF",
  ].join("\n");
  const parsed = parseTravelOcr(text);
  assert.equal(parsed.detectedKind, DETECTED_SCAN_KIND.TRAVEL_EXPENSE);
  approx(parsed.detectedAmount || 0, 38.50, 0.01);
  assert.equal(parsed.detectedCurrency, "CHF");
  assert.equal(parsed.detectedDateEpochDay, epochDayFromYmd(2026, 8, 18));
});

// 23
test("ocrParsesPassportExpiryAndNumber", () => {
  const text = [
    "BUNDESREPUBLIK DEUTSCHLAND",
    "REISEPASS / PASSPORT",
    "Pass-Nr.: C01X00T47",
    "Gültig bis: 20.11.2031",
  ].join("\n");
  const parsed = parseTravelOcr(text);
  assert.equal(parsed.detectedKind, DETECTED_SCAN_KIND.ID_PASSPORT);
  assert.equal(parsed.docType, "PASSPORT");
  assert.equal(parsed.bookingOrDocNumber, "C01X00T47");
  assert.equal(parsed.detectedExpiryEpochDay, epochDayFromYmd(2031, 11, 20));
});

// 24
test("iataBcbpDecoderParsesStandardM1BoardingPass", () => {
  const bcbp = "M1MUSTERMANN/MAX      ERL84KP FRALISLH 1166 120Y014A0012 100";
  const decoded = decodeIataBcbp(bcbp);
  assert.ok(decoded != null);
  assert.equal(decoded.passengerName, "MAX MUSTERMANN");
  assert.equal(decoded.pnrCode, "RL84KP");
  assert.equal(decoded.fromAirport, "FRA");
  assert.equal(decoded.toAirport, "LIS");
  assert.equal(decoded.flightNumber, "LH 1166");
  assert.equal(decoded.seatNumber, "14A");
  assert.equal(decoded.compartmentCode, "Economy");
});

// 25
test("iataBcbpDecoderRejectsInvalidString", () => {
  assert.equal(decodeIataBcbp("INVALID-CODE"), null);
  assert.equal(decodeIataBcbp("M0SHORT"), null);
});

// 26
test("deepAnalyticsComputesHeavyItemsAndMilestones", () => {
  const trip = sampleTrip();
  const packing = generateSmartPackingList(1, "CITY", 5, 2);
  const report = buildReadinessReport(trip, [], packing, [], [], [], ["Ich"], baseDay);
  const analytics = buildDeepAnalytics({
    allTrips: [trip],
    selectedTrip: trip,
    itinerary: [],
    packing,
    expenses: [],
    documents: [],
    journal: [],
    report,
  });
  assert.equal(analytics.topHeavyItems.length, 5);
  assert.equal(analytics.milestones.length, 8);
  assert.ok(analytics.topHeavyItems[0].totalGrams >= analytics.topHeavyItems[analytics.topHeavyItems.length - 1].totalGrams);
});

// 27
test("co2OrientationShowsRailLowerThanFlight", () => {
  const flight = estimateCo2OrientationKg(1000, "FLUG");
  const rail = estimateCo2OrientationKg(1000, "BAHN");
  assert.ok(flight > rail * 4);
});

// 28
test("emergencyKitLibraryHasGuidesPharmacyAnd6Languages", () => {
  assert.equal(EMERGENCY_GUIDES.length, 6);
  assert.equal(MEDICAL_PHRASE_CARDS.length, 6);
  assert.ok(PHARMACY_TEMPLATES.length >= 12);
  assert.ok(EMERGENCY_ORIENTATION_NOTICE.includes("unverbindlichen"));
});

// 29
test("backupEncryptDecryptRoundTripPreservesData", async () => {
  const payload = {
    schemaVersion: 1,
    trips: [sampleTrip()],
    exchangeRates: DEFAULT_EXCHANGE_RATES,
  };
  const blob = await encryptBackupPayload(payload, "TestPass123!");
  const restored = await decryptBackupPayload(blob, "TestPass123!");
  assert.equal(restored.trips.length, 1);
  assert.equal(restored.trips[0].title, "Lissabon Test");
  assert.equal(restored.exchangeRates.length, 24);
});

// 30
test("backupDecryptFailsWithWrongPassword", async () => {
  const payload = { schemaVersion: 1, trips: [sampleTrip()] };
  const blob = await encryptBackupPayload(payload, "RightPass1");
  await assert.rejects(() => decryptBackupPayload(blob, "WrongPass2"));
});

// 31
test("airportDirectoryHas60AirportsAndLookupWorks", () => {
  assert.equal(AIRPORTS.length, 60);
  const lis = lookupAirportByCode("lis");
  assert.ok(lis != null);
  assert.equal(lis.city, "Lissabon");
});

// 32
test("airportDirectorySearchFindsByCityOrCountry", () => {
  const spain = searchAirports("Spanien");
  assert.ok(spain.some((a) => a.iata === "PMI"));
  assert.ok(spain.some((a) => a.iata === "BCN"));
});
