// Nur fuer den Simulator (ci/sim.sh): Selbsttest und automatischer Rundgang fuer das Vorschauvideo. Nie im Store-Build.
(function () {
  const D = window.DEMO, q = new URLSearchParams({ noonb: '1', lang: D.lang, ...(D.query || {}) }); window.__demo = true;
  history.replaceState(null, '', '?' + q);
  const errs = (D.errs = []); addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push(String(e.reason?.message || e.reason)));
  const wait = (D.wait = (ms) => new Promise((r) => setTimeout(r, ms)));
  D.until = async (f, ms = 20000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('Zeit abgelaufen: ' + f); await wait(100); } };
  D.report = async (r) => { r.errors = errs; r.ok = r.ok && !errs.length; if (window.Capacitor?.isNativePlatform?.()) await Capacitor.nativePromise('Filesystem', 'writeFile', { path: 'selftest.json', data: JSON.stringify(r), directory: 'DOCUMENTS', encoding: 'utf8' }); window.__report = r; };
  // Farbtafeln markieren Anfang und Ende der Aufnahme, danach wird exakt darauf zugeschnitten
  D.mark = async (on, col) => { let m = document.getElementById('mark'); if (on) { m = document.createElement('div'); m.id = 'mark'; m.style.cssText = `position:fixed;inset:0;z-index:2147483647;background:${col}`; document.body.append(m); } else m?.remove(); };
  const fg = document.createElement('div'); fg.style.cssText = 'position:fixed;left:50%;top:115%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(140,140,150,.42);border:2px solid rgba(255,255,255,.85);box-shadow:0 2px 10px rgba(0,0,0,.35);z-index:2147483000;pointer-events:none;transition:left .42s ease,top .42s ease,transform .12s';
  D.tap = async (sel, after = 700) => {
    fg.isConnected || document.body.append(fg); const el = typeof sel === 'string' ? document.querySelector(sel) : sel(); if (!el) { errs.push('nicht gefunden: ' + sel); return; }
    const r = el.getBoundingClientRect(); fg.style.left = r.left + r.width / 2 + 'px'; fg.style.top = r.top + r.height / 2 + 'px'; await wait(460); fg.style.transform = 'scale(.78)'; await wait(110); fg.style.transform = ''; el.click(); await wait(after);
  };
  D.park = () => { fg.style.top = '115%'; };
  D.text = (t, root = document) => [...root.querySelectorAll('button,a,label')].filter((b) => b.getClientRects().length && b.innerText.trim().toLowerCase().includes(t.toLowerCase())).sort((a, b) => a.innerText.length - b.innerText.length)[0];
  D.scroll = async (dy, ms = 900) => { const s = document.querySelector('.scroll'), y0 = s.scrollTop, t0 = performance.now(); await new Promise((res) => { const f = (t) => { const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; s.scrollTop = y0 + dy * e; k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }); await wait(250); };
  // Alle Bereiche nacheinander in Ruhe zeigen und jeweils bis zum Ende scrollen
  D.tour = async () => {
    const tabs = () => { const a = document.querySelectorAll('[data-tab]'); return a.length ? a : document.querySelectorAll('nav button'); };
    for (let i = 0; i < tabs().length; i++) {
      await D.tap(() => tabs()[i], 1500); D.park();
      for (let k = 0; k < 4; k++) { const s = document.querySelector('.scroll'); if (!s || s.scrollTop + s.clientHeight >= s.scrollHeight - 8) break; await D.scroll(s.clientHeight * 0.75, 1100); await wait(900); }
    }
    await D.tap(() => tabs()[0], 2000); D.park();
  };
  D.go = (self, video, prep) => addEventListener('load', async () => {
    try {
      await D.until(D.ready); await prep?.();
      if (D.mode === 'selftest') { await D.report(await self()); return; }
      if (D.mode === 'review') { await wait(2500); await video(); await D.tour(); D.done = true; return; }
      if (D.mode === 'video') { await D.mark(true, '#ff00ff'); await wait(2500); D.mark(false); await video(); D.park(); await D.mark(true, '#00ff00'); D.done = true; }
    } catch (e) { errs.push(`${e?.message || e} ${e?.stack || ''}`); await D.report({ ok: false }); }
  });
})();
// ReiseLotse: Beispieldaten, Selbsttest der nativen Teile und Rundgang.
(function () {
  // Aufnahmen zeigen einen Tag im Mai, kurz vor der Reise.
  const Real = Date, shift = new Real(2026, 4, 12, 9, 41).getTime() - Real.now();
  window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
  const D = window.DEMO, wait = D.wait; D.ready = () => window.__gp && document.getElementById('app').children.length;
  const day = () => { const n = new Date(); return Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 86400000); };
  D.seed = () => {
    const G = __gp, T = day(), S = T + 3; localStorage.clear();
    const s = { selectedTripId: null, exchangeRates: G.state.exchangeRates, settings: { ...G.state.settings, onboardingDone: true, darkMode: false, colorWorld: 'ocean', remindersEnabled: false, pinHash: null } };
    for (const k of G.LISTS) s[k] = [];
    G.state = s;
    G.addTrip({ title: 'Kyoto im Herbst', destination: 'Kyoto', countryCode: 'JP', countryName: 'Japan', currencyCode: 'JPY', style: 'LONG_HAUL', startDateEpochDay: S + 160, endDateEpochDay: S + 172, travelersCount: 2, budgetEur: 4800 });
    const t = G.addTrip({ title: 'Ein paar Tage Lissabon', destination: 'Lissabon', countryCode: 'PT', countryName: 'Portugal', style: 'CITY', startDateEpochDay: S, endDateEpochDay: S + 4, travelersCount: 3, budgetEur: 1800 });
    s.travelers.filter((x) => x.tripId === t.id).forEach((x, i) => { x.name = ['Mia', 'Jonas', 'Leni'][i]; });
    const L = G.addLeg;
    L({ type: 'FLIGHT', title: 'Flug nach Lissabon', dateEpochDay: S, startTime: '09:15', endTime: '11:20', location: 'Frankfurt → Lissabon', bookingCode: 'RL84KP', gateOrPlatform: 'A22', seatOrRoom: '14A' });
    L({ type: 'HOTEL', title: 'Pension in der Baixa', dateEpochDay: S, startTime: '14:00', location: 'Rua da Prata 88', bookingCode: 'BX90421' });
    L({ type: 'RESTAURANT', title: 'Abendessen in der Alfama', dateEpochDay: S, startTime: '19:30', location: 'Largo do Chafariz' });
    L({ type: 'ACTIVITY', title: 'Mit der Tram 28 durch die Altstadt', dateEpochDay: S + 1, startTime: '09:00', location: 'Ab Martim Moniz' });
    L({ type: 'ACTIVITY', title: 'Torre de Belém', dateEpochDay: S + 1, startTime: '14:30', location: 'Belém', isConfirmed: false });
    L({ type: 'TRAIN', title: 'Ausflug nach Sintra', dateEpochDay: S + 2, startTime: '08:41', location: 'Rossio → Sintra' });
    L({ type: 'FLIGHT', title: 'Rückflug', dateEpochDay: S + 4, startTime: '16:40', endTime: '20:45', location: 'Lissabon → Frankfurt', bookingCode: 'RL84KP', seatOrRoom: '12C' });
    const E = (title, category, amountOriginal, paidBy, d, o = {}) => G.addExpense({ title, category, amountOriginal, paidBy, dateEpochDay: T - d, ...o });
    E('Flüge für drei', 'TRANSPORT', 486, 'Mia', 34); E('Pension, 4 Nächte', 'LODGING', 520, 'Jonas', 30); E('Lisboa Card', 'ACTIVITIES', 124.5, 'Leni', 6); E('Zug zum Flughafen', 'TRANSPORT', 41.4, 'Mia', 2); E('Reiseführer', 'SHOPPING', 18.9, 'Jonas', 9);
    G.addDoc({ docType: 'PASSPORT', title: 'Reisepass Mia', documentNumber: 'C01X00T47', holderName: 'Mia', expiryEpochDay: T + 1290 });
    G.addDoc({ docType: 'ID_CARD', title: 'Personalausweis Jonas', documentNumber: 'L0PX2K9V3', holderName: 'Jonas', expiryEpochDay: T + 22 });
    G.addDoc({ docType: 'INSURANCE', title: 'Auslandskrankenversicherung', documentNumber: 'KV-2026-8841', holderName: 'Alle', expiryEpochDay: T + 230 });
    s.packing.filter((p) => p.tripId === t.id).forEach((p, i) => { p.isPacked = i % 5 < 3; });
    s.checklist.filter((c) => c.tripId === t.id).forEach((c, i) => { c.dueEpochDay = c.dueEpochDay < T ? T : c.dueEpochDay; c.isDone = i < 7; });
    s.journal.push({ id: 'jn1', tripId: t.id, title: 'Alles gebucht', content: 'Leni will unbedingt Pastéis de Belém probieren, Jonas die Tram 28 fahren.', mood: 'Gut', dateEpochDay: T - 6 });
    G.set({ packFilter: 'ALL', packBag: 'ALL', query: '' }); G.state = s; G.go(0);
  };
  const LINES = ['BOARDING PASS', 'LH 1166 FRA -> LIS', 'GATE: A22 SEAT: 14A', 'PNR: RL84KP'];
  const draw = () => { const c = document.createElement('canvas'); c.width = 900; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 600); x.fillStyle = '#111'; x.font = '52px Helvetica, sans-serif'; LINES.forEach((l, i) => x.fillText(l, 60, 120 + i * 104)); return c.toDataURL('image/jpeg', 0.92).split(',')[1]; };
  D.go(async () => {
    const r = {}, G = __gp, P = Capacitor.Plugins.ReiseNative || Capacitor.registerPlugin('ReiseNative');
    r.features = await P.features(); const o = await P.recognize({ data: draw() }); r.text = o.text; r.ocr = /1166/.test(o.text) && /RL84KP/i.test(o.text);
    r.privacy = await P.setPrivacy({ on: true }).then(() => P.setPrivacy({ on: false })).then(() => true, (e) => String(e));
    D.seed(); G.go(2); await wait(300); const n = G.state.packing.filter((p) => p.isPacked).length; document.querySelector('.tick:not(.on)').click(); await wait(400); r.done = G.state.packing.filter((p) => p.isPacked).length !== n; document.querySelector('[data-undo]').click(); await wait(400); r.undo = G.state.packing.filter((p) => p.isPacked).length === n;
    const back = G.readPayload(await G.decryptBackupPayload(await G.encryptBackupPayload(G.backupPayload(G.state), 'geheim1'), 'geheim1')); r.backup = G.LISTS.every((k) => back[k].length === G.state[k].length);
    r.tabs = []; for (let t = 4; t >= 0; t--) { G.go(t); await wait(250); r.tabs.push(document.getElementById('content').innerText.length > 100); }
    r.ok = r.ocr && r.privacy === true && r.done && r.undo && r.backup && r.tabs.every(Boolean); return r;
  }, async () => {
    const tab = (i) => () => document.querySelectorAll('[data-tab]')[i], sub = (k, i) => `[data-sub="${k}:${i}"]`;
    await wait(1100); D.park(); await D.scroll(330, 1100); await wait(400); await D.tap('.list-item .tick', 1300); await D.scroll(-330, 400);
    await D.tap(tab(1), 1200); D.park(); await D.scroll(380, 1200); await wait(500);
    await D.tap(tab(2), 1100); D.park(); await D.scroll(300, 800); await D.tap('.list-item .tick', 700); await D.tap(() => document.querySelectorAll('.list-item .tick')[2], 900);
    await D.tap(tab(3), 1300); await D.tap(sub('money', 1), 1700); await D.tap(sub('money', 2), 1400); await D.tap(tab(4), 1500); await D.tap(tab(0), 1300);
  }, async () => { if (D.mode !== 'selftest') D.seed(); });
})();
