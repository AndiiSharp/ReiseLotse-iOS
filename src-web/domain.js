import {
  GUIDE_DISCLAIMER,
  EMERGENCY_ORIENTATION_NOTICE,
  AIRPORTS,
  COUNTRIES,
  PHARMACY_TEMPLATES,
  EMERGENCY_GUIDES,
  MEDICAL_PHRASE_CARDS,
  DEFAULT_EXCHANGE_RATES,
  CORE_PACKING_RULES,
  STYLE_PACKING_RULES,
} from "./data.js";

export {
  GUIDE_DISCLAIMER,
  EMERGENCY_ORIENTATION_NOTICE,
  AIRPORTS,
  COUNTRIES,
  PHARMACY_TEMPLATES,
  EMERGENCY_GUIDES,
  MEDICAL_PHRASE_CARDS,
  DEFAULT_EXCHANGE_RATES,
};

export const COLOR_WORLDS = [
  { id: "ocean", name: "Ozean-Kompass", heroStart: "#0A2E47", heroMid: "#115273", heroEnd: "#187A9E", accent: "#26C6DA", accent2: "#00ACC1" },
  { id: "alpine", name: "Alpin-Smaragd", heroStart: "#0B3629", heroMid: "#145C46", heroEnd: "#1E8767", accent: "#34D399", accent2: "#10B981" },
  { id: "sunset", name: "Terrakotta-Sonne", heroStart: "#4A1B14", heroMid: "#8C3523", heroEnd: "#C95B34", accent: "#FF8A65", accent2: "#E65100" },
  { id: "nordic", name: "Nordic-Indigo", heroStart: "#161B40", heroMid: "#293575", heroEnd: "#4353A8", accent: "#8C9EFF", accent2: "#5C6BC0" },
  { id: "desert", name: "Wüsten-Bernstein", heroStart: "#3F280D", heroMid: "#784E17", heroEnd: "#B37B26", accent: "#F59E0B", accent2: "#D97706" },
];

export const TRIP_STYLES = {
  BEACH: { id: "BEACH", label: "Strandurlaub", subtitle: "Sonne, Meer & Erholung", defaultHandLimitKg: 8.0, defaultCheckedLimitKg: 20.0 },
  CITY: { id: "CITY", label: "Städtetrip", subtitle: "Kultur, Sightseeing & Kulinarik", defaultHandLimitKg: 8.0, defaultCheckedLimitKg: 15.0 },
  BUSINESS: { id: "BUSINESS", label: "Geschäftsreise", subtitle: "Termine, Laptop & Formal", defaultHandLimitKg: 8.0, defaultCheckedLimitKg: 20.0 },
  HIKING: { id: "HIKING", label: "Wander- & Outdoor-Trip", subtitle: "Berge, Natur & Funktionskleidung", defaultHandLimitKg: 7.0, defaultCheckedLimitKg: 18.0 },
  LONG_HAUL: { id: "LONG_HAUL", label: "Fernreise", subtitle: "Langstrecke, Zeitzonen & Visum", defaultHandLimitKg: 8.0, defaultCheckedLimitKg: 23.0 },
  FAMILY: { id: "FAMILY", label: "Familienurlaub", subtitle: "Reisen mit Kindern & Puffer", defaultHandLimitKg: 8.0, defaultCheckedLimitKg: 23.0 },
  WINTER: { id: "WINTER", label: "Winter- & Skiurlaub", subtitle: "Kälte, Schnee & Ausrüstung", defaultHandLimitKg: 8.0, defaultCheckedLimitKg: 23.0 },
  ROADTRIP: { id: "ROADTRIP", label: "Roadtrip & Camping", subtitle: "Auto, Flexibilität & Etappen", defaultHandLimitKg: 10.0, defaultCheckedLimitKg: 25.0 },
};

export const ITINERARY_TYPES = {
  FLIGHT: { id: "FLIGHT", label: "Flug", shortCode: "FLG" },
  TRAIN: { id: "TRAIN", label: "Bahn / Zug", shortCode: "ZUG" },
  HOTEL: { id: "HOTEL", label: "Unterkunft / Hotel", shortCode: "HTL" },
  CAR: { id: "CAR", label: "Mietwagen / Fahrt", shortCode: "PKW" },
  FERRY: { id: "FERRY", label: "Fähre / Schiff", shortCode: "FÄH" },
  ACTIVITY: { id: "ACTIVITY", label: "Aktivität / Tour", shortCode: "AKT" },
  RESTAURANT: { id: "RESTAURANT", label: "Restaurant / Essen", shortCode: "ESS" },
  TRANSFER: { id: "TRANSFER", label: "Transfer / Bus", shortCode: "TRF" },
};

export const PACKING_CATEGORIES = {
  DOCUMENTS: { id: "DOCUMENTS", label: "Dokumente & Geld", sortOrder: 1 },
  CLOTHING: { id: "CLOTHING", label: "Kleidung & Schuhe", sortOrder: 2 },
  TECH: { id: "TECH", label: "Technik & Kabel", sortOrder: 3 },
  HEALTH: { id: "HEALTH", label: "Reiseapotheke & Gesundheit", sortOrder: 4 },
  HYGIENE: { id: "HYGIENE", label: "Hygiene & Pflege", sortOrder: 5 },
  OUTDOOR: { id: "OUTDOOR", label: "Wetter, Strand & Outdoor", sortOrder: 6 },
  FAMILY: { id: "FAMILY", label: "Familie & Kinder", sortOrder: 7 },
  MISC: { id: "MISC", label: "Sonstiges & Komfort", sortOrder: 8 },
};

export const LUGGAGE_TYPES = {
  HAND_LUGGAGE: { id: "HAND_LUGGAGE", label: "Handgepäck", shortLabel: "Handgepäck" },
  CHECKED: { id: "CHECKED", label: "Aufgabegepäck", shortLabel: "Koffer" },
  DAYPACK: { id: "DAYPACK", label: "Tagesrucksack", shortLabel: "Rucksack" },
  WORN: { id: "WORN", label: "Am Körper", shortLabel: "Am Körper" },
};

export const EXPENSE_CATEGORIES = {
  LODGING: { id: "LODGING", label: "Unterkunft" },
  TRANSPORT: { id: "TRANSPORT", label: "Flug, Bahn & Transport" },
  FOOD: { id: "FOOD", label: "Verpflegung & Restaurants" },
  ACTIVITIES: { id: "ACTIVITIES", label: "Ausflüge & Tickets" },
  SHOPPING: { id: "SHOPPING", label: "Einkäufe & Souvenirs" },
  INSURANCE_VISA: { id: "INSURANCE_VISA", label: "Versicherung, Visum & Gebühren" },
  OTHER: { id: "OTHER", label: "Sonstiges" },
};

export const TRAVEL_DOC_TYPES = {
  PASSPORT: { id: "PASSPORT", label: "Reisepass", requiresExpiryCheck: true },
  ID_CARD: { id: "ID_CARD", label: "Personalausweis", requiresExpiryCheck: true },
  DRIVERS_LICENSE: { id: "DRIVERS_LICENSE", label: "Führerschein / IDP", requiresExpiryCheck: true },
  BOARDING_PASS: { id: "BOARDING_PASS", label: "Flugticket / Boardingpass", requiresExpiryCheck: false },
  TRAIN_TICKET: { id: "TRAIN_TICKET", label: "Bahnticket", requiresExpiryCheck: false },
  HOTEL_VOUCHER: { id: "HOTEL_VOUCHER", label: "Hotelvoucher", requiresExpiryCheck: false },
  INSURANCE: { id: "INSURANCE", label: "Reiseversicherung / EHIC", requiresExpiryCheck: true },
  VACCINATION: { id: "VACCINATION", label: "Impfpass / Gesundheit", requiresExpiryCheck: false },
  VISA: { id: "VISA", label: "Visum / ESTA / eTA", requiresExpiryCheck: true },
  CAR_RENTAL: { id: "CAR_RENTAL", label: "Mietwagen-Buchung", requiresExpiryCheck: false },
};

