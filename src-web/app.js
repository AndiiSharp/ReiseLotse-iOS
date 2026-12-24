import {
  AIRLINE_CABIN_RULES,
  AIRPORTS,
  CHECKLIST_PHASES,
  COLOR_WORLDS,
  COUNTRIES,
  DETECTED_SCAN_KIND,
  DOC_EXPIRY_SEVERITY,
  EMERGENCY_GUIDES,
  EMERGENCY_ORIENTATION_NOTICE,
  EXPENSE_CATEGORIES,
  GUIDE_DISCLAIMER,
  ITINERARY_TYPES,
  LUGGAGE_TYPES,
  MEDICAL_PHRASE_CARDS,
  PACKING_CATEGORIES,
  PHARMACY_TEMPLATES,
  TRAVEL_DOC_TYPES,
  TRIP_STYLES,
  base64ToBytes,
  buildDeepAnalytics,
  buildReadinessReport,
  buildShareSummary,
  buildTripCsv,
  bytesToBase64,
  calculateTimezoneArrival,
  calculateTipSplit,
  convertCurrency,
  decodeIataBcbp,
  decryptBackupPayload,
  encryptBackupPayload,
  epochDayFromIso,
  estimateCo2OrientationKg,
  findCountryByCode,
  formatCurrency,
  formatDate,
  formatEur,
  generateDefaultChecklist,
  generateSmartPackingList,
  hashPin,
  isoFromEpochDay,
  parseTravelOcr,
  planDailyBudget,
  searchAirports,
  searchCountries,
  todayEpochDay,
  uid,
  verifyPin,
} from "./domain.js";
import { createDemoState, loadState, resetState, saveState } from "./store.js";

const Cap = window.Capacitor?.Plugins || {};
const ReiseNative = Cap.ReiseNative;

let state = loadState();
let tab = "cockpit";
let packFilter = "ALL";
let vaultSub = "docs"; // docs | guides | emergency | insights | settings
let countryQuery = "";
let airportQuery = "";
let locked = Boolean(state.settings.pinHash);
let nativeFeatures = { documents: false, biometry: "" };

const persist = () => saveState(state);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function toast(msg) {
  const r = document.getElementById("toast-root");
  r.innerHTML = `<div class="toast">${esc(msg)}</div>`;
  clearTimeout(window.__rlT);
  window.__rlT = setTimeout(() => { r.innerHTML = ""; }, 2600);
}

function haptic() {
  try { Cap.Haptics?.impact({ style: "LIGHT" }); } catch {}
}

function applyTheme() {
  const w = COLOR_WORLDS.find((c) => c.id === state.settings.colorWorld) || COLOR_WORLDS[0];
  const root = document.documentElement.style;
  root.setProperty("--hero-start", w.heroStart);
  root.setProperty("--hero-mid", w.heroMid);
  root.setProperty("--hero-end", w.heroEnd);
  root.setProperty("--accent", w.accent);
  root.setProperty("--accent-2", w.accent2);
}

function openModal(html, bind) {
  const r = document.getElementById("modal-root");
  r.innerHTML = `<div class="modal-backdrop" id="mbg"><div class="modal-sheet">${html}</div></div>`;
  document.getElementById("mbg").onclick = (e) => { if (e.target.id === "mbg") closeModal(); };
  if (bind) bind(r);
}

function closeModal() {
  document.getElementById("modal-root").innerHTML = "";
}

