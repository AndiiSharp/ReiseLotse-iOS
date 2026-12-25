import {
  DEFAULT_EXCHANGE_RATES,
  createStarterDemoTrip,
  todayEpochDay,
} from "./domain.js";

const KEY = "reiselotse.state.v1";

export function defaultSettings() {
  return {
    onboardingDone: false,
    colorWorld: "ocean",
    pinHash: null,
    biometricsEnabled: false,
    darkMode: false,
    highContrast: false,
    reducedMotion: false,
    remindersEnabled: false,
    reminderDaysBefore: 7,
  };
}

export function createEmptyState() {
  return {
    selectedTripId: null,
    trips: [],
    travelers: [],
    itinerary: [],
    packing: [],
    expenses: [],
    documents: [],
    checklist: [],
    journal: [],
    exchangeRates: DEFAULT_EXCHANGE_RATES.map((r) => ({ ...r })),
    settings: defaultSettings(),
  };
}

export function createDemoState() {
  const b = createStarterDemoTrip(todayEpochDay());
  return {
    selectedTripId: b.trip.id,
    trips: [b.trip],
    travelers: b.travelers,
    itinerary: b.itinerary,
    packing: b.packing,
    expenses: b.expenses,
    documents: b.documents,
    checklist: b.checklist,
    journal: b.journal,
    exchangeRates: DEFAULT_EXCHANGE_RATES.map((r) => ({ ...r })),
    settings: { ...defaultSettings(), onboardingDone: true },
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return createEmptyState();
    const p = JSON.parse(raw);
    const trips = p.trips || [];
    return {
      selectedTripId: p.selectedTripId || trips[0]?.id || null,
      trips,
      travelers: p.travelers || [],
      itinerary: p.itinerary || [],
      packing: p.packing || [],
      expenses: p.expenses || [],
      documents: p.documents || [],
      checklist: p.checklist || [],
      journal: p.journal || [],
      exchangeRates: (p.exchangeRates && p.exchangeRates.length) ? p.exchangeRates : DEFAULT_EXCHANGE_RATES.map((r) => ({ ...r })),
      settings: { ...defaultSettings(), ...(p.settings || {}) },
    };
  } catch {
    return createEmptyState();
  }
}

export function saveState(st) {
  localStorage.setItem(KEY, JSON.stringify(st));
}

export const savedRaw = () => localStorage.getItem(KEY);
export const clearState = () => localStorage.removeItem(KEY);