export const CHECKLIST_PHASES = {
  FOUR_WEEKS: { id: "FOUR_WEEKS", label: "4 Wochen vorher", sortOrder: 1 },
  ONE_WEEK: { id: "ONE_WEEK", label: "1 Woche vorher", sortOrder: 2 },
  ONE_DAY: { id: "ONE_DAY", label: "1 Tag vorher", sortOrder: 3 },
  DEPARTURE: { id: "DEPARTURE", label: "Abreisetag", sortOrder: 4 },
  ON_TRIP: { id: "ON_TRIP", label: "Unterwegs", sortOrder: 5 },
  AFTER_TRIP: { id: "AFTER_TRIP", label: "Nach der Reise", sortOrder: 6 },
};

export const DOC_EXPIRY_SEVERITY = {
  VALID: "VALID",
  SIX_MONTH_NOTICE: "SIX_MONTH_NOTICE",
  EXPIRING_SOON: "EXPIRING_SOON",
  EXPIRED: "EXPIRED",
  NO_EXPIRY: "NO_EXPIRY",
};

export const DETECTED_SCAN_KIND = {
  FLIGHT_BOARDING: "FLIGHT_BOARDING",
  TRAIN_TICKET: "TRAIN_TICKET",
  HOTEL_VOUCHER: "HOTEL_VOUCHER",
  TRAVEL_EXPENSE: "TRAVEL_EXPENSE",
  ID_PASSPORT: "ID_PASSPORT",
  GENERAL_NOTE: "GENERAL_NOTE",
};

export const AIRLINE_CABIN_RULES = [
  { airline: "Lufthansa / Eurowings (Standard)", cabinDimensionsCm: "55 × 40 × 23 cm", cabinWeightKg: 8.0, checkedWeightKg: 23.0, note: "Unverbindlicher Richtwert – Tarifbedingungen prüfen" },
  { airline: "Condor / TUIfly", cabinDimensionsCm: "55 × 40 × 20 cm", cabinWeightKg: 8.0, checkedWeightKg: 20.0, note: "Economy Classic Richtwert" },
  { airline: "Ryanair (Klein-Handgepäck)", cabinDimensionsCm: "40 × 20 × 25 cm", cabinWeightKg: 10.0, checkedWeightKg: 20.0, note: "Ohne Priority nur unter dem Sitz" },
  { airline: "easyJet (Standard-Kabine)", cabinDimensionsCm: "45 × 36 × 20 cm", cabinWeightKg: 15.0, checkedWeightKg: 23.0, note: "Großes Handgepäck oft aufpreispflichtig" },
  { airline: "Swiss / Austrian", cabinDimensionsCm: "55 × 40 × 23 cm", cabinWeightKg: 8.0, checkedWeightKg: 23.0, note: "Economy Standard Richtwert" },
  { airline: "Emirates / Fernstrecke", cabinDimensionsCm: "55 × 38 × 20 cm", cabinWeightKg: 7.0, checkedWeightKg: 25.0, note: "Je nach Buchungsklasse 20–30 kg" },
];