async function shareFile(filename, content, title, isBase64 = false) {
  try {
    if (Cap.Filesystem && Cap.Share) {
      const data = isBase64 ? content : btoa(unescape(encodeURIComponent(content)));
      const res = await Cap.Filesystem.writeFile({ path: filename, data, directory: "CACHE" });
      await Cap.Share.share({ title, url: res.uri });
      return;
    }
  } catch {}
  const blob = isBase64
    ? new Blob([base64ToBytes(content)], { type: "application/octet-stream" })
    : new Blob([content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  toast(`${filename} exportiert`);
}

async function scheduleDepartureReminder(trip) {
  if (!state.settings.remindersEnabled || !Cap.LocalNotifications || !trip) return;
  try {
    const perm = await Cap.LocalNotifications.requestPermissions();
    if (perm?.display !== "granted") return;
    const daysBefore = Number(state.settings.reminderDaysBefore) || 7;
    const targetDay = trip.startDateEpochDay - daysBefore;
    const at = new Date(targetDay * 86400000 + 9 * 3600000);
    if (at.getTime() <= Date.now()) return;
    await Cap.LocalNotifications.schedule({
      notifications: [{
        id: 1001,
        title: `ReiseLotse: ${trip.title}`,
        body: `Noch ${daysBefore} Tage bis zur Abreise nach ${trip.destination}. Packliste & Dokumente prüfen!`,
        schedule: { at },
      }],
    });
  } catch {}
}

function activeTrip() {
  if (!state.trips.length) return null;
  return state.trips.find((t) => t.id === state.selectedTripId) || state.trips[0];
}

function tripSlices(trip) {
  if (!trip) return { travelers: [], itinerary: [], packing: [], expenses: [], documents: [], checklist: [], journal: [], report: null };
  const id = trip.id;
  const travelers = state.travelers.filter((x) => x.tripId === id);
  const itinerary = state.itinerary.filter((x) => x.tripId === id).sort((a, b) => (a.dateEpochDay - b.dateEpochDay) || String(a.startTime || "").localeCompare(String(b.startTime || "")));
  const packing = state.packing.filter((x) => x.tripId === id);
  const expenses = state.expenses.filter((x) => x.tripId === id).sort((a, b) => b.dateEpochDay - a.dateEpochDay);
  const documents = state.documents.filter((x) => x.tripId === id);
  const checklist = state.checklist.filter((x) => x.tripId === id);
  const journal = state.journal.filter((x) => x.tripId === id).sort((a, b) => b.dateEpochDay - a.dateEpochDay);
  const names = travelers.length ? travelers.map((t) => t.name) : ["Ich"];
  const report = buildReadinessReport(trip, itinerary, packing, expenses, documents, checklist, names, todayEpochDay());
  return { travelers, itinerary, packing, expenses, documents, checklist, journal, report, names };
}

function renderLock() {
  document.getElementById("app").innerHTML = `
    <div class="lock-screen">
      <div style="font-size:52px">🧭</div>
      <h1 style="margin:10px 0 4px">ReiseLotse gesperrt</h1>
      <p class="small">Dokumenten-Tresor &amp; Reisedaten geschützt</p>
      <div style="width:100%;max-width:270px;margin-top:16px">
        <div class="field"><input id="pin-in" type="password" inputmode="numeric" placeholder="PIN eingeben" style="text-align:center;font-size:20px" /></div>
        <button class="btn btn-primary btn-block" id="pin-go">Entsperren</button>
        ${nativeFeatures.biometry && state.settings.biometricsEnabled ? `<button class="btn btn-block" id="bio-go" style="margin-top:10px">🔓 Mit ${esc(nativeFeatures.biometry)}</button>` : ""}
      </div>
    </div>`;
  document.getElementById("pin-go").onclick = () => {
    if (verifyPin(document.getElementById("pin-in").value.trim(), state.settings.pinHash)) {
      locked = false; render();
    } else toast("Falsche PIN");
  };
  const bioBtn = document.getElementById("bio-go");
  if (bioBtn) bioBtn.onclick = async () => {
    try {
      const r = await ReiseNative?.authenticate({ reason: "ReiseLotse entsperren" });
      if (r?.ok) { locked = false; render(); }
    } catch {}
  };
}

function renderOnboarding() {
  document.getElementById("app").innerHTML = `
    <div class="onboarding">
      <div class="card hero-card" style="text-align:center;padding:24px 18px">
        <div style="font-size:54px">🧭✈️</div>
        <h1 style="margin:8px 0">Willkommen bei ReiseLotse</h1>
        <p class="topbar-sub" style="line-height:1.5;margin-bottom:16px">Dein 100 % offline Reise-, Pack-, Budget-, Dokumenten- &amp; Notfall-Cockpit für iPhone &amp; iPad.</p>
        <div style="text-align:left;font-size:13px;display:grid;gap:7px;margin-bottom:18px">
          <div>✔ 4-Ring-Bereitschafts-Score &amp; Smart-Packlisten (8 Reisestile)</div>
          <div>✔ Hand- &amp; Aufgabegepäck-Waage + Gruppen-Schuldenausgleich</div>
          <div>✔ Dokumenten-Tresor mit 6-Monats-Passprüfung &amp; Apple Vision OCR</div>
          <div>✔ 24 Länder-Guides, 60 Flughäfen, IATA-BCBP-Decoder &amp; Notfall-Kit</div>
          <div>✔ AES-256-GCM Backup (.rlbak) — 100 % offline ohne Cloud</div>
        </div>
        <button class="btn btn-primary btn-block" id="ob-demo">Mit Demo-Reise (Lissabon) starten</button>
        <button class="btn btn-block" id="ob-empty" style="margin-top:10px">Leer starten</button>
      </div>
    </div>`;
  document.getElementById("ob-demo").onclick = () => { state = createDemoState(); persist(); render(); toast("Demo-Reise Lissabon geladen"); };
  document.getElementById("ob-empty").onclick = () => { state.settings.onboardingDone = true; persist(); render(); };
}

// --- Modals ---
function openTripModal(existing = null) {
  const t = todayEpochDay();
  const isEdit = Boolean(existing);
  const startIso = isoFromEpochDay(existing ? existing.startDateEpochDay : t + 14);
  const endIso = isoFromEpochDay(existing ? existing.endDateEpochDay : t + 18);
  openModal(`
    <h2 style="margin:0 0 12px">${isEdit ? "Reise bearbeiten" : "Neue Reise anlegen"}</h2>
    <div class="field"><label>Titel</label><input id="tr-title" value="${esc(existing?.title || "")}" placeholder="z. B. Sommer in Lissabon" /></div>
    <div class="field-grid">
      <div class="field"><label>Zielort</label><input id="tr-dest" value="${esc(existing?.destination || "")}" placeholder="Lissabon" /></div>
      <div class="field"><label>Land</label><select id="tr-country">${COUNTRIES.map((c) => `<option value="${c.countryCode}" ${(existing?.countryCode || "PT") === c.countryCode ? "selected" : ""}>${esc(c.countryName)} (${c.countryCode})</option>`).join("")}</select></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Reisestil</label><select id="tr-style">${Object.values(TRIP_STYLES).map((s) => `<option value="${s.id}" ${(existing?.style || "CITY") === s.id ? "selected" : ""}>${esc(s.label)}</option>`).join("")}</select></div>
      <div class="field"><label>Reisende</label><input id="tr-cnt" type="number" min="1" max="20" value="${existing?.travelersCount || 2}" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Abreise</label><input id="tr-start" type="date" value="${startIso}" /></div>
      <div class="field"><label>Rückreise</label><input id="tr-end" type="date" value="${endIso}" /></div>
    </div>
    <div class="field-grid">
      <div class="field"><label>Budget (€)</label><input id="tr-budget" type="number" step="10" value="${existing?.budgetEur ?? 1200}" /></div>
      <div class="field"><label>Hand-/Kofferlimit (kg)</label><div class="field-grid"><input id="tr-hand" type="number" step="0.5" value="${existing?.handLuggageLimitKg ?? 8}" /><input id="tr-chk" type="number" step="0.5" value="${existing?.checkedLuggageLimitKg ?? 20}" /></div></div>
    </div>
    <div class="row" style="margin-top:12px">
      <button class="btn btn-primary" style="flex:1" id="tr-save">Speichern</button>
      ${isEdit ? '<button class="btn btn-danger" id="tr-del">Löschen</button>' : ""}
    </div>
  `, () => {
    document.getElementById("tr-save").onclick = () => {
      const title = document.getElementById("tr-title").value.trim() || "Neue Reise";
      const destination = document.getElementById("tr-dest").value.trim() || title;
      const countryCode = document.getElementById("tr-country").value;
      const country = findCountryByCode(countryCode);
      const style = document.getElementById("tr-style").value;
      const travelersCount = Math.max(1, Number(document.getElementById("tr-cnt").value) || 1);
      const startDateEpochDay = epochDayFromIso(document.getElementById("tr-start").value) ?? t + 14;
      const endDateEpochDay = Math.max(startDateEpochDay, epochDayFromIso(document.getElementById("tr-end").value) ?? startDateEpochDay + 4);
      const budgetEur = Math.max(0, Number(document.getElementById("tr-budget").value) || 0);
      const handLuggageLimitKg = Math.max(1, Number(document.getElementById("tr-hand").value) || 8);
      const checkedLuggageLimitKg = Math.max(1, Number(document.getElementById("tr-chk").value) || 20);
      if (isEdit) {
        Object.assign(existing, { title, destination, countryCode, countryName: country?.countryName || countryCode, currencyCode: country?.currencyCode || "EUR", style, travelersCount, startDateEpochDay, endDateEpochDay, budgetEur, handLuggageLimitKg, checkedLuggageLimitKg });
        scheduleDepartureReminder(existing);
      } else {
        const trip = {
          id: uid("trip"), title, destination, countryCode, countryName: country?.countryName || countryCode,
          currencyCode: country?.currencyCode || "EUR", exchangeRateToEur: 1.0, style, startDateEpochDay, endDateEpochDay,
          travelersCount, budgetEur, handLuggageLimitKg, checkedLuggageLimitKg, status: "PLANNED", notes: "",
        };
        state.trips.push(trip);
        state.selectedTripId = trip.id;
        state.travelers.push({ id: uid("trv"), tripId: trip.id, name: "Ich", role: "Erwachsener", handLimitKg: handLuggageLimitKg, checkedLimitKg: checkedLuggageLimitKg });
        const days = Math.max(1, endDateEpochDay - startDateEpochDay + 1);
        state.packing.push(...generateSmartPackingList(trip.id, style, days, travelersCount));
        state.checklist.push(...generateDefaultChecklist(trip.id, startDateEpochDay));
        scheduleDepartureReminder(trip);
      }
      persist(); closeModal(); render(); toast(isEdit ? "Reise aktualisiert" : "Reise + Smart-Packliste erstellt");
    };
    const del = document.getElementById("tr-del");
    if (del) del.onclick = () => {
      const id = existing.id;
      state.trips = state.trips.filter((x) => x.id !== id);
      for (const k of ["travelers", "itinerary", "packing", "expenses", "documents", "checklist", "journal"]) {
        state[k] = state[k].filter((x) => x.tripId !== id);
      }
      state.selectedTripId = state.trips[0]?.id || null;
      persist(); closeModal(); render(); toast("Reise gelöscht");
    };
  });
}

function openOcrModal() {
  const trip = activeTrip();
  if (!trip) { toast("Bitte zuerst eine Reise anlegen"); return; }
  openModal(`
    <h2 style="margin:0 0 8px">📷 Ticket-, Beleg- &amp; Pass-OCR</h2>
    <p class="small" style="margin-top:0">Erkennt automatisch Bordkarten, DB-Tickets, Hotelvoucher, Quittungen (inkl. Fremdwährung) und Reisepässe.</p>
    ${nativeFeatures.documents ? '<button class="btn btn-primary btn-block" id="ocr-cam" style="margin-bottom:10px">📷 Mit VisionKit-Scanner fotografieren</button>' : ""}
    <div class="field"><label>Text aus Scan oder Zwischenablage</label><textarea id="ocr-txt" rows="6" placeholder="z. B. BOARDING PASS LH 1166 FRA -> LIS PNR: RL84KP GATE: A22 SEAT: 14A 15.06.2026 09:15"></textarea></div>
    <button class="btn btn-primary btn-block" id="ocr-parse">Analysieren</button>
    <div id="ocr-out" style="margin-top:12px"></div>
  `, () => {
    const cam = document.getElementById("ocr-cam");
    if (cam) cam.onclick = async () => {
      try {
        const scan = await ReiseNative.scanDocument();
        const page = scan?.pages?.[0];
        if (!page) return;
        const rec = await ReiseNative.recognize({ data: page });
        document.getElementById("ocr-txt").value = rec?.text || "";
        document.getElementById("ocr-parse").click();
      } catch { toast("Scan abgebrochen"); }
    };
    document.getElementById("ocr-parse").onclick = () => {
      const raw = document.getElementById("ocr-txt").value.trim();
      if (!raw) return toast("Bitte Text eingeben oder scannen");
      const p = parseTravelOcr(raw);
      document.getElementById("ocr-out").innerHTML = `
        <div class="card" style="margin-bottom:0">
          <div class="row"><strong>${esc(p.suggestedTitle)}</strong><span class="badge badge-info">${esc(p.detectedKind)}</span></div>
          <div class="small" style="margin-top:6px">
            ${p.bookingOrDocNumber ? `Code/Nr: <b>${esc(p.bookingOrDocNumber)}</b> · ` : ""}
            ${p.routeOrLocation ? `Route: ${esc(p.routeOrLocation)} · ` : ""}
            ${p.gateOrPlatform ? `Gate/Gleis: ${esc(p.gateOrPlatform)} · ` : ""}
            ${p.seatInfo ? `Platz: ${esc(p.seatInfo)} · ` : ""}
            ${p.detectedAmount != null ? `Betrag: <b>${formatCurrency(p.detectedAmount, p.detectedCurrency)}</b> · ` : ""}
            ${p.detectedExpiryEpochDay ? `Gültig bis: <b>${formatDate(p.detectedExpiryEpochDay)}</b>` : ""}
          </div>
          <div class="row-wrap" style="margin-top:10px">
            ${p.itineraryType ? '<button class="btn btn-sm btn-primary" id="ocr-add-it">+ In Reiseplan</button>' : ""}
            ${p.detectedAmount != null ? '<button class="btn btn-sm btn-primary" id="ocr-add-ex">+ Als Ausgabe</button>' : ""}
            <button class="btn btn-sm" id="ocr-add-doc">+ In Tresor</button>
          </div>
        </div>`;
      const addIt = document.getElementById("ocr-add-it");
      if (addIt) addIt.onclick = () => {
        state.itinerary.push({
          id: uid("it"), tripId: trip.id, type: p.itineraryType, title: p.suggestedTitle,
          dateEpochDay: p.detectedDateEpochDay ?? trip.startDateEpochDay, startTime: p.detectedTime || "09:00", endTime: "",
          location: p.routeOrLocation, bookingCode: p.bookingOrDocNumber, seatOrRoom: p.seatInfo, gateOrPlatform: p.gateOrPlatform,
          isConfirmed: true, isCompleted: false, notes: "Per OCR importiert",
        });
        persist(); closeModal(); render(); toast("Etappe aus OCR gespeichert");
      };
      const addEx = document.getElementById("ocr-add-ex");
      if (addEx) addEx.onclick = () => {
        const rate = state.exchangeRates.find((r) => r.currencyCode === p.detectedCurrency)?.unitsPerEur || 1.0;
        const eur = convertCurrency(p.detectedAmount, rate, 1.0);
        state.expenses.push({
          id: uid("ex"), tripId: trip.id, title: p.suggestedTitle, category: p.suggestedExpenseCategory,
          amountOriginal: p.detectedAmount, currencyCode: p.detectedCurrency, amountEur: eur,
          paidBy: "Ich", splitAmong: "Alle", dateEpochDay: p.detectedDateEpochDay ?? todayEpochDay(), notes: "Per OCR importiert",
        });
        persist(); closeModal(); render(); toast("Ausgabe aus OCR gespeichert");
      };
      document.getElementById("ocr-add-doc").onclick = () => {
        state.documents.push({
          id: uid("doc"), tripId: trip.id, docType: p.docType, title: p.suggestedTitle,
          documentNumber: p.bookingOrDocNumber, holderName: "Ich", expiryEpochDay: p.detectedExpiryEpochDay, notes: "Per OCR importiert",
        });
        persist(); closeModal(); render(); toast("Dokument im Tresor gespeichert");
      };
    };
  });
}

// --- Tab 1: Cockpit ---
function renderCockpit(trip, sl) {
  if (!trip) {
    return `<div class="card hero-card" style="text-align:center;padding:24px"><div style="font-size:44px">🌍</div><h2>Noch keine Reise angelegt</h2><p class="small">Lege deine erste Reise an – inkl. Smart-Packliste &amp; Checkliste.</p><button class="btn btn-primary" id="btn-new-trip">+ Neue Reise anlegen</button></div>`;
  }
  const r = sl.report;
  const countdown = r.daysUntilDeparture > 0 ? `in ${r.daysUntilDeparture} Tagen` : r.daysUntilDeparture === 0 ? "Heute Abreise!" : "Unterwegs / vorbei";
  const statusCls = r.expiredDocumentsCount > 0 ? "badge-bad" : r.overallScore >= 70 ? "badge-good" : "badge-warn";
  const phaseGroups = Object.values(CHECKLIST_PHASES).sort((a, b) => a.sortOrder - b.sortOrder)
    .map((ph) => ({ ph, items: sl.checklist.filter((c) => c.phase === ph.id) }))
    .filter((g) => g.items.length);

  return `
    <div class="chip-row">
      ${state.trips.map((t) => `<button class="chip ${t.id === trip.id ? "active" : ""}" data-sel-trip="${t.id}">${esc(t.destination)} (${esc(t.countryCode)})</button>`).join("")}
      <button class="chip" id="btn-new-trip">+ Reise</button>
      <button class="chip" id="btn-edit-trip">✎ Bearbeiten</button>
    </div>

    <div class="card hero-card">
      <div class="row">
        <div>
          <div class="topbar-sub">${esc(trip.destination)}, ${esc(trip.countryName)} · ${formatDate(trip.startDateEpochDay)} – ${formatDate(trip.endDateEpochDay)}</div>
          <div class="hero-val">${r.overallScore} / 100</div>
        </div>
        <span class="badge ${statusCls}">${esc(countdown)}</span>
      </div>
      <div class="small" style="margin-top:4px;font-weight:700">${esc(r.statusLabel)}</div>
      <div class="kpi-grid-4">
        <div class="kpi-box"><div class="kpi-label">Packen</div><div class="kpi-val">${r.packingScore}%</div></div>
        <div class="kpi-box"><div class="kpi-label">Tresor</div><div class="kpi-val">${r.documentsScore}%</div></div>
        <div class="kpi-box"><div class="kpi-label">Check</div><div class="kpi-val">${r.checklistScore}%</div></div>
        <div class="kpi-box"><div class="kpi-label">Budget</div><div class="kpi-val">${r.planBudgetScore}%</div></div>
      </div>
      <div class="row-wrap" style="margin-top:12px">
        <button class="btn btn-primary btn-sm" id="cta-ocr">📷 Ticket/Beleg-OCR</button>
        <button class="btn btn-sm" id="cta-share-sum">↗ Teilen</button>
        <button class="btn btn-sm" id="cta-add-task">+ Aufgabe</button>
        <button class="btn btn-sm" id="cta-add-jn">+ Tagebuch</button>
      </div>
    </div>

    ${r.nextItineraryItem ? `
      <div class="card">
        <div class="row"><span class="section-title" style="margin:0">Nächste Etappe</span><span class="badge badge-info">${formatDate(r.nextItineraryItem.dateEpochDay)} ${esc(r.nextItineraryItem.startTime || "")}</span></div>
        <div style="font-weight:800;margin-top:6px">${esc(r.nextItineraryItem.title)}</div>
        <div class="small">${esc(r.nextItineraryItem.location || "")} ${r.nextItineraryItem.bookingCode ? "· Code: " + esc(r.nextItineraryItem.bookingCode) : ""} ${r.nextItineraryItem.gateOrPlatform ? "· Gate/Gleis: " + esc(r.nextItineraryItem.gateOrPlatform) : ""}</div>
      </div>` : ""}

    <div class="section-title">Reise-Checkliste (${r.doneChecklistCount}/${r.totalChecklistCount} erledigt)</div>
    <div class="card">
      ${phaseGroups.length ? phaseGroups.map((g) => `
        <div class="small" style="font-weight:800;margin:8px 0 4px;color:var(--accent)">${esc(g.ph.label)}</div>
        ${g.items.map((c) => `
          <div class="list-item">
            <div style="display:flex;gap:10px;align-items:flex-start">
              <button class="check-btn ${c.isDone ? "done" : ""}" data-toggle-cl="${c.id}">${c.isDone ? "✓" : ""}</button>
              <div>
                <div style="${c.isDone ? "text-decoration:line-through;opacity:0.6" : ""};font-weight:600;font-size:14px">${esc(c.title)}</div>
                ${c.isHighPriority ? '<span class="badge badge-warn" style="margin-top:3px">Wichtig</span>' : ""}
              </div>
            </div>
            <button class="btn btn-sm btn-danger" data-del-cl="${c.id}">✕</button>
          </div>`).join("")}
      `).join("") : '<p class="small">Keine Aufgaben. <button class="btn btn-sm" id="btn-seed-cl">Standard-Checkliste laden</button></p>'}
    </div>

    <div class="section-title">Offline-Reisetagebuch (${sl.journal.length})</div>
    <div class="card">
      ${sl.journal.length ? sl.journal.map((j) => `
        <div class="list-item">
          <div>
            <div style="font-weight:700">${esc(j.title)} <span class="badge badge-info">${formatDate(j.dateEpochDay)}</span></div>
            <div class="small" style="margin-top:4px;white-space:pre-wrap">${esc(j.content)}</div>
          </div>
          <button class="btn btn-sm btn-danger" data-del-jn="${j.id}">✕</button>
        </div>`).join("") : '<div class="small">Noch keine Einträge im Reisetagebuch.</div>'}
    </div>
  `;
}

// --- Tab 2: Plan (Itinerary + BCBP Decoder + 60 Airports) ---
function renderPlan(trip, sl) {
  if (!trip) return '<div class="card"><div class="small">Bitte zuerst im Cockpit eine Reise anlegen.</div></div>';
  const airports = searchAirports(airportQuery);
  return `
    <div class="row" style="margin-bottom:10px">
      <button class="btn btn-primary" style="flex:1" id="btn-add-it">+ Etappe hinzufügen</button>
      <button class="btn" id="btn-bcbp">✈ IATA-BCBP</button>
    </div>
    <div class="card">
      ${sl.itinerary.length ? sl.itinerary.map((it) => `
        <div class="list-item">
          <div style="flex:1">
            <div class="row-wrap">
              <span class="badge badge-info">${esc(ITINERARY_TYPES[it.type]?.shortCode || it.type)}</span>
              <strong>${esc(it.title)}</strong>
              ${it.isConfirmed ? '<span class="badge badge-good">Bestätigt</span>' : '<span class="badge badge-warn">Offen</span>'}
            </div>
            <div class="small" style="margin-top:4px">${formatDate(it.dateEpochDay)} ${esc(it.startTime || "")}${it.endTime ? "–" + esc(it.endTime) : ""} · ${esc(it.location || "")}</div>
            <div class="small">${[it.bookingCode && ("Code: " + it.bookingCode), it.gateOrPlatform && ("Gate/Gleis: " + it.gateOrPlatform), it.seatOrRoom && ("Platz/Zimmer: " + it.seatOrRoom)].filter(Boolean).join(" · ")}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:5px">
            <button class="btn btn-sm" data-toggle-it="${it.id}">${it.isCompleted ? "↺" : "✓"}</button>
            <button class="btn btn-sm btn-danger" data-del-it="${it.id}">✕</button>
          </div>
        </div>`).join("") : '<div class="small">Noch keine Etappen geplant.</div>'}
    </div>

    <div class="section-title">Flughafen- &amp; Transfer-Verzeichnis (${AIRPORTS.length} Flughäfen offline)</div>
    <div class="card">
      <div class="field"><input id="ap-search" value="${esc(airportQuery)}" placeholder="IATA-Code, Stadt oder Land (z. B. LIS, FRA, Tokio)..." /></div>
      ${airports.map((a) => `
        <div class="list-item">
          <div>
            <div><span class="badge badge-info">${esc(a.iata)}</span> <strong>${esc(a.city)}</strong> — ${esc(a.name)} (${esc(a.country)})</div>
            <div class="small" style="margin-top:3px">🚆 ${esc(a.transferHint)}</div>
          </div>
        </div>`).join("")}
    </div>
  `;
}

// --- Tab 3: Packen ---
function renderPack(trip, sl) {
  if (!trip) return '<div class="card"><div class="small">Bitte zuerst im Cockpit eine Reise anlegen.</div></div>';
  const lug = sl.report.luggage;
  const filtered = packFilter === "ALL" ? sl.packing : sl.packing.filter((p) => p.category === packFilter);
  const handPct = Math.min(100, Math.round((lug.handKg / Math.max(0.1, lug.handLimitKg)) * 100));
  const chkPct = Math.min(100, Math.round((lug.checkedKg / Math.max(0.1, lug.checkedLimitKg)) * 100));

  return `
    <div class="card hero-card">
      <div class="row"><div><div class="topbar-sub">Gepäckgewicht-Waage</div><div class="hero-val">${lug.totalKg.toFixed(2).replace(".", ",")} kg</div></div><span class="badge ${(lug.handOverLimit || lug.checkedOverLimit) ? "badge-bad" : "badge-good"}">${sl.report.packedCount}/${sl.report.totalPackingCount} eingepackt</span></div>
      <div class="kpi-grid">
        <div class="kpi-box">
          <div class="kpi-label">Handgepäck (${lug.handLimitKg} kg)</div>
          <div class="kpi-val" style="color:${lug.handOverLimit ? "var(--bad)" : "var(--text)"}">${lug.handKg.toFixed(2).replace(".", ",")} kg</div>
          <div class="bar-track"><div class="bar-fill" style="width:${handPct}%;background:${lug.handOverLimit ? "var(--bad)" : "var(--accent)"}"></div></div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Koffer (${lug.checkedLimitKg} kg)</div>
          <div class="kpi-val" style="color:${lug.checkedOverLimit ? "var(--bad)" : "var(--text)"}">${lug.checkedKg.toFixed(2).replace(".", ",")} kg</div>
          <div class="bar-track"><div class="bar-fill" style="width:${chkPct}%;background:${lug.checkedOverLimit ? "var(--bad)" : "var(--good)"}"></div></div>
        </div>
      </div>
      <div class="row-wrap" style="margin-top:11px">
        <button class="btn btn-primary btn-sm" id="btn-add-pk">+ Artikel</button>
        <button class="btn btn-sm" id="btn-smart-pk">✨ Smart-Pack (${esc(TRIP_STYLES[trip.style]?.label || trip.style)})</button>
        <button class="btn btn-sm" id="btn-pharm-pk">💊 Apotheke (+14)</button>
      </div>
    </div>

    <div class="chip-row">
      <button class="chip ${packFilter === "ALL" ? "active" : ""}" data-pk-cat="ALL">Alle (${sl.packing.length})</button>
      ${Object.values(PACKING_CATEGORIES).sort((a, b) => a.sortOrder - b.sortOrder).map((c) => `<button class="chip ${packFilter === c.id ? "active" : ""}" data-pk-cat="${c.id}">${esc(c.label)}</button>`).join("")}
    </div>

    <div class="card">
      ${filtered.length ? filtered.map((p) => `
        <div class="list-item">
          <div style="display:flex;gap:10px;align-items:flex-start;flex:1">
            <button class="check-btn ${p.isPacked ? "done" : ""}" data-toggle-pk="${p.id}">${p.isPacked ? "✓" : ""}</button>
            <div>
              <div style="${p.isPacked ? "text-decoration:line-through;opacity:0.6" : ""};font-weight:700;font-size:14px">${esc(p.name)} ×${p.quantity}</div>
              <div class="small">${esc(LUGGAGE_TYPES[p.luggageType]?.shortLabel || p.luggageType)} · ${(p.unitWeightGrams * p.quantity)} g ${p.isMustHave ? '· <span style="color:var(--warn)">Must-Have</span>' : ""}</div>
            </div>
          </div>
          <button class="btn btn-sm btn-danger" data-del-pk="${p.id}">✕</button>
        </div>`).join("") : '<div class="small">Keine Artikel in dieser Kategorie.</div>'}
    </div>

    <div class="section-title">Airline-Handgepäck Richtwerte (Orientierung)</div>
    <div class="card">
      ${AIRLINE_CABIN_RULES.map((a) => `
        <div class="list-item">
          <div><strong>${esc(a.airline)}</strong><div class="small">Kabine: ${esc(a.cabinDimensionsCm)} (max. ${a.cabinWeightKg} kg) · Koffer: ${a.checkedWeightKg} kg</div><div class="small">${esc(a.note)}</div></div>
        </div>`).join("")}
    </div>
  `;
}

// --- Tab 4: Budget & Calculators ---
function renderBudget(trip, sl) {
  if (!trip) return '<div class="card"><div class="small">Bitte zuerst im Cockpit eine Reise anlegen.</div></div>';
  const b = sl.report.budget;
  const usedPct = Math.min(100, Math.round(b.usedPercent));
  return `
    <div class="card hero-card">
      <div class="row">
        <div><div class="topbar-sub">Ausgaben / Budget (${formatEur(b.budgetEur)})</div><div class="hero-val">${formatEur(b.spentEur)}</div></div>
        <span class="badge ${b.isOverBudget ? "badge-bad" : "badge-good"}">${b.isOverBudget ? "Über Budget" : "Rest " + formatEur(b.remainingEur)}</span>
      </div>
      <div class="bar-track"><div class="bar-fill" style="width:${usedPct}%;background:${b.isOverBudget ? "var(--bad)" : "var(--good)"}"></div></div>
      <div class="kpi-grid">
        <div class="kpi-box"><div class="kpi-label">Ø pro Tag</div><div class="kpi-val">${formatEur(b.dailyAverageEur)}</div></div>
        <div class="kpi-box"><div class="kpi-label">Prognose (${b.tripDays} T.)</div><div class="kpi-val">${formatEur(b.projectedTotalEur)}</div></div>
      </div>
      <div class="row-wrap" style="margin-top:11px">
        <button class="btn btn-primary btn-sm" id="btn-add-ex">+ Ausgabe</button>
        <button class="btn btn-sm" id="btn-add-trv">+ Mitreisende(r)</button>
        <button class="btn btn-sm" id="btn-calc">🧮 Rechner</button>
        <button class="btn btn-sm" id="btn-csv">⬇ CSV</button>
      </div>
    </div>

    ${b.categoryBreakdown.length ? `
      <div class="section-title">Ausgaben nach Kategorie</div>
      <div class="card">
        ${b.categoryBreakdown.map((c) => `
          <div style="margin-bottom:9px">
            <div class="row"><span style="font-size:13px;font-weight:700">${esc(c.label)}</span><span class="small">${formatEur(c.amountEur)} (${Math.round(c.sharePercent)}%)</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.round(c.sharePercent)}%"></div></div>
          </div>`).join("")}
      </div>` : ""}

    <div class="section-title">Gruppen-Schuldenausgleich (${sl.names.join(", ")})</div>
    <div class="card">
      ${b.balances.map((p) => `<div class="row" style="padding:5px 0"><span>${esc(p.name)} <span class="small">(gezahlt ${formatEur(p.paidEur)})</span></span><span class="badge ${p.netBalanceEur >= 0 ? "badge-good" : "badge-bad"}">${p.netBalanceEur >= 0 ? "+" : ""}${formatEur(p.netBalanceEur)}</span></div>`).join("")}
      ${b.transfers.length ? `<div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border)"><div class="small" style="font-weight:700;margin-bottom:4px">Minimale Ausgleichszahlungen:</div>${b.transfers.map((t) => `<div style="font-size:13.5px;margin:3px 0">→ <b>${esc(t.fromPerson)}</b> zahlt <b>${esc(t.toPerson)}</b>: ${formatEur(t.amountEur)}</div>`).join("")}</div>` : '<div class="small" style="margin-top:6px">Alles ausgeglichen.</div>'}
    </div>

    <div class="section-title">Belege (${sl.expenses.length})</div>
    <div class="card">
      ${sl.expenses.length ? sl.expenses.map((e) => `
        <div class="list-item">
          <div>
            <strong>${esc(e.title)}</strong>
            <div class="small">${formatDate(e.dateEpochDay)} · ${esc(EXPENSE_CATEGORIES[e.category]?.label || e.category)} · Zahler: ${esc(e.paidBy || "Ich")}</div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:800">${formatEur(e.amountEur)}</div>
            ${e.currencyCode !== "EUR" ? `<div class="small">${formatCurrency(e.amountOriginal, e.currencyCode)}</div>` : ""}
            <button class="btn btn-sm btn-danger" style="margin-top:4px" data-del-ex="${e.id}">✕</button>
          </div>
        </div>`).join("") : '<div class="small">Noch keine Ausgaben erfasst.</div>'}
    </div>
  `;
}

// --- Tab 5: Tresor, Guides, Notfall, Insights, Einstellungen ---
function renderVault(trip, sl) {
  const chips = `
    <div class="chip-row">
      <button class="chip ${vaultSub === "docs" ? "active" : ""}" data-vsub="docs">🔐 Tresor</button>
      <button class="chip ${vaultSub === "guides" ? "active" : ""}" data-vsub="guides">🌍 24 Länder</button>
      <button class="chip ${vaultSub === "emergency" ? "active" : ""}" data-vsub="emergency">🚑 Notfall-Kit</button>
      <button class="chip ${vaultSub === "insights" ? "active" : ""}" data-vsub="insights">📊 Insights</button>
      <button class="chip ${vaultSub === "settings" ? "active" : ""}" data-vsub="settings">⚙️ Backup &amp; PIN</button>
    </div>`;

  if (vaultSub === "docs") {
    const statuses = sl.report?.documentStatuses || [];
    const sevCls = (s) => s === DOC_EXPIRY_SEVERITY.EXPIRED ? "badge-bad" : (s === DOC_EXPIRY_SEVERITY.EXPIRING_SOON || s === DOC_EXPIRY_SEVERITY.SIX_MONTH_NOTICE) ? "badge-warn" : "badge-good";
    return chips + `
      <div class="row" style="margin-bottom:10px">
        <button class="btn btn-primary" style="flex:1" id="btn-add-doc">+ Dokument</button>
        <button class="btn" id="cta-ocr">📷 Pass/Ticket-OCR</button>
      </div>
      <div class="card">
        ${statuses.length ? statuses.map((st) => `
          <div class="list-item">
            <div>
              <div class="row-wrap"><strong>${esc(st.document.title)}</strong><span class="badge ${sevCls(st.severity)}">${esc(st.severity)}</span></div>
              <div class="small">${esc(TRAVEL_DOC_TYPES[st.document.docType]?.label || st.document.docType)} ${st.document.documentNumber ? "· Nr: " + esc(st.document.documentNumber) : ""}</div>
              <div class="small">${esc(st.hint)}</div>
            </div>
            <button class="btn btn-sm btn-danger" data-del-doc="${st.document.id}">✕</button>
          </div>`).join("") : '<div class="small">Noch keine Dokumente im Tresor.</div>'}
      </div>`;
  }

  if (vaultSub === "guides") {
    const list = searchCountries(countryQuery);
    return chips + `
      <div class="card">
        <div class="small" style="margin-bottom:8px">${esc(GUIDE_DISCLAIMER)}</div>
        <div class="field"><input id="ctry-search" value="${esc(countryQuery)}" placeholder="Land, Region oder Währung suchen (z. B. Japan, Asien, CHF)..." /></div>
        ${list.map((c) => `
          <div class="list-item">
            <div>
              <div><strong>${esc(c.countryName)} (${esc(c.countryCode)})</strong> <span class="badge badge-info">${esc(c.region)} · ${esc(c.currencyCode)}</span></div>
              <div class="small" style="margin-top:3px">🆘 Notruf: ${esc(c.emergencyGeneral)} (Polizei ${esc(c.emergencyPolice)} / Med ${esc(c.emergencyMedical)}) · 🔌 ${esc(c.plugTypes)} (${esc(c.voltage)})</div>
              <div class="small">💶 Trinkgeld: ${esc(c.tippingCulture)}</div>
              <div class="small">🛂 ${esc(c.entryOrientation)}</div>
              ${c.phrases?.length ? `<div class="small" style="margin-top:3px">💬 ${c.phrases.slice(0, 3).map((p) => `${esc(p.german)}: <b>${esc(p.local)}</b>`).join(" · ")}</div>` : ""}
            </div>
          </div>`).join("")}
      </div>`;
  }

  if (vaultSub === "emergency") {
    return chips + `
      <div class="card"><div class="small">${esc(EMERGENCY_ORIENTATION_NOTICE)}</div></div>
      <div class="section-title">6 Notfall-Handlungsleitfäden</div>
      ${EMERGENCY_GUIDES.map((g) => `
        <div class="card">
          <strong>${esc(g.title)}</strong>
          <div class="small" style="margin-bottom:6px">${esc(g.subtitle)}</div>
          ${g.steps.map((s) => `<div style="font-size:13px;margin:3px 0">${esc(s)}</div>`).join("")}
        </div>`).join("")}
      <div class="section-title">Notfall-Sprachkarten (6 Sprachen)</div>
      <div class="card">
        ${MEDICAL_PHRASE_CARDS.map((m) => `
          <div class="list-item">
            <div>
              <strong>${esc(m.language)}</strong>
              <div class="small">🆘 ${esc(m.emergencyCall)} · 👨‍⚕️ ${esc(m.needDoctor)}</div>
              <div class="small">🚑 ${esc(m.callAmbulance)} · 💊 ${esc(m.pharmacy)}</div>
              <div class="small">⚠️ ${esc(m.allergyPrefix)} · 🛂 ${esc(m.lostPassport)}</div>
            </div>
          </div>`).join("")}
      </div>`;
  }

  if (vaultSub === "insights") {
    const an = buildDeepAnalytics({
      allTrips: state.trips, selectedTrip: trip, itinerary: sl.itinerary, packing: sl.packing,
      expenses: sl.expenses, documents: sl.documents, journal: sl.journal, report: sl.report,
    });
    return chips + `
      <div class="card hero-card">
        <div class="topbar-sub">Reise-Portfolio</div>
        <div class="kpi-grid">
          <div class="kpi-box"><div class="kpi-label">Reisen</div><div class="kpi-val">${an.portfolio.totalTrips}</div></div>
          <div class="kpi-box"><div class="kpi-label">Länder</div><div class="kpi-val">${an.portfolio.uniqueCountries}</div></div>
          <div class="kpi-box"><div class="kpi-label">Reisetage</div><div class="kpi-val">${an.portfolio.totalTravelDays}</div></div>
          <div class="kpi-box"><div class="kpi-label">Gesamtbudget</div><div class="kpi-val">${formatEur(an.portfolio.totalBudgetEur)}</div></div>
        </div>
        <div class="small" style="margin-top:10px">💡 ${esc(an.packingOptimizationHint)}</div>
      </div>

      <div class="section-title">Top-5 Schwergewichte im Gepäck</div>
      <div class="card">
        ${an.topHeavyItems.length ? an.topHeavyItems.map((h) => `
          <div class="row" style="padding:5px 0"><span>${esc(h.item.name)}</span><span class="badge badge-info">${h.totalGrams} g (${Math.round(h.sharePercent)}%)</span></div>`).join("") : '<div class="small">Noch keine Packliste.</div>'}
      </div>

      <div class="section-title">CO₂-Orientierungsvergleich (1.000 km)</div>
      <div class="card">
        <div class="kpi-grid">
          <div class="kpi-box"><div class="kpi-label">Flug</div><div class="kpi-val">${estimateCo2OrientationKg(1000, "FLUG")} kg</div></div>
          <div class="kpi-box"><div class="kpi-label">PKW</div><div class="kpi-val">${estimateCo2OrientationKg(1000, "PKW")} kg</div></div>
          <div class="kpi-box"><div class="kpi-label">Bahn</div><div class="kpi-val" style="color:var(--good)">${estimateCo2OrientationKg(1000, "BAHN")} kg</div></div>
          <div class="kpi-box"><div class="kpi-label">Fernbus</div><div class="kpi-val" style="color:var(--good)">${estimateCo2OrientationKg(1000, "FERNBUS")} kg</div></div>
        </div>
      </div>

      <div class="section-title">8 Reise-Meilensteine</div>
      <div class="card">
        ${an.milestones.map((m) => `
          <div class="list-item">
            <div><strong>${m.unlocked ? "🏆 " : "○ "}${esc(m.title)}</strong><div class="small">${esc(m.description)}</div></div>
            <span class="badge ${m.unlocked ? "badge-good" : "badge-info"}">${esc(m.progressLabel)}</span>
          </div>`).join("")}
      </div>`;
  }

  // settings
  return chips + `
    <div class="card">
      <div class="section-title" style="margin-top:0">Farbwelt</div>
      <div class="chip-row">${COLOR_WORLDS.map((w) => `<button class="chip ${state.settings.colorWorld === w.id ? "active" : ""}" data-cw="${w.id}">${esc(w.name)}</button>`).join("")}</div>
      <div class="switch-row"><span>PIN-Sperre (${state.settings.pinHash ? "Aktiv" : "Aus"})</span><button class="btn btn-sm" id="btn-set-pin">${state.settings.pinHash ? "Ändern / Aus" : "Einrichten"}</button></div>
      <div class="switch-row"><span>App-Switcher Datenschutz-Blur</span><button class="btn btn-sm" id="btn-priv">${state.settings.privacyScreen ? "Aktiv" : "Aus"}</button></div>
      <div class="switch-row"><span>Abreise-Erinnerung (${state.settings.reminderDaysBefore} Tage vorher)</span><button class="btn btn-sm" id="btn-rem">${state.settings.remindersEnabled ? "Aktiv" : "Aus"}</button></div>
    </div>

    <div class="card">
      <div class="section-title" style="margin-top:0">Verschlüsseltes Backup (AES-256-GCM · .rlbak)</div>
      <div class="row-wrap">
        <button class="btn btn-primary btn-sm" id="btn-bak-exp">🔐 .rlbak exportieren</button>
        <button class="btn btn-sm" id="btn-bak-imp">📥 .rlbak importieren</button>
        <button class="btn btn-sm btn-danger" id="btn-reset-demo">↺ Demo laden</button>
      </div>
    </div>
  `;
}

// --- Main Render & Event Wiring ---
function render() {
  applyTheme();
  if (locked) return renderLock();
  if (!state.settings.onboardingDone) return renderOnboarding();

  const trip = activeTrip();
  const sl = tripSlices(trip);
  const body = tab === "cockpit" ? renderCockpit(trip, sl)
    : tab === "plan" ? renderPlan(trip, sl)
    : tab === "pack" ? renderPack(trip, sl)
    : tab === "budget" ? renderBudget(trip, sl)
    : renderVault(trip, sl);

  document.getElementById("app").innerHTML = `
    <header class="topbar">
      <div><h1>ReiseLotse</h1><div class="topbar-sub">${trip ? esc(trip.title) : "100 % Offline Reise-Cockpit"}</div></div>
      ${state.settings.pinHash ? '<button class="btn btn-sm" id="btn-lock-now">🔒</button>' : ""}
    </header>
    <main class="content">${body}</main>
    <nav class="tabbar">
      <button class="tab-btn ${tab === "cockpit" ? "active" : ""}" data-tab="cockpit"><span class="tab-icon">🧭</span>Cockpit</button>
      <button class="tab-btn ${tab === "plan" ? "active" : ""}" data-tab="plan"><span class="tab-icon">✈️</span>Plan</button>
      <button class="tab-btn ${tab === "pack" ? "active" : ""}" data-tab="pack"><span class="tab-icon">🧳</span>Packen</button>
      <button class="tab-btn ${tab === "budget" ? "active" : ""}" data-tab="budget"><span class="tab-icon">💶</span>Budget</button>
      <button class="tab-btn ${tab === "vault" ? "active" : ""}" data-tab="vault"><span class="tab-icon">🔐</span>Tresor</button>
    </nav>`;

  wireEvents(trip, sl);
}

function wireEvents(trip, sl) {
  document.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { tab = b.dataset.tab; render(); }));
  document.querySelectorAll("[data-sel-trip]").forEach((b) => (b.onclick = () => { state.selectedTripId = b.dataset.selTrip; persist(); render(); }));
  document.querySelectorAll("[data-pk-cat]").forEach((b) => (b.onclick = () => { packFilter = b.dataset.pkCat; render(); }));
  document.querySelectorAll("[data-vsub]").forEach((b) => (b.onclick = () => { vaultSub = b.dataset.vsub; render(); }));
  document.querySelectorAll("[data-cw]").forEach((b) => (b.onclick = () => { state.settings.colorWorld = b.dataset.cw; persist(); render(); }));

  const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  bind("btn-lock-now", () => { locked = true; render(); });
  bind("btn-new-trip", () => openTripModal(null));
  bind("btn-edit-trip", () => trip && openTripModal(trip));
  bind("cta-ocr", openOcrModal);
  bind("cta-share-sum", () => trip && shareFile(`ReiseLotse-${trip.countryCode}.txt`, buildShareSummary(trip, sl.report), trip.title));
  bind("btn-csv", () => trip && shareFile(`ReiseLotse-${trip.countryCode}.csv`, buildTripCsv(trip, sl.expenses, sl.packing), "CSV-Export"));
  bind("btn-seed-cl", () => { if (!trip) return; state.checklist.push(...generateDefaultChecklist(trip.id, trip.startDateEpochDay)); persist(); render(); });

  // Checklist & Journal
  document.querySelectorAll("[data-toggle-cl]").forEach((b) => (b.onclick = () => { const c = state.checklist.find((x) => x.id === b.dataset.toggleCl); if (c) { c.isDone = !c.isDone; haptic(); persist(); render(); } }));
  document.querySelectorAll("[data-del-cl]").forEach((b) => (b.onclick = () => { state.checklist = state.checklist.filter((x) => x.id !== b.dataset.delCl); persist(); render(); }));
  document.querySelectorAll("[data-del-jn]").forEach((b) => (b.onclick = () => { state.journal = state.journal.filter((x) => x.id !== b.dataset.delJn); persist(); render(); }));
  bind("cta-add-task", () => trip && openModal(`<h2 style="margin:0 0 12px">Neue Checklisten-Aufgabe</h2><div class="field"><label>Titel</label><input id="cl-t" /></div><div class="field"><label>Phase</label><select id="cl-p">${Object.values(CHECKLIST_PHASES).map((p) => `<option value="${p.id}">${esc(p.label)}</option>`).join("")}</select></div><button class="btn btn-primary btn-block" id="cl-s">Hinzufügen</button>`, () => {
    document.getElementById("cl-s").onclick = () => {
      const title = document.getElementById("cl-t").value.trim(); if (!title) return;
      state.checklist.push({ id: uid("cl"), tripId: trip.id, phase: document.getElementById("cl-p").value, title, isHighPriority: false, dueEpochDay: trip.startDateEpochDay, isDone: false });
      persist(); closeModal(); render();
    };
  }));
  bind("cta-add-jn", () => trip && openModal(`<h2 style="margin:0 0 12px">Tagebuch-Eintrag</h2><div class="field"><label>Titel</label><input id="jn-t" /></div><div class="field"><label>Notiz</label><textarea id="jn-c" rows="4"></textarea></div><button class="btn btn-primary btn-block" id="jn-s">Speichern</button>`, () => {
    document.getElementById("jn-s").onclick = () => {
      const title = document.getElementById("jn-t").value.trim(); if (!title) return;
      state.journal.push({ id: uid("jn"), tripId: trip.id, dateEpochDay: todayEpochDay(), title, mood: "Gut", content: document.getElementById("jn-c").value.trim() });
      persist(); closeModal(); render();
    };
  }));

  // Itinerary & BCBP & Airport search
  document.querySelectorAll("[data-toggle-it]").forEach((b) => (b.onclick = () => { const it = state.itinerary.find((x) => x.id === b.dataset.toggleIt); if (it) { it.isCompleted = !it.isCompleted; persist(); render(); } }));
  document.querySelectorAll("[data-del-it]").forEach((b) => (b.onclick = () => { state.itinerary = state.itinerary.filter((x) => x.id !== b.dataset.delIt); persist(); render(); }));
  bind("btn-add-it", () => trip && openModal(`<h2 style="margin:0 0 12px">Neue Etappe</h2><div class="field-grid"><div class="field"><label>Typ</label><select id="it-ty">${Object.values(ITINERARY_TYPES).map((t) => `<option value="${t.id}">${esc(t.label)}</option>`).join("")}</select></div><div class="field"><label>Datum</label><input id="it-dt" type="date" value="${isoFromEpochDay(trip.startDateEpochDay)}" /></div></div><div class="field"><label>Titel</label><input id="it-ti" placeholder="z. B. Flug LH 1166" /></div><div class="field-grid"><div class="field"><label>Startzeit</label><input id="it-tm" placeholder="09:15" /></div><div class="field"><label>Buchungscode</label><input id="it-cd" placeholder="RL84KP" /></div></div><div class="field"><label>Ort / Route</label><input id="it-lo" placeholder="FRA → LIS" /></div><button class="btn btn-primary btn-block" id="it-s">Speichern</button>`, () => {
    document.getElementById("it-s").onclick = () => {
      const title = document.getElementById("it-ti").value.trim(); if (!title) return;
      state.itinerary.push({ id: uid("it"), tripId: trip.id, type: document.getElementById("it-ty").value, title, dateEpochDay: epochDayFromIso(document.getElementById("it-dt").value) ?? trip.startDateEpochDay, startTime: document.getElementById("it-tm").value.trim(), endTime: "", location: document.getElementById("it-lo").value.trim(), bookingCode: document.getElementById("it-cd").value.trim(), seatOrRoom: "", gateOrPlatform: "", isConfirmed: true, isCompleted: false, notes: "" });
      persist(); closeModal(); render();
    };
  }));
  bind("btn-bcbp", () => trip && openModal(`<h2 style="margin:0 0 8px">IATA-BCBP Boardingpass-Decoder</h2><div class="field"><label>M1-Barcode-Text</label><textarea id="bc-in" rows="3" placeholder="M1MUSTERMANN/MAX      ERL84KP FRALISLH 1166 120Y014A0012 100"></textarea></div><button class="btn btn-primary btn-block" id="bc-go">Decodieren</button><div id="bc-out" style="margin-top:10px"></div>`, () => {
    document.getElementById("bc-go").onclick = () => {
      const d = decodeIataBcbp(document.getElementById("bc-in").value);
      if (!d) { document.getElementById("bc-out").innerHTML = '<div class="small" style="color:var(--bad)">Kein gültiger IATA M1-String.</div>'; return; }
      document.getElementById("bc-out").innerHTML = `<div class="card" style="margin-bottom:0"><strong>${esc(d.flightNumber)} · ${esc(d.fromAirport)} → ${esc(d.toAirport)}</strong><div class="small">Passagier: ${esc(d.passengerName)} · PNR: ${esc(d.pnrCode)} · Platz: ${esc(d.seatNumber)} (${esc(d.compartmentCode)})</div><button class="btn btn-primary btn-sm" id="bc-add" style="margin-top:8px">+ In Reiseplan übernehmen</button></div>`;
      document.getElementById("bc-add").onclick = () => {
        state.itinerary.push({ id: uid("it"), tripId: trip.id, type: "FLIGHT", title: `Flug ${d.flightNumber} · ${d.fromAirport} → ${d.toAirport}`, dateEpochDay: trip.startDateEpochDay, startTime: "", endTime: "", location: `${d.fromAirport} → ${d.toAirport}`, bookingCode: d.pnrCode, seatOrRoom: d.seatNumber, gateOrPlatform: "", isConfirmed: true, isCompleted: false, notes: `${d.passengerName} (${d.compartmentCode})` });
        persist(); closeModal(); render(); toast("Boardingpass übernommen");
      };
    };
  }));
  const apSearch = document.getElementById("ap-search");
  if (apSearch) apSearch.oninput = (e) => { airportQuery = e.target.value; render(); document.getElementById("ap-search")?.focus(); };

  // Packing
  document.querySelectorAll("[data-toggle-pk]").forEach((b) => (b.onclick = () => { const p = state.packing.find((x) => x.id === b.dataset.togglePk); if (p) { p.isPacked = !p.isPacked; haptic(); persist(); render(); } }));
  document.querySelectorAll("[data-del-pk]").forEach((b) => (b.onclick = () => { state.packing = state.packing.filter((x) => x.id !== b.dataset.delPk); persist(); render(); }));
  bind("btn-smart-pk", () => {
    if (!trip) return;
    const days = Math.max(1, trip.endDateEpochDay - trip.startDateEpochDay + 1);
    const existing = new Set(sl.packing.map((p) => p.name));
    const gen = generateSmartPackingList(trip.id, trip.style, days, trip.travelersCount).filter((p) => !existing.has(p.name));
    state.packing.push(...gen); persist(); render(); toast(`${gen.length} Artikel ergänzt`);
  });
  bind("btn-pharm-pk", () => {
    if (!trip) return;
    const existing = new Set(sl.packing.map((p) => p.name));
    let added = 0;
    for (const ph of PHARMACY_TEMPLATES) {
      if (!existing.has(ph.name)) {
        state.packing.push({ id: uid("pk"), tripId: trip.id, name: ph.name, category: "HEALTH", luggageType: "HAND_LUGGAGE", quantity: 1, unitWeightGrams: ph.weightGrams, assignedTo: "Alle", isMustHave: true, isPacked: false });
        added++;
      }
    }
    persist(); render(); toast(`${added} Apotheken-Artikel hinzugefügt`);
  });
  bind("btn-add-pk", () => trip && openModal(`<h2 style="margin:0 0 12px">Artikel hinzufügen</h2><div class="field"><label>Name</label><input id="pk-n" /></div><div class="field-grid"><div class="field"><label>Kategorie</label><select id="pk-c">${Object.values(PACKING_CATEGORIES).map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join("")}</select></div><div class="field"><label>Gepäck</label><select id="pk-l">${Object.values(LUGGAGE_TYPES).map((l) => `<option value="${l.id}">${esc(l.label)}</option>`).join("")}</select></div></div><div class="field-grid"><div class="field"><label>Menge</label><input id="pk-q" type="number" min="1" value="1" /></div><div class="field"><label>Gewicht/Stück (g)</label><input id="pk-w" type="number" min="0" value="200" /></div></div><button class="btn btn-primary btn-block" id="pk-s">Speichern</button>`, () => {
    document.getElementById("pk-s").onclick = () => {
      const name = document.getElementById("pk-n").value.trim(); if (!name) return;
      state.packing.push({ id: uid("pk"), tripId: trip.id, name, category: document.getElementById("pk-c").value, luggageType: document.getElementById("pk-l").value, quantity: Math.max(1, Number(document.getElementById("pk-q").value) || 1), unitWeightGrams: Math.max(0, Number(document.getElementById("pk-w").value) || 0), assignedTo: "Alle", isMustHave: false, isPacked: false });
      persist(); closeModal(); render();
    };
  }));

  // Budget & Calculators
  document.querySelectorAll("[data-del-ex]").forEach((b) => (b.onclick = () => { state.expenses = state.expenses.filter((x) => x.id !== b.dataset.delEx); persist(); render(); }));
  bind("btn-add-trv", () => trip && openModal(`<h2 style="margin:0 0 12px">Mitreisende(r) hinzufügen</h2><div class="field"><label>Name</label><input id="tv-n" placeholder="z. B. Anna" /></div><button class="btn btn-primary btn-block" id="tv-s">Hinzufügen</button>`, () => {
    document.getElementById("tv-s").onclick = () => {
      const name = document.getElementById("tv-n").value.trim(); if (!name) return;
      state.travelers.push({ id: uid("trv"), tripId: trip.id, name, role: "Erwachsener", handLimitKg: trip.handLuggageLimitKg, checkedLimitKg: trip.checkedLuggageLimitKg });
      persist(); closeModal(); render();
    };
  }));
  bind("btn-add-ex", () => trip && openModal(`<h2 style="margin:0 0 12px">Neue Ausgabe</h2><div class="field"><label>Titel</label><input id="ex-t" placeholder="z. B. Abendessen" /></div><div class="field-grid"><div class="field"><label>Betrag</label><input id="ex-a" type="number" step="0.01" /></div><div class="field"><label>Währung</label><select id="ex-cur">${state.exchangeRates.map((r) => `<option value="${r.currencyCode}" ${r.currencyCode === (trip.currencyCode || "EUR") ? "selected" : ""}>${r.currencyCode}</option>`).join("")}</select></div></div><div class="field-grid"><div class="field"><label>Kategorie</label><select id="ex-cat">${Object.values(EXPENSE_CATEGORIES).map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join("")}</select></div><div class="field"><label>Gezahlt von</label><select id="ex-pay">${sl.names.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join("")}</select></div></div><button class="btn btn-primary btn-block" id="ex-s">Speichern</button>`, () => {
    document.getElementById("ex-s").onclick = () => {
      const title = document.getElementById("ex-t").value.trim();
      const amt = Number(document.getElementById("ex-a").value) || 0;
      if (!title || amt <= 0) return;
      const cur = document.getElementById("ex-cur").value;
      const rate = state.exchangeRates.find((r) => r.currencyCode === cur)?.unitsPerEur || 1.0;
      state.expenses.push({ id: uid("ex"), tripId: trip.id, title, category: document.getElementById("ex-cat").value, amountOriginal: amt, currencyCode: cur, amountEur: convertCurrency(amt, rate, 1.0), paidBy: document.getElementById("ex-pay").value, splitAmong: "Alle", dateEpochDay: todayEpochDay(), notes: "" });
      persist(); closeModal(); render();
    };
  }));
  bind("btn-calc", () => openModal(`
    <h2 style="margin:0 0 10px">🧮 Reise-Rechner</h2>
    <div class="section-title" style="margin-top:0">Währungsrechner (24 Offline-Kurse)</div>
    <div class="field-grid">
      <div class="field"><input id="cc-amt" type="number" value="100" /></div>
      <div class="field"><select id="cc-from">${state.exchangeRates.map((r) => `<option value="${r.unitsPerEur}">${r.currencyCode}</option>`).join("")}</select></div>
    </div>
    <div class="field-grid">
      <div class="field"><select id="cc-to">${state.exchangeRates.map((r, i) => `<option value="${r.unitsPerEur}" ${i === 1 ? "selected" : ""}>${r.currencyCode}</option>`).join("")}</select></div>
      <div class="field"><button class="btn btn-primary btn-block" id="cc-go">Umrechnen</button></div>
    </div>
    <div id="cc-res" class="small" style="font-weight:700;margin-bottom:10px"></div>

    <div class="section-title">Trinkgeld &amp; Split</div>
    <div class="field-grid">
      <div class="field"><label>Rechnung</label><input id="tp-b" type="number" value="80" /></div>
      <div class="field"><label>Trinkgeld % / Pers.</label><div class="field-grid"><input id="tp-p" type="number" value="10" /><input id="tp-n" type="number" value="2" /></div></div>
    </div>
    <button class="btn btn-sm btn-primary" id="tp-go">Berechnen</button> <span id="tp-res" class="small" style="font-weight:700"></span>

    <div class="section-title">Zeitzonen- &amp; Tagesbudget-Orientierung</div>
    <div class="row-wrap"><button class="btn btn-sm" id="tz-go">✈️ Flug 22:00 + 10h (+8h Ost)</button><button class="btn btn-sm" id="db-go">💶 Tagesbudget (1500 € / 7 T. / 2 P.)</button></div>
    <div id="misc-res" class="small" style="margin-top:8px"></div>
  `, () => {
    document.getElementById("cc-go").onclick = () => {
      const v = convertCurrency(Number(document.getElementById("cc-amt").value) || 0, Number(document.getElementById("cc-from").value), Number(document.getElementById("cc-to").value));
      document.getElementById("cc-res").textContent = "Ergebnis: " + v.toFixed(2).replace(".", ",");
    };
    document.getElementById("tp-go").onclick = () => {
      const r = calculateTipSplit(Number(document.getElementById("tp-b").value), Number(document.getElementById("tp-p").value), Number(document.getElementById("tp-n").value), true);
      document.getElementById("tp-res").textContent = `Gesamt ${r.totalAmount.toFixed(2)} · Pro Person ${r.perPersonAmount.toFixed(2)}`;
    };
    document.getElementById("tz-go").onclick = () => {
      const r = calculateTimezoneArrival(22, 0, 600, 8);
      document.getElementById("misc-res").textContent = `Ankunft lokal: ${String(r.localArrivalHour).padStart(2, "0")}:${String(r.localArrivalMinute).padStart(2, "0")} (Tag +${r.dayShift}) — ${r.jetlagOrientation}`;
    };
    document.getElementById("db-go").onclick = () => {
      const r = planDailyBudget(1500, 7, 2, 10);
      document.getElementById("misc-res").textContent = `Nutzbar: ${formatEur(r.usableBudgetEur)} (Puffer ${formatEur(r.reserveBufferEur)}) · Pro Tag/Pers: ${formatEur(r.perDayPerPersonEur)}`;
    };
  }));

  // Vault Docs & Country Search
  document.querySelectorAll("[data-del-doc]").forEach((b) => (b.onclick = () => { state.documents = state.documents.filter((x) => x.id !== b.dataset.delDoc); persist(); render(); }));
  bind("btn-add-doc", () => trip && openModal(`<h2 style="margin:0 0 12px">Dokument im Tresor sichern</h2><div class="field"><label>Titel</label><input id="dc-t" placeholder="z. B. Reisepass" /></div><div class="field-grid"><div class="field"><label>Typ</label><select id="dc-ty">${Object.values(TRAVEL_DOC_TYPES).map((d) => `<option value="${d.id}">${esc(d.label)}</option>`).join("")}</select></div><div class="field"><label>Nummer</label><input id="dc-nr" placeholder="C01X00T47" /></div></div><div class="field"><label>Ablaufdatum (optional)</label><input id="dc-ex" type="date" /></div><button class="btn btn-primary btn-block" id="dc-s">Speichern</button>`, () => {
    document.getElementById("dc-s").onclick = () => {
      const title = document.getElementById("dc-t").value.trim(); if (!title) return;
      state.documents.push({ id: uid("doc"), tripId: trip.id, docType: document.getElementById("dc-ty").value, title, documentNumber: document.getElementById("dc-nr").value.trim(), holderName: "Ich", expiryEpochDay: epochDayFromIso(document.getElementById("dc-ex").value), notes: "" });
      persist(); closeModal(); render();
    };
  }));
  const ctrySearch = document.getElementById("ctry-search");
  if (ctrySearch) ctrySearch.oninput = (e) => { countryQuery = e.target.value; render(); document.getElementById("ctry-search")?.focus(); };

  // Settings & AES-256-GCM .rlbak Backup
  bind("btn-set-pin", () => openModal(`<h2 style="margin:0 0 12px">PIN-Sperre</h2><div class="field"><label>Neue PIN (leer lassen zum Deaktivieren)</label><input id="sp-in" type="password" inputmode="numeric" placeholder="4–8 Ziffern" /></div><button class="btn btn-primary btn-block" id="sp-go">Speichern</button>`, () => {
    document.getElementById("sp-go").onclick = () => {
      const v = document.getElementById("sp-in").value.trim();
      state.settings.pinHash = v ? hashPin(v) : null;
      state.settings.biometricsEnabled = Boolean(v && nativeFeatures.biometry);
      persist(); closeModal(); render(); toast(v ? "PIN aktiviert" : "PIN deaktiviert");
    };
  }));
  bind("btn-priv", () => {
    state.settings.privacyScreen = !state.settings.privacyScreen;
    ReiseNative?.setPrivacy({ on: state.settings.privacyScreen }).catch(() => {});
    persist(); render();
  });
  bind("btn-rem", () => {
    state.settings.remindersEnabled = !state.settings.remindersEnabled;
    if (state.settings.remindersEnabled && trip) scheduleDepartureReminder(trip);
    persist(); render();
  });
  bind("btn-bak-exp", () => openModal(`<h2 style="margin:0 0 10px">🔐 AES-256-GCM Backup (.rlbak)</h2><div class="field"><label>Passwort (mind. 4 Zeichen)</label><input id="bk-pw" type="password" /></div><button class="btn btn-primary btn-block" id="bk-go">Verschlüsseln &amp; teilen</button>`, () => {
    document.getElementById("bk-go").onclick = async () => {
      try {
        const pw = document.getElementById("bk-pw").value;
        const payload = { schemaVersion: 1, exportedAt: Date.now(), trips: state.trips, travelers: state.travelers, itinerary: state.itinerary, packing: state.packing, expenses: state.expenses, documents: state.documents, checklist: state.checklist, journal: state.journal, exchangeRates: state.exchangeRates };
        const bytes = await encryptBackupPayload(payload, pw);
        await shareFile("ReiseLotse-Backup.rlbak", bytesToBase64(bytes), "ReiseLotse Backup", true);
        closeModal();
      } catch (e) { toast(e.message || "Backup fehlgeschlagen"); }
    };
  }));
  bind("btn-bak-imp", () => openModal(`<h2 style="margin:0 0 10px">📥 .rlbak Backup importieren</h2><div class="field"><label>.rlbak Datei wählen</label><input id="bi-file" type="file" /></div><div class="field"><label>Passwort</label><input id="bi-pw" type="password" /></div><button class="btn btn-primary btn-block" id="bi-go">Entschlüsseln &amp; laden</button>`, () => {
    document.getElementById("bi-go").onclick = async () => {
      try {
        const f = document.getElementById("bi-file").files?.[0];
        if (!f) return toast("Bitte .rlbak Datei wählen");
        const buf = new Uint8Array(await f.arrayBuffer());
        const restored = await decryptBackupPayload(buf, document.getElementById("bi-pw").value);
        state.trips = restored.trips || []; state.travelers = restored.travelers || []; state.itinerary = restored.itinerary || [];
        state.packing = restored.packing || []; state.expenses = restored.expenses || []; state.documents = restored.documents || [];
        state.checklist = restored.checklist || []; state.journal = restored.journal || [];
        if (restored.exchangeRates?.length) state.exchangeRates = restored.exchangeRates;
        state.selectedTripId = state.trips[0]?.id || null;
        state.settings.onboardingDone = true;
        persist(); closeModal(); render(); toast("Backup wiederhergestellt");
      } catch { toast("Falsches Passwort oder ungültige Datei"); }
    };
  }));
  bind("btn-reset-demo", () => { resetState(); state = createDemoState(); persist(); render(); toast("Demo neu geladen"); });
}

(async function init() {
  try { nativeFeatures = (await ReiseNative?.features()) || nativeFeatures; } catch {}
  try { ReiseNative?.setPrivacy({ on: Boolean(state.settings.privacyScreen) }); } catch {}
  render();
})();