// --- Date & Formatting helpers ---
export function uid(prefix = "id") {
  return prefix + "_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function epochDayFromYmd(year, month, day) {
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

export function todayEpochDay() {
  const now = new Date();
  return epochDayFromYmd(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function ymdFromEpochDay(epochDay) {
  const d = new Date(epochDay * 86400000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}

export function isoFromEpochDay(epochDay) {
  if (epochDay == null) return "";
  const { y, m, d } = ymdFromEpochDay(epochDay);
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function epochDayFromIso(iso) {
  if (!iso) return null;
  const m = String(iso).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return epochDayFromYmd(Number(m[1]), Number(m[2]), Number(m[3]));
}

export function formatDate(epochDay) {
  if (epochDay == null) return "–";
  const { y, m, d } = ymdFromEpochDay(epochDay);
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
}

export function formatShortDate(epochDay) {
  if (epochDay == null) return "–";
  const { m, d } = ymdFromEpochDay(epochDay);
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.`;
}

export function formatEur(amount) {
  return Number(amount || 0).toFixed(2).replace(".", ",") + " €";
}

export function formatCurrency(amount, currencyCode = "EUR") {
  const code = String(currencyCode || "EUR").toUpperCase();
  const sym = code === "EUR" ? "€" : code === "USD" ? "$" : code === "GBP" ? "£" : code === "CHF" ? "CHF" : code === "JPY" ? "¥" : code;
  return Number(amount || 0).toFixed(2).replace(".", ",") + " " + sym;
}

const round2 = (n) => Math.round(n * 100) / 100;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// --- TravelReadinessEngine ---
export function evaluateDocumentExpiry(doc, referenceEpochDay, tripEndEpochDay) {
  const expiry = doc.expiryEpochDay;
  if (expiry == null) {
    return { document: doc, severity: DOC_EXPIRY_SEVERITY.NO_EXPIRY, daysUntilExpiry: null, hint: "Kein Ablaufdatum hinterlegt" };
  }
  const daysLeft = expiry - referenceEpochDay;
  const docType = doc.docType || "PASSPORT";
  const checkDate = tripEndEpochDay != null ? tripEndEpochDay : referenceEpochDay;
  const daysAfterTrip = expiry - checkDate;

  if (daysLeft < 0) {
    return { document: doc, severity: DOC_EXPIRY_SEVERITY.EXPIRED, daysUntilExpiry: daysLeft, hint: `Seit ${Math.abs(daysLeft)} Tagen abgelaufen – vor Abreise erneuern` };
  }
  if (daysAfterTrip < 0) {
    return { document: doc, severity: DOC_EXPIRY_SEVERITY.EXPIRING_SOON, daysUntilExpiry: daysLeft, hint: `Läuft während der Reise ab (in ${daysLeft} Tagen)` };
  }
  if (daysLeft <= 30) {
    return { document: doc, severity: DOC_EXPIRY_SEVERITY.EXPIRING_SOON, daysUntilExpiry: daysLeft, hint: `Läuft in ${daysLeft} Tagen ab` };
  }
  if (docType === "PASSPORT" && daysAfterTrip < 180) {
    return {
      document: doc,
      severity: DOC_EXPIRY_SEVERITY.SIX_MONTH_NOTICE,
      daysUntilExpiry: daysLeft,
      hint: "Weniger als 6 Monate Restgültigkeit nach Rückreise (unverbindlicher Hinweis: viele Länder außerhalb der EU verlangen 6 Monate)",
    };
  }
  return { document: doc, severity: DOC_EXPIRY_SEVERITY.VALID, daysUntilExpiry: daysLeft, hint: `Noch ${daysLeft} Tage gültig` };
}

export function calculateLuggageWeights(items, handLimitKg = 8.0, checkedLimitKg = 20.0) {
  let hand = 0, checked = 0, daypack = 0, worn = 0;
  for (const item of items || []) {
    const w = Math.max(0, Number(item.unitWeightGrams) || 0) * Math.max(1, Number(item.quantity) || 1);
    switch (item.luggageType) {
      case "HAND_LUGGAGE": hand += w; break;
      case "DAYPACK": daypack += w; break;
      case "WORN": worn += w; break;
      default: checked += w; break;
    }
  }
  const total = hand + checked + daypack + worn;
  return {
    handLuggageGrams: hand,
    checkedLuggageGrams: checked,
    daypackGrams: daypack,
    wornGrams: worn,
    totalGrams: total,
    handKg: hand / 1000,
    checkedKg: checked / 1000,
    daypackKg: daypack / 1000,
    totalKg: total / 1000,
    handLimitKg,
    checkedLimitKg,
    handOverLimit: hand / 1000 > handLimitKg + 0.001,
    checkedOverLimit: checked / 1000 > checkedLimitKg + 0.001,
  };
}

export function calculateGroupSettlement(expenses, travelerNames) {
  const cleaned = [...new Set((travelerNames || []).map((n) => String(n).trim()).filter(Boolean))];
  const participants = cleaned.length ? cleaned : ["Ich"];
  const paidMap = new Map(participants.map((p) => [p, 0]));
  const shareMap = new Map(participants.map((p) => [p, 0]));

  for (const exp of expenses || []) {
    const amt = Number(exp.amountEur) || 0;
    if (amt <= 0) continue;
    const payer = String(exp.paidBy || "").trim() || participants[0];
    paidMap.set(payer, (paidMap.get(payer) || 0) + amt);
    if (!shareMap.has(payer)) shareMap.set(payer, 0);

    const rawSplit = String(exp.splitAmong || "").trim();
    const targets = (!rawSplit || rawSplit.toLowerCase() === "alle")
      ? participants
      : rawSplit.split(",").map((s) => s.trim()).filter(Boolean);
    const actualTargets = targets.length ? targets : participants;
    const each = amt / actualTargets.length;
    for (const t of actualTargets) {
      shareMap.set(t, (shareMap.get(t) || 0) + each);
      if (!paidMap.has(t)) paidMap.set(t, 0);
    }
  }

  const allNames = [...new Set([...paidMap.keys(), ...shareMap.keys()])];
  const balances = allNames.map((name) => {
    const paidEur = paidMap.get(name) || 0;
    const fairShareEur = shareMap.get(name) || 0;
    return { name, paidEur, fairShareEur, netBalanceEur: round2(paidEur - fairShareEur) };
  }).sort((a, b) => b.netBalanceEur - a.netBalanceEur);

  const debtors = balances.filter((b) => b.netBalanceEur < -0.01).map((b) => ({ name: b.name, amt: Math.abs(b.netBalanceEur) }));
  const creditors = balances.filter((b) => b.netBalanceEur > 0.01).map((b) => ({ name: b.name, amt: b.netBalanceEur }));
  const transfers = [];
  let di = 0, ci = 0;
  while (di < debtors.length && ci < creditors.length) {
    const d = debtors[di];
    const c = creditors[ci];
    const settled = Math.min(d.amt, c.amt);
    const rounded = round2(settled);
    if (rounded >= 0.01) transfers.push({ fromPerson: d.name, toPerson: c.name, amountEur: rounded });
    d.amt -= settled;
    c.amt -= settled;
    if (d.amt < 0.01) di++;
    if (c.amt < 0.01) ci++;
  }
  return { balances, transfers };
}

export function calculateBudgetSummary(trip, expenses, travelerNames, todayDay = todayEpochDay()) {
  const spentEur = (expenses || []).reduce((s, e) => s + (Number(e.amountEur) || 0), 0);
  const budgetEur = Math.max(0, Number(trip.budgetEur) || 0);
  const remainingEur = budgetEur - spentEur;
  const usedPercent = budgetEur > 0 ? (spentEur / budgetEur) * 100 : 0;
  const tripDays = Math.max(1, (trip.endDateEpochDay - trip.startDateEpochDay) + 1);
  const elapsedDays = todayDay < trip.startDateEpochDay ? 0 : todayDay > trip.endDateEpochDay ? tripDays : (todayDay - trip.startDateEpochDay + 1);
  const remainingDays = Math.max(1, tripDays - elapsedDays);
  const dailyAverageEur = elapsedDays > 0 ? spentEur / elapsedDays : spentEur / tripDays;
  const dailyRemainingEur = remainingEur > 0 ? remainingEur / remainingDays : 0;
  const projectedTotalEur = elapsedDays > 0 ? dailyAverageEur * tripDays : spentEur;

  const categoryBreakdown = Object.values(EXPENSE_CATEGORIES)
    .map((cat) => {
      const amountEur = (expenses || []).filter((e) => e.category === cat.id).reduce((s, e) => s + (Number(e.amountEur) || 0), 0);
      return amountEur > 0 ? { category: cat.id, label: cat.label, amountEur, sharePercent: spentEur > 0 ? (amountEur / spentEur) * 100 : 0 } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.amountEur - a.amountEur);

  const { balances, transfers } = calculateGroupSettlement(expenses, travelerNames);
  return {
    budgetEur, spentEur, remainingEur, usedPercent, tripDays, dailyAverageEur, dailyRemainingEur, projectedTotalEur,
    isOverBudget: budgetEur > 0 && spentEur > budgetEur,
    categoryBreakdown, balances, transfers,
  };
}

export function buildReadinessReport(trip, itinerary, packing, expenses, documents, tasks, travelerNames, todayDay = todayEpochDay()) {
  const tripDurationDays = Math.max(1, (trip.endDateEpochDay - trip.startDateEpochDay) + 1);
  const daysUntilDeparture = trip.startDateEpochDay - todayDay;

  const totalPackingCount = (packing || []).length;
  const packedCount = (packing || []).filter((p) => p.isPacked).length;
  const unpackedMustHaves = (packing || []).filter((p) => p.isMustHave && !p.isPacked).length;
  const packingScore = totalPackingCount === 0
    ? 20
    : clamp(Math.round((packedCount / totalPackingCount) * 100 - Math.min(25, unpackedMustHaves * 5)), 0, 100);

  const documentStatuses = (documents || []).map((d) => evaluateDocumentExpiry(d, todayDay, trip.endDateEpochDay));
  const expiredDocumentsCount = documentStatuses.filter((s) => s.severity === DOC_EXPIRY_SEVERITY.EXPIRED).length;
  const expiringDocumentsCount = documentStatuses.filter((s) => s.severity === DOC_EXPIRY_SEVERITY.EXPIRING_SOON || s.severity === DOC_EXPIRY_SEVERITY.SIX_MONTH_NOTICE).length;
  const documentsScore = (documents || []).length === 0
    ? 35
    : expiredDocumentsCount > 0 ? Math.max(0, 40 - expiredDocumentsCount * 20)
    : expiringDocumentsCount > 0 ? Math.max(45, 80 - expiringDocumentsCount * 10)
    : 100;

  const relevantTasks = (tasks || []).filter((t) => t.phase !== "AFTER_TRIP");
  const totalChecklistCount = relevantTasks.length;
  const doneChecklistCount = relevantTasks.filter((t) => t.isDone).length;
  const checklistScore = totalChecklistCount === 0 ? 50 : Math.round((doneChecklistCount / totalChecklistCount) * 100);

  const budget = calculateBudgetSummary(trip, expenses, travelerNames, todayDay);
  const hasItinerary = (itinerary || []).length > 0;
  const confirmedRatio = hasItinerary ? itinerary.filter((i) => i.isConfirmed).length / itinerary.length : 0;
  const planPart = hasItinerary ? (50 + confirmedRatio * 20) : 25;
  const budgetPart = trip.budgetEur <= 0 ? 15 : budget.isOverBudget ? 10 : budget.usedPercent > 90 ? 20 : 30;
  const planBudgetScore = clamp(Math.round(planPart + budgetPart), 0, 100);

  const overallScore = clamp(Math.round(packingScore * 0.35 + documentsScore * 0.25 + checklistScore * 0.20 + planBudgetScore * 0.20), 0, 100);
  const statusLabel = expiredDocumentsCount > 0 ? "Achtung: Dokument abgelaufen"
    : overallScore >= 90 ? "Startklar für die Abreise"
    : overallScore >= 70 ? "Gut vorbereitet"
    : overallScore >= 45 ? "In Vorbereitung"
    : "Reiseplanung gestartet";

  const upcoming = (itinerary || []).filter((i) => !i.isCompleted && i.dateEpochDay >= todayDay)
    .sort((a, b) => (a.dateEpochDay - b.dateEpochDay) || String(a.startTime || "").localeCompare(String(b.startTime || "")));
  const nextItineraryItem = upcoming[0] || (itinerary || []).find((i) => !i.isCompleted) || null;
  const luggage = calculateLuggageWeights(packing, trip.handLuggageLimitKg, trip.checkedLuggageLimitKg);

  return {
    overallScore, packingScore, documentsScore, checklistScore, planBudgetScore, statusLabel,
    daysUntilDeparture, tripDurationDays, packedCount, totalPackingCount, unpackedMustHaves,
    doneChecklistCount, totalChecklistCount, expiringDocumentsCount, expiredDocumentsCount,
    nextItineraryItem, luggage, budget, documentStatuses,
  };
}

// --- TravelTemplates ---
export function generateSmartPackingList(tripId, styleId, tripDays, travelersCount) {
  const safeDays = Math.max(1, Number(tripDays) || 1);
  const safeTravelers = Math.max(1, Number(travelersCount) || 1);
  const styleRules = STYLE_PACKING_RULES[styleId] || STYLE_PACKING_RULES.CITY || [];
  const allRules = [...CORE_PACKING_RULES, ...styleRules];
  return allRules.map((rule) => {
    const singleQty = rule.perDayFactor > 0
      ? Math.min(rule.maxPerTraveler, rule.baseQuantity + Math.ceil(safeDays * rule.perDayFactor))
      : rule.baseQuantity;
    const finalQty = rule.perTraveler ? singleQty * safeTravelers : singleQty;
    return {
      id: uid("pk"),
      tripId,
      name: rule.name,
      category: rule.category,
      luggageType: rule.luggage,
      quantity: finalQty,
      unitWeightGrams: rule.unitWeightGrams,
      assignedTo: rule.perTraveler && safeTravelers > 1 ? `Alle (${safeTravelers})` : "Alle",
      isMustHave: rule.isMustHave,
      isPacked: false,
    };
  });
}

export function generateDefaultChecklist(tripId, startDateEpochDay) {
  const items = [
    ["FOUR_WEEKS", "Reisepass / Ausweis auf Gültigkeit prüfen", true, -28],
    ["FOUR_WEEKS", "Einreise- & Impfhinweise beim Auswärtigen Amt prüfen", true, -28],
    ["FOUR_WEEKS", "Auslandskrankenversicherung & EHIC kontrollieren", true, -28],
    ["FOUR_WEEKS", "Kreditkarte für Auslandsnutzung / Limit prüfen", false, -28],
    ["ONE_WEEK", "Flughafen-Transfer oder Parkplatz klären", false, -7],
    ["ONE_WEEK", "Offline-Karten & Buchungsbelege sichern", true, -7],
    ["ONE_WEEK", "Blumen gießen / Briefkasten-Vertretung organisieren", false, -7],
    ["ONE_WEEK", "Reiseapotheke & persönliche Medikamente prüfen", true, -7],
    ["ONE_DAY", "Online-Check-in durchführen & Boardingpass sichern", true, -1],
    ["ONE_DAY", "Gepäck wiegen (Handgepäck & Kofferlimit prüfen)", true, -1],
    ["ONE_DAY", "Powerbank & Geräte voll aufladen", true, -1],
    ["ONE_DAY", "Kühlschrank leeren & Müll rausbringen", false, -1],
    ["DEPARTURE", "Fenster schließen, Herd & Heizung kontrollieren", true, 0],
    ["DEPARTURE", "Ausweise, Tickets, Karten & Haustürschlüssel einstecken", true, 0],
    ["ON_TRIP", "Belege direkt per Kamera-OCR im Budget erfassen", false, 1],
    ["ON_TRIP", "Rückreise-Check vor Hotel-Checkout durchgehen", false, 1],
    ["AFTER_TRIP", "Gruppen-Schuldenausgleich abschließen", false, 7],
    ["AFTER_TRIP", "Reisemappe als PDF exportieren & Backup sichern", false, 7],
  ];
  return items.map(([phase, title, isHighPriority, offset]) => ({
    id: uid("cl"),
    tripId,
    phase,
    title,
    isHighPriority,
    dueEpochDay: startDateEpochDay + offset,
    isDone: false,
  }));
}

export function createStarterDemoTrip(todayDay = todayEpochDay()) {
  const tripId = "trip_demo_lis";
  const start = todayDay + 14;
  const end = start + 4;
  const trip = {
    id: tripId,
    title: "Lissabon Frühlings-Kurztrip",
    destination: "Lissabon",
    countryCode: "PT",
    countryName: "Portugal",
    style: "CITY",
    startDateEpochDay: start,
    endDateEpochDay: end,
    travelersCount: 2,
    currencyCode: "EUR",
    exchangeRateToEur: 1.0,
    budgetEur: 1450.0,
    handLuggageLimitKg: 8.0,
    checkedLuggageLimitKg: 20.0,
    status: "PLANNED",
    notes: "Beispielreise zum Ausprobieren – jederzeit bearbeitbar oder löschbar.",
  };
  const travelers = [
    { id: uid("trv"), tripId, name: "Ich", role: "Erwachsener", handLimitKg: 8.0, checkedLimitKg: 20.0 },
    { id: uid("trv"), tripId, name: "Begleitung", role: "Erwachsener", handLimitKg: 8.0, checkedLimitKg: 20.0 },
  ];
  const itinerary = [
    { id: uid("it"), tripId, type: "FLIGHT", title: "Hinflug LH 1166 · FRA → LIS", dateEpochDay: start, startTime: "09:15", endTime: "11:20", location: "Frankfurt Terminal 1 → Lissabon T1", bookingCode: "RL84KP", seatOrRoom: "14A / 14B", gateOrPlatform: "A22", isConfirmed: true, isCompleted: false, notes: "Online-Check-in 24h vorher" },
    { id: uid("it"), tripId, type: "HOTEL", title: "Boutique Hotel Baixa", dateEpochDay: start, startTime: "14:00", endTime: "11:00", location: "Rua da Prata, Lissabon", bookingCode: "BX90421", seatOrRoom: "Doppelzimmer Balkon", gateOrPlatform: "", isConfirmed: true, isCompleted: false, notes: "Frühstück inklusive" },
    { id: uid("it"), tripId, type: "ACTIVITY", title: "Tram 28 & Alfama Altstadt", dateEpochDay: start + 1, startTime: "10:00", endTime: "14:00", location: "Martim Moniz / Alfama", bookingCode: "", seatOrRoom: "", gateOrPlatform: "", isConfirmed: true, isCompleted: false, notes: "Früh starten gegen Warteschlangen" },
    { id: uid("it"), tripId, type: "FLIGHT", title: "Rückflug LH 1169 · LIS → FRA", dateEpochDay: end, startTime: "16:40", endTime: "20:45", location: "Lissabon T1 → Frankfurt T1", bookingCode: "RL84KP", seatOrRoom: "12C / 12D", gateOrPlatform: "", isConfirmed: true, isCompleted: false, notes: "" },
  ];
  const packing = generateSmartPackingList(tripId, "CITY", 5, 2);
  for (let i = 0; i < Math.min(8, packing.length); i++) packing[i].isPacked = true;
  const expenses = [
    { id: uid("ex"), tripId, title: "Hin- & Rückflug (2 Pers.)", category: "TRANSPORT", amountOriginal: 390.0, currencyCode: "EUR", amountEur: 390.0, paidBy: "Ich", splitAmong: "Alle", dateEpochDay: todayDay - 2, notes: "" },
    { id: uid("ex"), tripId, title: "Hotel Baixa (4 Nächte)", category: "LODGING", amountOriginal: 540.0, currencyCode: "EUR", amountEur: 540.0, paidBy: "Begleitung", splitAmong: "Alle", dateEpochDay: todayDay - 1, notes: "" },
    { id: uid("ex"), tripId, title: "Lisboa Card 48h", category: "ACTIVITIES", amountOriginal: 88.0, currencyCode: "EUR", amountEur: 88.0, paidBy: "Ich", splitAmong: "Alle", dateEpochDay: todayDay, notes: "" },
  ];
  const documents = [
    { id: uid("doc"), tripId, docType: "PASSPORT", title: "Reisepass", documentNumber: "C01X00T47", holderName: "Ich", expiryEpochDay: todayDay + 520, notes: "Offline-Kopie im Tresor" },
    { id: uid("doc"), tripId, docType: "INSURANCE", title: "EHIC & Auslands-KV", documentNumber: "KV-2026-8841", holderName: "Alle", expiryEpochDay: todayDay + 365, notes: "Notrufnummer hinterlegt" },
    { id: uid("doc"), tripId, docType: "BOARDING_PASS", title: "Flugbuchung LH 1166", documentNumber: "RL84KP", holderName: "Alle", expiryEpochDay: null, notes: "FRA → LIS" },
  ];
  const checklist = generateDefaultChecklist(tripId, start);
  for (let i = 0; i < 4; i++) checklist[i].isDone = true;
  const journal = [
    { id: uid("jn"), tripId, dateEpochDay: todayDay, title: "Vorfreude auf Lissabon", mood: "Gut", content: "Flug und Hotel im Baixa-Viertel bestätigt. Pastéis de Belém stehen ganz oben auf der Liste!" },
  ];
  return { trip, travelers, itinerary, packing, expenses, documents, checklist, journal };
}

// --- TravelCalculators ---
export function convertCurrency(amount, fromUnitsPerEur, toUnitsPerEur) {
  if (amount <= 0 || fromUnitsPerEur <= 0 || toUnitsPerEur <= 0) return 0;
  return round2((amount / fromUnitsPerEur) * toUnitsPerEur);
}

export function calculateTipSplit(billAmount, tipPercent, peopleCount, roundUpPerPerson = false) {
  const safeBill = Math.max(0, Number(billAmount) || 0);
  const safeTipPct = clamp(Number(tipPercent) || 0, 0, 100);
  const safePeople = Math.max(1, Number(peopleCount) || 1);
  const tip = safeBill * (safeTipPct / 100);
  const total = safeBill + tip;
  const rawPerPerson = total / safePeople;
  return {
    baseAmount: safeBill,
    tipAmount: round2(tip),
    totalAmount: round2(total),
    perPersonAmount: roundUpPerPerson ? Math.ceil(rawPerPerson) : round2(rawPerPerson),
  };
}

export function calculateTimezoneArrival(departureHour, departureMinute, flightDurationMinutes, timezoneOffsetDiffHours) {
  const depTotalMin = clamp(departureHour, 0, 23) * 60 + clamp(departureMinute, 0, 59);
  const offsetMin = Math.round(timezoneOffsetDiffHours * 60);
  const rawArrivalMin = depTotalMin + Math.max(0, flightDurationMinutes) + offsetMin;
  const dayShift = Math.floor(rawArrivalMin / 1440);
  const modMin = ((rawArrivalMin % 1440) + 1440) % 1440;
  const localArrivalHour = Math.floor(modMin / 60);
  const localArrivalMinute = modMin % 60;
  const absDiff = Math.abs(timezoneOffsetDiffHours);
  const jetlagOrientation = absDiff <= 2.0
    ? "Kaum Zeitumstellung – normaler Rhythmus bleibt stabil."
    : timezoneOffsetDiffHours > 0
      ? `Flug nach Osten (+${Math.round(absDiff)} h): 1–2 Tage vorher etwas früher schlafen, morgens Tageslicht nutzen (unverbindliche Orientierung).`
      : `Flug nach Westen (-${Math.round(absDiff)} h): Abends möglichst bis zur lokalen Schlafenszeit wach bleiben (unverbindliche Orientierung).`;
  return { localArrivalHour, localArrivalMinute, dayShift, jetlagOrientation };
}

export function planDailyBudget(totalBudgetEur, days, people, bufferPercent) {
  const safeTotal = Math.max(0, Number(totalBudgetEur) || 0);
  const safeDays = Math.max(1, Number(days) || 1);
  const safePeople = Math.max(1, Number(people) || 1);
  const safeBuffer = clamp(Number(bufferPercent) || 0, 0, 50);
  const reserve = safeTotal * (safeBuffer / 100);
  const usable = safeTotal - reserve;
  const perDayTotal = usable / safeDays;
  const perDayPerson = perDayTotal / safePeople;
  return {
    totalBudgetEur: safeTotal,
    reserveBufferEur: round2(reserve),
    usableBudgetEur: round2(usable),
    perDayTotalEur: round2(perDayTotal),
    perDayPerPersonEur: round2(perDayPerson),
    suggestedLodgingEur: round2(usable * 0.45),
    suggestedFoodEur: round2(usable * 0.30),
    suggestedActivitiesEur: round2(usable * 0.25),
  };
}

// --- DestinationGuideLibrary & AirportAndRailDirectory ---
export function findCountryByCode(code) {
  const q = String(code || "").trim().toUpperCase();
  return COUNTRIES.find((c) => c.countryCode.toUpperCase() === q) || null;
}

export function searchCountries(query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return COUNTRIES;
  return COUNTRIES.filter((c) =>
    c.countryCode.toLowerCase().includes(q) ||
    c.countryName.toLowerCase().includes(q) ||
    c.region.toLowerCase().includes(q) ||
    c.currencyCode.toLowerCase().includes(q)
  );
}

export function lookupAirportByCode(code) {
  const q = String(code || "").trim().toUpperCase();
  return AIRPORTS.find((a) => a.iata.toUpperCase() === q) || null;
}

export function searchAirports(query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return AIRPORTS.slice(0, 12);
  return AIRPORTS.filter((a) =>
    a.iata.toLowerCase().includes(q) ||
    a.city.toLowerCase().includes(q) ||
    a.name.toLowerCase().includes(q) ||
    a.country.toLowerCase().includes(q)
  );
}

// --- TravelAnalyticsEngine ---
export function decodeIataBcbp(raw) {
  const trimmed = String(raw || "").trim();
  if (trimmed.length < 52 || !/^m/i.test(trimmed)) return null;
  const legs = Number.parseInt(trimmed[1], 10);
  if (!Number.isFinite(legs) || legs < 1) return null;

  const passengerRaw = trimmed.slice(2, 22).trim();
  const parts = passengerRaw.split("/").map((s) => s.trim()).filter(Boolean);
  const passengerName = (parts.length >= 2 ? `${parts[1]} ${parts[0]}` : passengerRaw) || "Passagier";
  const pnrCode = trimmed.slice(23, 30).trim();
  const fromAirport = trimmed.slice(30, 33).trim().toUpperCase();
  const toAirport = trimmed.slice(33, 36).trim().toUpperCase();
  const carrierCode = trimmed.slice(36, 39).trim().toUpperCase();
  const flightNo = trimmed.slice(39, 44).trim().replace(/^0+/, "") || "0";
  const compartment = trimmed.slice(47, 48).trim().toUpperCase();
  const seatNumber = trimmed.slice(48, 52).trim().replace(/^0+/, "");

  if (!/^[A-Z]{3}$/.test(fromAirport) || !/^[A-Z]{3}$/.test(toAirport)) return null;

  const compartmentCode = compartment === "F" ? "First"
    : (compartment === "C" || compartment === "J") ? "Business"
    : compartment === "W" ? "Premium Economy"
    : "Economy";

  return {
    passengerName,
    pnrCode,
    fromAirport,
    toAirport,
    carrierCode,
    flightNumber: `${carrierCode} ${flightNo}`.trim(),
    seatNumber,
    compartmentCode,
  };
}

export function buildDeepAnalytics({ allTrips = [], selectedTrip = null, itinerary = [], packing = [], expenses = [], documents = [], journal = [], report = null }) {
  const byDay = new Map();
  for (const e of expenses) {
    byDay.set(e.dateEpochDay, (byDay.get(e.dateEpochDay) || 0) + (Number(e.amountEur) || 0));
  }
  const dailySpend = [...byDay.entries()].sort((a, b) => a[0] - b[0]).slice(-10).map(([epochDay, amountEur]) => ({
    epochDay, label: formatShortDate(epochDay), amountEur,
  }));
  const peakSpendDay = dailySpend.reduce((best, cur) => (!best || cur.amountEur > best.amountEur ? cur : best), null);

  const totalPackGrams = Math.max(1, packing.reduce((s, p) => s + (Number(p.unitWeightGrams) || 0) * Math.max(1, Number(p.quantity) || 1), 0));
  const topHeavyItems = packing
    .map((item) => {
      const totalGrams = (Number(item.unitWeightGrams) || 0) * Math.max(1, Number(item.quantity) || 1);
      return { item, totalGrams, sharePercent: (totalGrams * 100) / totalPackGrams };
    })
    .sort((a, b) => b.totalGrams - a.totalGrams)
    .slice(0, 5);

  const categoryPackingProgress = Object.values(PACKING_CATEGORIES)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((cat) => {
      const items = packing.filter((p) => p.category === cat.id);
      if (!items.length) return null;
      const packed = items.filter((p) => p.isPacked).length;
      const totalGrams = items.reduce((s, p) => s + (Number(p.unitWeightGrams) || 0) * Math.max(1, Number(p.quantity) || 1), 0);
      return { category: cat.id, label: cat.label, packed, total: items.length, totalGrams, ratio: packed / items.length };
    })
    .filter(Boolean);

  let packingOptimizationHint = "Packliste ist noch leer – nutze den Smart-Pack-Assistenten.";
  if (!report) {
    packingOptimizationHint = "Lege eine Reise an, um deine Gepäck- und Budget-Analytik zu sehen.";
  } else if (report.luggage.handOverLimit) {
    const excess = (report.luggage.handKg - report.luggage.handLimitKg).toFixed(2).replace(".", ",");
    packingOptimizationHint = `Handgepäck liegt ${excess} kg über dem Limit (${report.luggage.handLimitKg.toFixed(1).replace(".", ",")} kg). Tipp: Schwere Kleidung am Körper tragen oder ins Aufgabegepäck umlagern.`;
  } else if (report.luggage.checkedOverLimit) {
    const excess = (report.luggage.checkedKg - report.luggage.checkedLimitKg).toFixed(2).replace(".", ",");
    packingOptimizationHint = `Aufgabegepäck liegt ${excess} kg über dem Limit (${report.luggage.checkedLimitKg.toFixed(1).replace(".", ",")} kg). Prüfe die Top-5-Schwergewichte unten.`;
  } else if (topHeavyItems.length) {
    packingOptimizationHint = `Alle Gepäcklimits im grünen Bereich. Schwerster Posten: ${topHeavyItems[0].item.name} (${topHeavyItems[0].totalGrams} g).`;
  }

  const portfolio = {
    totalTrips: allTrips.length,
    uniqueCountries: new Set(allTrips.map((t) => String(t.countryCode || "").toUpperCase()).filter(Boolean)).size,
    totalTravelDays: allTrips.reduce((s, t) => s + Math.max(1, (t.endDateEpochDay - t.startDateEpochDay) + 1), 0),
    totalBudgetEur: allTrips.reduce((s, t) => s + (Number(t.budgetEur) || 0), 0),
    totalFlightsPlanned: itinerary.filter((i) => i.type === "FLIGHT").length,
    totalTrainsPlanned: itinerary.filter((i) => i.type === "TRAIN").length,
  };

  const packedRatio = packing.length === 0 ? 0 : Math.floor((packing.filter((p) => p.isPacked).length * 100) / packing.length);
  const milestones = [
    { id: "ready_90", title: "Abflugbereit-Profi", description: "Erreiche mindestens 90 % im Reise-Bereitschafts-Ring.", unlocked: (report?.overallScore || 0) >= 90, progressLabel: `${report?.overallScore || 0} / 90` },
    { id: "pack_complete", title: "Alles im Koffer", description: "Hake 100 % deiner Packliste ab.", unlocked: packing.length > 0 && packedRatio === 100, progressLabel: `${packedRatio} %` },
    { id: "light_packer", title: "Leichtgewicht-Packer", description: "Bleibe unter Handgepäck- und Kofferlimit bei mindestens 10 Artikeln.", unlocked: packing.length >= 10 && report != null && !report.luggage.handOverLimit && !report.luggage.checkedOverLimit, progressLabel: `${packing.length} Artikel` },
    { id: "vault_guardian", title: "Dokumenten-Tresor", description: "Sichere mindestens 3 Reisedokumente ohne abgelaufene Pässe.", unlocked: documents.length >= 3 && (report?.expiredDocumentsCount || 0) === 0, progressLabel: `${documents.length} / 3` },
    { id: "budget_pilot", title: "Budget-Lotse", description: "Erfasse Ausgaben und bleibe innerhalb deines Reisebudgets.", unlocked: expenses.length > 0 && report != null && !report.budget.isOverBudget, progressLabel: `${expenses.length} Belege` },
    { id: "itinerary_master", title: "Etappen-Architekt", description: "Plane mindestens 3 Etappen im Reiseplan.", unlocked: itinerary.length >= 3, progressLabel: `${itinerary.length} / 3` },
    { id: "chronicler", title: "Reise-Chronist", description: "Schreibe mindestens 2 Einträge im Offline-Reisetagebuch.", unlocked: journal.length >= 2, progressLabel: `${journal.length} / 2` },
    { id: "globetrotter", title: "Weltenbummler", description: "Verwalte mindestens 2 Reisen in verschiedenen Ländern.", unlocked: portfolio.uniqueCountries >= 2, progressLabel: `${portfolio.uniqueCountries} Länder` },
  ];

  return { dailySpend, peakSpendDay, topHeavyItems, categoryPackingProgress, milestones, portfolio, packingOptimizationHint };
}

export function estimateCo2OrientationKg(distanceKm, mode) {
  const safeKm = Math.max(0, Number(distanceKm) || 0);
  const gramsPerKm = mode === "FLUG" ? 214.0 : mode === "PKW" ? 154.0 : mode === "BAHN" ? 32.0 : mode === "FERNBUS" ? 29.0 : 100.0;
  return Math.round((safeKm * gramsPerKm) / 1000);
}

// --- TravelOcrParser ---
function extractAllDates(text) {
  const out = [];
  const dmy = /\b(0?[1-9]|[12]\d|3[01])\.(0?[1-9]|1[0-2])\.(20\d{2})\b/g;
  const iso = /\b(20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/g;
  let m;
  while ((m = dmy.exec(text)) !== null) out.push(epochDayFromYmd(Number(m[3]), Number(m[2]), Number(m[1])));
  while ((m = iso.exec(text)) !== null) out.push(epochDayFromYmd(Number(m[1]), Number(m[2]), Number(m[3])));
  return [...new Set(out)];
}

function extractLabeledDate(text, labels) {
  for (const line of text.split("\n")) {
    const up = line.toUpperCase();
    if (labels.some((l) => up.includes(l))) {
      const dates = extractAllDates(line);
      if (dates.length) return dates[0];
    }
  }
  return null;
}

function extractAmountAndCurrency(text) {
  const currencyRe = /(?:(EUR|USD|GBP|CHF|JPY|THB|TRY|PLN|CZK|DKK|SEK|NOK|€|\$|£)\s*(\d{1,6}(?:[.,]\d{2})?)|(\d{1,6}(?:[.,]\d{2})?)\s*(EUR|USD|GBP|CHF|JPY|THB|TRY|PLN|CZK|DKK|SEK|NOK|€|\$|£))/gi;
  const priorityKeywords = ["SUMME", "GESAMT", "TOTAL", "BETRAG", "ZU ZAHLEN", "ENDPREIS", "AMOUNT DUE"];
  const lines = text.split("\n");

  const parseLine = (line) => {
    const matches = [...line.matchAll(currencyRe)];
    if (!matches.length) return null;
    const m = matches[matches.length - 1];
    const rawCur = (m[1] || m[4] || "").toUpperCase();
    const rawNum = (m[2] || m[3] || "").replace(",", ".");
    const value = Number.parseFloat(rawNum);
    if (!Number.isFinite(value)) return null;
    const code = rawCur === "€" ? "EUR" : rawCur === "$" ? "USD" : rawCur === "£" ? "GBP" : rawCur;
    return { amount: value, currency: code };
  };

  for (let i = lines.length - 1; i >= 0; i--) {
    const up = lines[i].toUpperCase();
    if (priorityKeywords.some((k) => up.includes(k))) {
      const p = parseLine(lines[i]);
      if (p) return p;
    }
  }
  let best = null;
  for (const line of lines) {
    const p = parseLine(line);
    if (p && (!best || p.amount > best.amount)) best = p;
  }
  return best || { amount: null, currency: "EUR" };
}

export function parseTravelOcr(rawText) {
  const normalized = String(rawText || "").replace(/\r\n/g, "\n").trim();
  const upper = normalized.toUpperCase();
  const lines = normalized.split("\n").map((l) => l.trim()).filter(Boolean);

  const flightMatch = upper.match(/\b(LH|EW|DE|X3|LX|OS|BA|AF|KL|FR|U2|EK|TK|TP|IB|VY|SK|AY|SN|UA|DL|AA)\s?-?\s?(\d{2,4})\b/);
  const trainMatch = upper.match(/\b(ICE|IC|EC|RE|RB|TGV|RJX?|NJ|FLX)\s?-?\s?(\d{1,4})\b/);
  const routeMatch = upper.match(/\b([A-Z]{3})\s?(?:->|→|TO|-)\s?([A-Z]{3})\b/);
  const pnrMatch = upper.match(/(?:PNR|BUCHUNGSCODE|BOOKING\s*(?:CODE|REF|REFERENCE)|AUFTRAGSNUMMER|RESERVATION\s*(?:NO|ID)|CONFIRMATION)\s*[:#]?\s*([A-Z0-9-]{5,12})/);
  const gateMatch = upper.match(/(?:GATE|GLEIS|PLATFORM|TERMINAL)\s*[:#]?\s*([A-Z0-9]{1,6})/);
  const seatMatch = upper.match(/(?:SEAT|SITZPLATZ|SITZ|WAGEN\s*\d+\s*,?\s*PLATZ)\s*[:#]?\s*(\d{1,3}[A-K]?)/);
  const timeMatch = normalized.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  const passNumMatch = upper.match(/(?:PASS-?NR\.?|PASSPORT\s*NO\.?|DOKUMENTENNUMMER|AUSWEIS-?NR\.?)\s*[:#]?\s*([A-Z0-9]{7,12})/);

  const isPassport = upper.includes("REISEPASS") || upper.includes("PASSPORT") || upper.includes("PERSONALAUSWEIS") || upper.includes("GÜLTIG BIS") || upper.includes("DATE OF EXPIRY");
  const isHotel = upper.includes("CHECK-IN") || upper.includes("CHECK IN") || upper.includes("HOTEL") || upper.includes("ÜBERNACHTUNG") || upper.includes("ACCOMMODATION") || upper.includes("BOOKING.COM") || upper.includes("AIRBNB");
  const isFlight = flightMatch != null || upper.includes("BOARDING PASS") || upper.includes("BORDKARTE") || (routeMatch != null && (upper.includes("FLIGHT") || upper.includes("FLUG") || upper.includes("GATE")));
  const isTrain = trainMatch != null || upper.includes("DEUTSCHE BAHN") || upper.includes("BAHNTICKET") || upper.includes("GLEIS");

  const { amount: detectedAmount, currency: detectedCurrency } = extractAmountAndCurrency(normalized);
  const allDates = extractAllDates(normalized);
  const detectedExpiryEpochDay = extractLabeledDate(normalized, ["GÜLTIG BIS", "DATE OF EXPIRY", "EXPIRY", "ABLAUFDATUM", "VALID UNTIL"])
    ?? (isPassport && allDates.length ? Math.max(...allDates) : null);
  const detectedDateEpochDay = extractLabeledDate(normalized, ["CHECK-IN", "CHECK IN", "ABFLUG", "DEPARTURE", "ABFAHRT", "DATUM", "DATE"])
    ?? (allDates.length ? allDates[0] : null);

  const detectedKind = isFlight ? DETECTED_SCAN_KIND.FLIGHT_BOARDING
    : isTrain ? DETECTED_SCAN_KIND.TRAIN_TICKET
    : isHotel ? DETECTED_SCAN_KIND.HOTEL_VOUCHER
    : isPassport ? DETECTED_SCAN_KIND.ID_PASSPORT
    : detectedAmount != null ? DETECTED_SCAN_KIND.TRAVEL_EXPENSE
    : DETECTED_SCAN_KIND.GENERAL_NOTE;

  const flightOrTrainNumber = flightMatch ? `${flightMatch[1]} ${flightMatch[2]}`
    : trainMatch ? `${trainMatch[1]} ${trainMatch[2]}` : "";

  const routeOrLocation = routeMatch ? `${routeMatch[1]} → ${routeMatch[2]}`
    : (lines.find((l) => l.length >= 4 && l.length <= 48 && !/\d/.test(l) && !l.toUpperCase().includes("RECHNUNG")) || "");

  const bookingOrDocNumber = (isPassport && passNumMatch) ? passNumMatch[1]
    : pnrMatch ? pnrMatch[1]
    : passNumMatch ? passNumMatch[1] : "";

  let suggestedTitle = "Reisedokument (Scan)";
  if (detectedKind === DETECTED_SCAN_KIND.FLIGHT_BOARDING) {
    const base = [flightOrTrainNumber, routeOrLocation].filter(Boolean).join(" · ");
    suggestedTitle = base ? `Flug ${base}` : "Flugticket (Scan)";
  } else if (detectedKind === DETECTED_SCAN_KIND.TRAIN_TICKET) {
    suggestedTitle = flightOrTrainNumber ? `Zugfahrt ${flightOrTrainNumber}` : "Bahnticket (Scan)";
  } else if (detectedKind === DETECTED_SCAN_KIND.HOTEL_VOUCHER) {
    const hLine = lines.find((l) => /HOTEL|RESORT|APARTMENT/i.test(l));
    suggestedTitle = hLine ? hLine.slice(0, 48) : "Hotelbuchung (Scan)";
  } else if (detectedKind === DETECTED_SCAN_KIND.ID_PASSPORT) {
    suggestedTitle = upper.includes("PERSONALAUSWEIS") ? "Personalausweis" : "Reisepass";
  } else if (detectedKind === DETECTED_SCAN_KIND.TRAVEL_EXPENSE) {
    suggestedTitle = lines.find((l) => l.length >= 3 && l.length <= 42) || "Reisebeleg (Scan)";
  } else {
    suggestedTitle = lines.find((l) => l.length >= 3 && l.length <= 48) || "Reisedokument (Scan)";
  }

  const itineraryType = detectedKind === DETECTED_SCAN_KIND.FLIGHT_BOARDING ? "FLIGHT"
    : detectedKind === DETECTED_SCAN_KIND.TRAIN_TICKET ? "TRAIN"
    : detectedKind === DETECTED_SCAN_KIND.HOTEL_VOUCHER ? "HOTEL" : null;

  const docType = detectedKind === DETECTED_SCAN_KIND.FLIGHT_BOARDING ? "BOARDING_PASS"
    : detectedKind === DETECTED_SCAN_KIND.TRAIN_TICKET ? "TRAIN_TICKET"
    : detectedKind === DETECTED_SCAN_KIND.HOTEL_VOUCHER ? "HOTEL_VOUCHER"
    : detectedKind === DETECTED_SCAN_KIND.ID_PASSPORT ? (upper.includes("PERSONALAUSWEIS") ? "ID_CARD" : "PASSPORT")
    : "HOTEL_VOUCHER";

  const suggestedExpenseCategory = (isFlight || isTrain || /TAXI|UBER|TANKSTELLE/.test(upper)) ? "TRANSPORT"
    : isHotel ? "LODGING"
    : /RESTAURANT|CAFE|CAFÉ|BAR|SUPERMARKT/.test(upper) ? "FOOD"
    : /MUSEUM|TICKET|TOUR/.test(upper) ? "ACTIVITIES" : "OTHER";

  return {
    rawText: normalized, detectedKind, suggestedTitle, itineraryType, docType,
    bookingOrDocNumber, flightOrTrainNumber, routeOrLocation,
    gateOrPlatform: gateMatch ? gateMatch[1] : "",
    seatInfo: seatMatch ? seatMatch[1] : "",
    detectedDateEpochDay, detectedExpiryEpochDay,
    detectedTime: timeMatch ? timeMatch[0] : "",
    detectedAmount, detectedCurrency, suggestedExpenseCategory,
  };
}

// --- TravelBackupManager (RLBAK1 + PBKDF2-HMAC-SHA256 + AES-256-GCM) ---
const BACKUP_MAGIC = "RLBAK1";
const SALT_BYTES = 16;
const IV_BYTES = 12;
const PBKDF2_ITERATIONS = 100000;

async function deriveAesKey(password, salt) {
  const enc = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return globalThis.crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptBackupPayload(payload, password) {
  if (!password || password.length < 4) throw new Error("Passwort muss mindestens 4 Zeichen lang sein.");
  const enc = new TextEncoder();
  const plain = enc.encode(JSON.stringify(payload, null, 2));
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveAesKey(password, salt);
  const cipherBuf = await globalThis.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
  const cipherBytes = new Uint8Array(cipherBuf);
  const magic = enc.encode(BACKUP_MAGIC);
  const out = new Uint8Array(magic.length + salt.length + iv.length + cipherBytes.length);
  out.set(magic, 0);
  out.set(salt, magic.length);
  out.set(iv, magic.length + salt.length);
  out.set(cipherBytes, magic.length + salt.length + iv.length);
  return out;
}

export async function decryptBackupPayload(blob, password) {
  const bytes = blob instanceof Uint8Array ? blob : new Uint8Array(blob);
  const dec = new TextDecoder("utf-8");
  const headerLen = BACKUP_MAGIC.length;
  if (bytes.length < headerLen + SALT_BYTES + IV_BYTES + 16) throw new Error("Ungültige Backup-Datei.");
  const actualHeader = dec.decode(bytes.slice(0, headerLen));
  if (actualHeader !== BACKUP_MAGIC) throw new Error("Unbekanntes Backup-Format (erwartet .rlbak).");
  const salt = bytes.slice(headerLen, headerLen + SALT_BYTES);
  const iv = bytes.slice(headerLen + SALT_BYTES, headerLen + SALT_BYTES + IV_BYTES);
  const cipherText = bytes.slice(headerLen + SALT_BYTES + IV_BYTES);
  const key = await deriveAesKey(password, salt);
  const plainBuf = await globalThis.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipherText);
  return JSON.parse(dec.decode(plainBuf));
}

export function bytesToBase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function base64ToBytes(b64) {
  const bin = atob(b64.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// --- Export helpers (CSV & Share Summary) ---
function csvEscape(v) {
  const clean = String(v ?? "").replace(/[\r\n]+/g, " ");
  return (clean.includes(";") || clean.includes('"')) ? `"${clean.replace(/"/g, '""')}"` : clean;
}

export function buildTripCsv(trip, expenses, packing) {
  const lines = ["Bereich;Datum;Titel;Kategorie;Menge/Währung;Details;Gewicht(g)/EUR;Status"];
  for (const e of expenses || []) {
    lines.push([
      "Ausgabe", formatDate(e.dateEpochDay), csvEscape(e.title), csvEscape(e.category),
      csvEscape(e.currencyCode || "EUR"), csvEscape(`Zahler: ${e.paidBy || "Ich"} | Split: ${e.splitAmong || "Alle"}`),
      Number(e.amountEur || 0).toFixed(2), "Verbucht",
    ].join(";"));
  }
  for (const p of packing || []) {
    lines.push([
      "Packliste", "", csvEscape(p.name), csvEscape(p.category), String(p.quantity || 1),
      csvEscape(p.luggageType), String((Number(p.unitWeightGrams) || 0) * Math.max(1, Number(p.quantity) || 1)),
      p.isPacked ? "Eingepackt" : "Offen",
    ].join(";"));
  }
  return lines.join("\n") + "\n";
}

export function buildShareSummary(trip, report) {
  const lines = [
    `ReiseLotse — ${trip.title}`,
    `Ziel: ${trip.destination} (${trip.countryName})`,
    `Zeitraum: ${formatDate(trip.startDateEpochDay)} – ${formatDate(trip.endDateEpochDay)}`,
    `Bereitschaft: ${report.overallScore}/100 (${report.statusLabel})`,
    `Packliste: ${report.packedCount}/${report.totalPackingCount} eingepackt (${report.luggage.totalKg.toFixed(2).replace(".", ",")} kg)`,
    `Budget: ${formatEur(report.budget.spentEur)} / ${formatEur(report.budget.budgetEur)}`,
  ];
  if (report.budget.transfers.length) {
    lines.push("Schuldenausgleich:");
    for (const t of report.budget.transfers) {
      lines.push(`• ${t.fromPerson} → ${t.toPerson}: ${formatEur(t.amountEur)}`);
    }
  }
  return lines.join("\n") + "\n";
}

// --- PIN hash helper (lightweight salted FNV/SHA-style for local lock) ---
export function hashPin(pin) {
  const s = "rl_pin_v1:" + String(pin || "");
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}

export function verifyPin(pin, storedHash) {
  if (!storedHash) return true;
  return hashPin(pin) === storedHash;
}
