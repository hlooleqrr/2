/* FINO99 r42 — «احتساب التمويل العقاري فورًا»: smart bot + independent owner control center.
 * Uses only new RPCs f99re_owner / f99re_public and the independent engine F99RE42Engine.
 * Does not modify personal finance, debt buyout, codes, contracts, fees or payments. Banks/logos are read from the existing BANKS list (read-only).
 */
(function () {
  'use strict';
  if (window.F99RE42) return;
  const W = window, D = document, E = () => W.F99RE42Engine;
  const el = (t, c, x) => { const e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const btn = (p, t, fn, c) => { const b = el('button', 're42-btn' + (c ? ' ' + c : ''), t); b.type = 'button'; b.onclick = fn; if (p) p.append(b); return b; };
  const clone = o => JSON.parse(JSON.stringify(o));
  const stLbl65 = s => (s.from === s.to ? 'القسط في الشهر ' + s.from : 'القسط من الشهر ' + s.from + ' إلى الشهر ' + s.to) + (s.post ? ' (بعد التقاعد)' : ''); // r65: «القسط من الشهر 1 إلى الشهر 34» from the actual calculation
  const digits = s => String(s == null ? '' : s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٬,\s]/g, '').replace('٫', '.');
  const money = s => { const v = Number(digits(s)); return Number.isFinite(v) ? v : NaN; };
  const fmt = n => (E() ? E().r1(n) : Math.round(n)).toLocaleString('en-US');
  const pct = n => Number(n).toFixed(2) + '%';
  const fmt2 = n => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); // r48: halalas
  const monthsTxt = n => n === 1 ? 'شهر واحد' : n === 2 ? 'شهران' : (n >= 3 && n <= 10) ? n + ' أشهر' : n + ' شهرًا';
  const yearsTxt = n => n === 1 ? 'سنة واحدة' : n === 2 ? 'سنتان' : (n >= 3 && n <= 10) ? n + ' سنوات' : n + ' سنة';
  const durTxt = m => { const y = Math.floor(m / 12), r = m % 12; if (!y) return monthsTxt(r); if (!r) return yearsTxt(y); return yearsTxt(y) + ' و' + monthsTxt(r); };
  const gStr = g => g ? String(g.d).padStart(2, '0') + '/' + String(g.m).padStart(2, '0') + '/' + g.y : '';
  const first = d => String((d && d.name) || '').replace(/[<>`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) // r58: full (compound) name; // r51: the client's first name
  const tpl = (s, d) => String(s || '').replace(/\{name\}/g, first(d));
  // r78: red notice for the mortgage calculation — «تنويه مهم» + rates line (month only when every published rate is dated this Riyadh month and still valid).
  const N78_MAIN = 'تنويه مهم: الحسبة مبدئية وفق النسب المعلنة، والتمويل النهائي يخضع لشروط وسياسات جهة التمويل.', N78_FB = 'وفق آخر نسب مرجعية متاحة';
  const N78_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function rateLine78(list) {
    let t = ''; try { const o = {}; new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).forEach(x => { o[x.type] = x.value; }); t = o.year + '-' + o.month + '-' + o.day; } catch (e) { t = ''; }
    const L = Array.isArray(list) ? list : []; if (!/^\d{4}-\d{2}-\d{2}$/.test(t) || !L.length) return N78_FB; const ym = t.slice(0, 7);
    const ok = L.every(b => { const e = String((b && (b.effective_date || b.e)) || ''), v = String((b && (b.valid_until || b.v)) || ''); return e.slice(0, 7) === ym && e <= t && (!v || v >= t); });
    return ok ? 'النسب المرجعية المعلنة — ' + N78_M[Number(ym.slice(5)) - 1] + ' ' + ym.slice(0, 4) : N78_FB;
  }
  function css78() { if (D.getElementById('f99n78-css')) return; const s = el('style'); s.id = 'f99n78-css';
    s.textContent = '.f99n78{direction:rtl;box-sizing:border-box;max-width:100%;flex:0 0 auto;margin:6px 0 8px;padding:7px 10px;border-radius:10px;background:#fff4f4;color:#a3161f;border:1px solid #f0c9cc;border-inline-start:4px solid #c62832;font-size:12.5px;line-height:1.6;overflow:hidden;text-align:right}.re42-sheet>.f99n78{margin:6px 10px 4px}.f99n78-w{overflow:hidden;white-space:nowrap}.f99n78-t{display:inline-block;font-weight:800}.f99n78.wrap .f99n78-w{white-space:normal}.f99n78.wrap .f99n78-t{display:inline}.f99n78-s{display:block;margin-top:1px;font-size:11px;font-weight:700;color:#8a2a31}';
    (D.head || D.documentElement).append(s); }
  function notice78(host, before, list) {
    if (!host) return null; css78(); const n = el('div', 'f99n78'); n.setAttribute('role', 'note'); const w = el('div', 'f99n78-w'), t = el('span', 'f99n78-t', N78_MAIN); w.append(t); n.append(w, el('span', 'f99n78-s', rateLine78(list)));
    if (before && before.parentNode === host) host.insertBefore(n, before); else host.append(n);
    const wrap = () => n.classList.add('wrap'); const RM = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (RM || typeof t.animate !== 'function') { wrap(); return n; } // reduced motion: wrapped text, no movement
    requestAnimationFrame(() => requestAnimationFrame(() => { if (!n.isConnected) return; const cw = w.clientWidth, ov = Math.ceil(t.scrollWidth - cw); if (!(cw > 0)) { wrap(); return; } if (ov <= 2) return; // fits: no motion
      try { const a = t.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + ov + 'px)' }], { duration: Math.min(7000, Math.max(2500, ov * 14)), delay: 900, iterations: 2, direction: 'alternate', easing: 'ease-in-out' }); a.onfinish = wrap; a.oncancel = wrap; } catch (e) { wrap(); } })); // once (there and back), then two lines; never continuous
    return n;
  }
  W.F99R78Notice = (host, before, list) => { try { return notice78(host, before, list); } catch (e) { return null; } };
  const R66_CAR_WARN = 'تنبيه يا {name}: الدفعة الأخيرة للسيارة قد تختلف طريقة احتسابها من بنك لآخر، وقد تترتب عليها أرباح أو تكاليف إضافية عند إعادة جدولتها. لذلك حسبة التمويل العقاري مبدئية وقد تختلف عن موافقة البنك النهائية.';
  const R66_CARD_WARN = 'يا {name}، بعض جهات التمويل قد تطلب إغلاق البطاقة الائتمانية قبل إكمال التمويل العقاري، ويختلف ذلك حسب سياسة البنك.';
  const R66_CC = ['name', 'sector', 'employer', 'rank', 'birth', 'appoint', 'basic', 'net', 'pension', 'obligations', 'stages']; /* r66: client details fields (owner toggles, shown by default) */
  /* r73: follow-up fee discount offer (mortgage package only; independent of cfg.follow_fee; owner-editable in «أتعاب المتابعة») */
  const FO_DEF = { enabled: true, pct: 2.5, disc: 0.25, wa: '0506214458', checking: 'جارٍ التحقق من خصم المتابعة المتاح لك…', title: '🎉 مبروك يا {name}!', sub: 'حصلت على خصم {disc}% من أتعاب المتابعة!',
    body: 'اختصر مشاويرك، وخلّنا نتابع طلبك مع جهة التمويل اللي تختارها، بأسرع وقت ممكن وبدون تعقيدات.', slogan: 'نحسب بدقة وننجزك مع الأفضل',
    tax_note: 'أي رسوم أو ضرائب إضافية مطبقة -إن وُجدت- توضَّح لك قبل التزامك بالأتعاب. فتح واتساب لا يعني توقيع عقد المتابعة.',
    msg_intro: 'السلام عليكم ورحمة الله وبركاته،\n\nأنا {name}، أجريت حسبة مبدئية عبر منصة FINO99، وأرغب بمتابعة طلب التمويل لدى {bank} عن طريقكم.',
    msg_ack: 'وأعلم أنكم لستم جهة تمويلية ولا تمثلون أي جهة تمويلية، وأن دوركم يقتصر على متابعة طلب التمويل والتنسيق وفق الاتفاق، وأن الموافقة النهائية تخضع لجهة التمويل. وأرغب في استكمال إجراءات المتابعة ومعرفة المستندات المطلوبة.',
    valid: 'خصم المتابعة {after_pct}% متاح لك لمدة 10 أيام من تاريخ إصدار العرض.' };
  const r73css = () => { if (D.getElementById('re73-css')) return; const st = D.createElement('style'); st.id = 're73-css'; st.textContent = '.re73-spin{display:flex;flex-direction:column;align-items:center;gap:12px;padding:26px 8px;text-align:center}.re73-ring{width:48px;height:48px;border-radius:50%;border:4px solid #dbe4f3;border-top-color:var(--p,#1d4ed8);animation:re73r .75s linear infinite}@keyframes re73r{to{transform:rotate(360deg)}}.re73-card{text-align:center;padding:4px 2px;animation:re73in .35s ease-out}@keyframes re73in{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}.re73-card h3{margin:2px 0 6px;font-size:21px;color:var(--k,#0f1f3d)}.re73-big{font-size:17px;font-weight:800;color:var(--ok,#047857);margin:0 0 10px}.re73-card p{line-height:1.75;margin:6px 0}.re73-slo{font-weight:800;color:var(--p,#1d4ed8)}.re73-hl{background:#ecfdf5;border-radius:10px;padding:4px 8px}.re73-stars{display:flex;justify-content:center;gap:6px;direction:ltr;margin:8px 0}.re73-stars button{font-size:32px;line-height:1;background:none;border:0;color:#cbd5e1;cursor:pointer;padding:2px 4px}.re73-stars button.on{color:#f59e0b}.re73-ta{width:100%;box-sizing:border-box;min-height:64px;border:1px solid var(--l,#e2e8f2);border-radius:12px;padding:10px;font:inherit;margin-top:6px}.re73-ok{color:var(--ok,#047857);font-weight:700;text-align:center}.re73-vl{font-weight:800;color:var(--ok,#047857);background:#ecfdf5;border-radius:10px;padding:6px 8px}.re73-ex{font-size:13px;color:#475569}'; D.head.append(st); };
  const r66cc = cfg => { const C = ((cfg || {}).r66 || {}).client || {}, F = C.fields || {}, f = {}; R66_CC.forEach(k => { f[k] = F[k] !== false; }); return { screen: C.screen !== false, image: C.image !== false, f }; };
  const r66closed = d => { const s = new Set(((d && d.close) || []).map(c => c.i)); ((d && d.obligations) || []).forEach((o, i) => { if (o.dec === 'close') s.add(i); }); return s; };
  const r66obl = (o, cl) => { let t = o.type === 'card' ? o.label + ' — التزام شهري تقديري ' + fmt2(o.amount) + ' ريال' + (o.limit ? ' (' + o.pct + '% من الحد ' + fmt(o.limit) + ' ريال)' : '') + ' — مستمر' : o.label + ' — قسط ' + fmt2(o.amount) + ' ريال — متبقي ' + monthsTxt(Number(o.months));
    if (Number(o.final) > 0) { const n = Number(o.months), fm = Math.max(1, Math.floor(Number(o.final_months) || 24)); t += ' — دفعة أخيرة ' + fmt(o.final) + ' ريال: ' + fmt2(o.final / fm) + ' ريال شهريًا من الشهر ' + (n + 1) + ' إلى الشهر ' + (n + fm) + ' (تقديري)'; }
    return t + (cl ? ' — بيُقفل قبل التمويل (حسبة مشروطة)' : ''); };
  const r66rows = (d, cfg, pr, f) => { const out = []; const rk = ((cfg.military || {}).ranks || []).find(r => r.key === d.rank); const sc = (cfg.sectors || []).find(s => s.key === d.sector); const H = g => { try { return gStr(E().toHijri(g)) + 'هـ'; } catch (e) { return gStr(g) + 'م'; } };
    if (f.name && d.name) out.push(['الاسم', d.name]); if (f.sector && d.sector) out.push(['القطاع', sc ? sc.label : d.sector]); const em = d.mil_entity || d.employer; if (f.employer && em && em !== '-') out.push(['جهة العمل', em]);
    if (f.rank && rk && d.sector === 'military') out.push(['الرتبة العسكرية', rk.name]); if (f.birth && d.birth) out.push(['تاريخ الميلاد', H(d.birth)]); if (f.appoint && d.appoint) out.push(['تاريخ التعيين', H(d.appoint)]);
    if (f.basic && Number(d.basic) > 0) out.push(['الراتب الأساسي', fmt(d.basic) + ' ريال']); if (f.net && Number(d.net) > 0) out.push(['الراتب الصافي', fmt(d.net) + ' ريال']);
    if (f.pension && pr && pr.pension != null && pr.R > 0) out.push(['المعاش المتوقع', fmt2(pr.pension) + ' ريال']); return out; };
  const ERR = { BIRTH_INVALID: 'تاريخ الميلاد غير صحيح', AGE_OUT_OF_RANGE: 'العمر خارج النطاق المسموح للتمويل', NET_REQUIRED: 'أدخل الراتب الصافي', RANK_REQUIRED: 'اختر الرتبة',
    RANK_AGE_MISSING: 'سن التقاعد لهذه الرتبة غير محدد في الإعدادات', APPOINT_INVALID: 'تاريخ التعيين غير صحيح', BASIC_REQUIRED: 'أدخل الراتب الأساسي', EXCL_INVALID: 'المدة غير المحتسبة أكبر من مدة خدمتك' };
  // r54: «تحويل المديونية العقارية» texts (owner may override in cfg.transfer.texts)
  const TRT = { greeting: 'أهلًا بك في حاسبة تحويل المديونية العقارية من FINO99. بنسألك أسئلة قصيرة، ونعرض لك عروض جهات التمويل اللي تستقبل تحويل التمويل العقاري.', results_title: 'نتائج تحويل تمويلك العقاري يا {name}',
    duration_title: 'مدة التمويل الجديد لك يا {name}', share_intro: 'ملخص حسبة تحويل مديونيتي العقارية المبدئية من FINO99', no_banks: 'ما فيه بنك مفعّل يستقبل تحويل تمويلك العقاري بحالتك حاليًا.' };
  // r54: personal debt-transfer rate of a bank (read-only from the personal calculator's RATES table, by net salary band) — base for personal buyout / new personal
  function personalBase(id, inp) { try { const key = id === 'SNB' ? (inp.sector === 'military' ? 'SNB_MIL' : 'SNB_CIV') : id; const t = (typeof RATES !== 'undefined' && RATES) ? RATES[key] : null;
    if (!Array.isArray(t) || typeof findRate !== 'function') return NaN; const r = Number(findRate(Number(inp.net) || 0, t)); return r > 0 ? (W.F99SourceGate107 ? W.F99SourceGate107.personalFallback(id, inp, t, r) : r) : NaN; } catch (e) { if(e.code && e.code.startsWith('SOURCE_GATE_'))throw e; return NaN; } }
  // ---------- platform access (read-only use of existing globals) ----------
  function isOwner() { try { return !!(typeof activeAccess !== 'undefined' && activeAccess && activeAccess.record && activeAccess.record.owner && typeof finoCentralAdminToken !== 'undefined' && finoCentralAdminToken); } catch (e) { return false; } }
  async function call65(a, d) { // r65: package stock / quota application (owner session only)
    if (typeof finoCentralAdminCall !== 'function') throw Error('اتصال المركزية غير متاح');
    const r = await finoCentralAdminCall('f99r65_owner', { p_action: a, p_data: d || {} }); if (!r || !r.ok) throw Error((r && r.reason) || 'تعذر الاتصال بالمركزية');
    if (r.data && r.data.ok === false) throw Error(r.data.reason || 'رفض الطلب'); return r.data; }
  async function ownerCall(action, data) {
    const f99r107OwnerFence = W.F99ReviewNative107?.ownerFence();
    if (typeof finoCentralAdminCall !== 'function') throw Error('اتصال المركزية غير متاح');
    const r = await finoCentralAdminCall('f99re_owner', { p_action: action, p_data: data || {} });
    if (!r || !r.ok) throw Error((r && r.reason) || 'تعذر الاتصال بالمركزية');
    if (r.data && r.data.ok === false) throw Error(r.data.reason || 'رفض الطلب');
    if (['save','rollback'].includes(action)) W.F99ReviewNative107?.confirmedSave(f99r107OwnerFence, r.data?.revision);
    return r.data;
  }
  let pubCache = null, pubAt = 0;
  async function pub() {
    if (pubCache && Date.now() - pubAt < 60000) return pubCache;
    if (typeof finoRpc !== 'function') return null;
    const r = await finoRpc('f99re_public', {}, 12000); if (!r || !r.ok) return null; let d = r.data;
    // r48c: owner trial code — the bot opens for that code's own session only; public visibility is unchanged.
    if (d && d.enabled && !d.visible && !isOwner()) { try { const e = typeof finoCentralRestoreEntry === 'function' ? finoCentralRestoreEntry() : null;
      if (e && e.entryToken) { const t = await finoRpc('f99r65_client_public', { p_entry_token: e.entryToken, p_device_id: e.deviceId || (typeof finoCentralDeviceId === 'function' ? finoCentralDeviceId() : '') }, 12000); if (t && t.ok && t.data && t.data.visible) d = t.data; } } catch (x) {} }
    pubCache = d; pubAt = Date.now(); return pubCache;
  }
  const mortgageCompanyLogo = Object.freeze({DAR_TAMLEEK:'./assets/mortgage-dar-altamleek.png',BIDAYA:'./assets/mortgage-bidaya.png',MASAR_GROWTH:'./assets/mortgage-masar.png'});
  function bankLogo(id) { if (Object.hasOwn(mortgageCompanyLogo,id)) return mortgageCompanyLogo[id]; try { if (typeof BANKS !== 'undefined') { const b = BANKS.find(x => x.id === id); if (b && b.logo) return b.logo; } } catch (e) {} return ''; }
  function logoBox(b) {
    const box = el('span', 're42-logo'); const src = !b.test && bankLogo(b.id);
    if (src) { const i = el('img'); i.src = src; i.alt = 'شعار ' + b.name; i.loading = 'lazy'; box.append(i); } else box.append(el('b', '', b.test ? 'اختبار' : (b.name || '?').slice(0, 2)));
    return box;
  }
  // ---------- overlay ----------
  function sheet(title, cls) {
    const ov = el('div', 're42-ov' + (cls ? ' ' + cls : '')); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.dir = 'rtl';
    const box = el('div', 're42-sheet'); const head = el('div', 're42-head'); head.append(el('b', '', title));
    const x = btn(head, '✕', () => ov.remove(), 're42-x'); x.setAttribute('aria-label', 'إغلاق');
    const body = el('div', 're42-body'); box.append(head, body); ov.append(box); D.body.append(ov); return { ov, box, body, head };
  }
  // ---------- r50: result image — same values as the screen; sensitive client data hidden by default; official FINO99 icon; optional QR ----------
  // r51: owner colours for the mortgage package only (defaults = the debt-transfer results palette); applied as CSS variables on the bot overlay
  const THEME_DEF = { navy: '#073b67', blue: '#0a5187', green: '#0b7a3e', bg: '#f2f6fa', card: '#ffffff', text: '#16324a', chip_bg: '#eaf2f9', chip_text: '#073b67' };
  const okCol = v => /^#[0-9a-f]{6}$/i.test(String(v || ''));
  function applyTheme(node, th) { const t = Object.assign({}, THEME_DEF); Object.keys(th || {}).forEach(k => { if (okCol(th[k])) t[k] = th[k]; });
    [['--nv', t.navy], ['--p', t.blue], ['--ok', t.green], ['--bg', t.bg], ['--card', t.card], ['--k', t.text], ['--cb', t.chip_bg], ['--ct', t.chip_text]].forEach(([k, v]) => node.style.setProperty(k, v)); return t; }
  const DESIGN_DEF = { name: false, rank: false, employer: false, birth: false, appoint: false, salary: false, retirement: false, salary_bank: false, bank_name: true, rates: true, contact: true, qr: true };
  const loadImg = src => new Promise(res => { if (!src) return res(null); const i = new Image(); if (/^https?:/i.test(src) && !src.startsWith(location.origin)) i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; setTimeout(() => res(null), 4000); });
  let qrP = null; const loadQR = () => qrP || (qrP = new Promise(res => { if (W.qrcode) return res(W.qrcode); const sc = D.createElement('script'); sc.src = './vendor/qrcode-gen-1.4.4.js'; sc.onload = () => res(W.qrcode || null); sc.onerror = () => { qrP = null; res(null); }; D.head.append(sc); setTimeout(() => res(W.qrcode || null), 5000); }));
  function chipsFor(b, d, cfg) { const pr = (cfg.properties || []).find(p => p.key === (d.property || 'ready')); const sa = b.sup || {}; const out = [pr ? pr.label : 'وحدة جاهزة'];
    out.push(d.supported ? 'مدعوم سكنيًا' : 'غير مدعوم'); if (d.supported && (sa.key === 'monthly' ? sa.monthly > 0 : (sa.upfront > 0 && sa.upfrontCounted))) out.push(sa.key === 'monthly' ? 'دعم شهري' : 'دعم مقدم'); // r58 if (b.etz) out.push('اعتزاز');
    out.push(b.months + ' شهرًا (' + durTxt(b.months) + ')'); out.push(b.plan === 'fixed' ? 'قسط ثابت' : 'قسط متغير'); return out; } // r55
  function supportKV(b, d) { const sa = b.sup || {}; const out = [];
    if (d.supported && sa.key === 'upfront') out.push(['الدعم المقدم', sa.upfront > 0 ? fmt(sa.upfront) + ' ريال' + (sa.upfrontCounted ? '' : ' (غير مجموع مع اعتزاز)') : 'حسب أهليتك — غير مضاف للحسبة']);
    if (sa.monthly > 0) out.push(['الدعم الشهري', fmt(sa.monthly) + ' ريال' + (sa.monthlyMonths > 0 ? ' لمدة ' + sa.monthlyMonths + ' شهرًا' : '')]);
    if (b.etz) out.push(['قرض اعتزاز الحسن (دفعة مقدمة)', fmt(b.etz.amount) + ' ريال']);
    if (b.propertyValueR > b.amountR) out.push(['قيمة الشراء التقديرية (التمويل + ' + [sa.upfrontCounted && sa.upfront > 0 ? 'الدعم' : '', b.etz ? 'اعتزاز' : ''].filter(Boolean).join(' + ') + ')', fmt(b.propertyValueR) + ' ريال']);
    return out; }
  const wa85 = c => { const F = Object.assign({}, FO_DEF, (c && c.follow_offer) || {}); const n0 = v => { let n = digits(v).replace(/\D/g, ''); if (/^05\d{8}$/.test(n)) n = '966' + n.slice(1); else if (/^5\d{8}$/.test(n)) n = '966' + n; else if (/^00966/.test(n)) n = n.slice(2); return /^9665\d{8}$/.test(n) ? n : ''; };
    return n0(F.wa) || n0(((c && c.contact) || {}).whatsapp); }; // r85: official business WhatsApp saved in the platform settings (same source as the follow-up WhatsApp message)
  const ORD87 = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة']; // r87
  const fmt87 = n => { const v = Number(n) || 0; return Math.abs(v - Math.round(v)) < 0.005 ? Math.round(v).toLocaleString('en-US') : fmt2(v); }; // r87: 1,487 ريال / 746.26 ريال
  const stL87 = s => (s.from === s.to ? 'القسط العقاري في الشهر ' + s.from : 'القسط العقاري من الشهر ' + s.from + ' إلى ' + s.to) + (s.post ? ' (بعد التقاعد)' : '');
/* CARDS-BRIDGE-701: ready-unit display only */
  const items701=["دراسة ومقارنة العروض التمويلية للوصول إلى أفضل نسبة متاحة لك.", "دراسة إمكانية تقليل مدة التمويل وتوفير الأرباح.", "دراسة وتوزيع الأقساط بما يتناسب مع التزاماتك وقدرتك المالية.", "بحث الحلول المتاحة لمن تُطلب منه دفعة أولى.", "دراسة إمكانية التمويل بدون تحويل الراتب لدى الجهات التمويلية التي توفر ذلك، إذا كان الخيار أفضل لك.", "توضيح جميع المستندات والمتطلبات اللازمة لاستكمال طلب التمويل.", "الإجابة عن استفساراتك المتعلقة بالتمويل والعقار.", "مساعدتك في معرفة مدى مطابقة العقار لشروط جهة التمويل ومتطلبات الدعم السكني.", "توضيح المدة المتوقعة لإنجاز التمويل لدى الجهات التمويلية بناءً على خبرتنا وتجاربنا السابقة.", "معرفة أبرز أسباب تأخر طلبات التمويل والعمل على تفاديها مسبقًا.", "متابعة إجراءات طلب التمويل والتنسيق مع الأطراف المعنية.", "التنسيق لتسريع إجراءات التقييم العقاري، حسب استطاعتنا.", "التواصل مع مالك العقار عند رغبتك، والتفاوض لتخفيض السعر المعروض لك، حسب الإمكانية."];
  const titles804=["أفضل العروض التمويلية", "تقليل مدة التمويل وتوفير الأرباح", "أقساط تناسبك", "حلول الدفعة الأولى", "التمويل بدون تحويل الراتب", "المستندات والمتطلبات", "الإجابة عن استفساراتك", "مطابقة العقار", "المدة المتوقعة للإنجاز", "تفادي تأخير طلبك", "متابعة إجراءات تمويلك", "تسريع التقييم العقاري", "التفاوض على سعر العقار"];
  function benefits701(offer){
    const saved=offer?.readyBenefits701;
    const rows=Array.isArray(saved)?saved:items701.map(text=>({text}));
    return rows.filter(r=>r&&typeof r.text==='string').map(r=>({title:typeof r.title==='string'?r.title:(titles804[items701.indexOf(r.text)]||''),text:r.text,visible:r.visible!==false}));
  }
  function list701(parent,offer){
    const visible=benefits701(offer).filter(r=>r.visible&&r.text.trim());if(!visible.length)return;
    const group=el('section','hq701-benefits'),ul=el('ul');
    group.style.cssText='margin:14px clamp(14px,4.2vw,21px) 0;text-align:right;color:#102f4c;direction:rtl';
    const heading=el('h3','','مميزات متابعة تمويلك معنا');
    heading.style.cssText='margin:0 0 10px;display:flex;align-items:center;justify-content:center;gap:10px;text-align:center;color:#102f4c;font-size:clamp(16px,4.5vw,18px);font-weight:850;line-height:1.55';
    const dash=el('span');dash.style.cssText='height:2px;flex:1;max-width:30px;background:#d5ad55;border-radius:2px';heading.prepend(dash);heading.append(dash.cloneNode());
    ul.style.cssText='list-style:none;padding:0;margin:0;display:grid;gap:10px';
    for(const item of visible){
      const li=el('li'),check=el('span','','✓'),body=el('div');
      li.style.cssText='display:grid;grid-template-columns:22px minmax(0,1fr);gap:9px;align-items:start;margin:0;padding:0;text-align:right;overflow-wrap:anywhere';
      check.setAttribute('aria-hidden','true');check.style.cssText='display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#e0f5eb;color:#08754c;font:800 15px/1 system-ui,sans-serif';
      if(item.title.trim()){
        const title=el('strong','hq804-title',item.title);title.style.cssText='display:block;font-size:14.5px;font-weight:800;line-height:1.55;color:#102f4c;white-space:pre-wrap';body.append(title);
      }
      const desc=el('span','hq804-desc',item.text);desc.style.cssText='display:block;font-size:13.5px;line-height:1.6;font-weight:500;color:#455f76;white-space:pre-wrap';body.append(desc);li.append(check,body);ul.append(li);
    }
    group.append(heading,ul);parent.append(group);
  }
  function expiry804(tm,parts){
    const icon=(size,timer)=>{
      const svg=D.createElementNS('http://www.w3.org/2000/svg','svg');
      for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:size,height:size,fill:'none',stroke:'#926513','stroke-width':1.9,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
      const shape=D.createElementNS(svg.namespaceURI,'path');shape.setAttribute('d',timer?'M9 2h6m-3 0v3m6.2 2.6 1.6-1.7M20.5 13.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0M12 13.5l3-4':'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 6.5V12l3.5 2');svg.append(shape);return svg;
    };
    tm.style.cssText='background:#fff9e9;border:1px solid #e8ce91;padding:10px 9px;gap:0;margin-top:14px;text-align:center';
    const heading=el('b','','عرض خاص لفترة محدودة'),caption=el('small','','ينتهي عرض الخصم في'),date=el('strong','hq804-date',parts[1].trim()),clock=el('span','hq804-clock',parts[2].trim()+' بتوقيت السعودية');
    const line='display:flex;align-items:center;justify-content:center;gap:6px;';
    heading.style.cssText=line+'color:#77510b;font-weight:850;font-size:16px;line-height:1.55';heading.prepend(icon(21,true));
    caption.style.cssText='font-weight:500;font-size:13px;line-height:1.6;color:#725727';date.style.cssText='color:#102f4c;font-size:17px;font-weight:850;line-height:1.5';
    clock.style.cssText=line+'font-size:13px;line-height:1.6;font-weight:650;color:#634914';clock.prepend(icon(15,false));tm.append(heading,caption,date,clock);
  }
  const note701='هقوة منصة للحلول التمويلية الذكية وليست جهة تمويلية. النتائج تقديرية وتخضع لسياسات جهات التمويل.';
  function periods701(b){
    const schedule=[];
    for(const period of (b.table?.length?b.table:b.stages)){
      const pay=period.pay??period.raw??period.amount,last=schedule.at(-1);
      if(last&&last.to+1===period.from&&last.post===period.post&&fmt2(last.pay)===fmt2(pay))last.to=period.to;
      else schedule.push({from:period.from,to:period.to,pay,post:period.post});
    }
    return schedule;
  }
  async function compact701(X){
  const stLbl65 = (s, sector) => (s.from === s.to ? 'القسط في الشهر ' + s.from : 'القسط من الشهر ' + s.from + ' إلى الشهر ' + s.to) + (s.post && sector !== 'retired' ? ' (بعد التقاعد)' : ''); // r65: «القسط من الشهر 1 إلى الشهر 34» from the actual calculation
    const b=X.only[0],d=X.data,cfg=X.cfg,sa=b.sup||{},fees=b.fees||{},military=d.sector==='military';
    const money=n=>fmt(n)+' ريال',exact=n=>fmt2(n)+' ريال',date=v=>v?.y&&v.m&&v.d?gStr(v)+'م':'';
    const title='حسبة تمويل عقاري مبدئية',prepared=date(X.R?.profile?.today);
    const name=first(d),birth=r66rows(d,cfg,null,{birth:true})[0]?.[1],sector=cfg.sectors?.find(s=>s.key===d.sector)?.label;
    const salary=d.net>0?fmt87(d.net)+' ريال':'',product=cfg.properties?.find(p=>p.key===d.property)?.label;
    const rank=military?cfg.military?.ranks?.find(r=>r.key===d.rank)?.name:'',appointed=military?r66rows(d,cfg,null,{appoint:true})[0]?.[1]:'';
    const up=sa.upfrontCounted&&sa.upfront>0?sa.upfront:0,ez=b.etz?.amount>0?b.etz.amount:0;
    const support=[d.supported===true?'مدعوم سكنيًا':d.supported===false?'غير مدعوم سكنيًا':'',ez?'اعتزاز':''].filter(Boolean).join(' + ');
    const closed=X.cardObligations?new Set():r66closed(d),obligations=[];
    (X.cardObligations||d.obligations||[]).forEach((o,i)=>{
      if(!(o.amount>0))return;
      const term=o.type==='card'?'مستمر':o.months>0?'متبقي '+monthsTxt(Number(o.months)):'';
      obligations.push([o.label,o.type==='card'?'تقديري '+exact(o.amount):fmt87(o.amount)+' ريال',term,o.final>0?'الدفعة الأخيرة '+money(o.final):'',closed.has(i)?'يُقفل قبل التمويل':''].filter(Boolean).join(' — '));
    });
    const total=money(b.propertyValueR),principal=money(b.amount),profit=money(b.profit),due=money(b.totalDue),rate=pct(b.rate),months=b.months+' شهرًا';
    const admin=fees.fee>0?exact(fees.total):fees.mode==='exempt'?'معفاة':fees.fee===0?'لا توجد':'';
    const ep=ez?(sa.etizaz||{...b.etz,firstPay:b.etz.start,lastPay:b.etz.end}):null;
    const rows=periods701(b).map(p=>[stLbl65(p,d.sector),exact(p.pay)]);
    const [platform,services,logo,bank]=await Promise.all([loadImg('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAARgAAAEYCAAAAACi5bZQAAADQ0lEQVR42u3dy46jMBAFUNya//9lz7YXY9XDJBrM8a4TIOiorL7CD8a8tH+1HwRgwIABAwYMGDBgwIDRwIABAwYMGDBgwIABo/1uf1ZfjOYFZ/L86Li5uJ8Z/N29XxWjK4EBAwYMmHNyTPR/Pso9MzhuFK+7yi933a+K0ZXAgAEDBsx5OSb6vz+T583FeVH+mcXr7t6vigEDBgwYMGDOyzHdlh0/GkE+GSpGVwIDBgwYMNqXc8yqjWLeWeUfFaMrgQEDBgwYOeZTuSE7P7c67+WueTIqBgwYMGDAgDk3x3THc7L5ZfUcpjq/d/d+VQwYMGDAgAFzTo65a9xmNK9XXZc9VYyuBAYMGDBg3tZGdr3PTH6eHf+5ex7MuPl4FQMGDBgwYMCck2OuZH6p5pyr+P3VPC57vooBAwYMGDBgHtPCcaXsvrnR59V5utn8Ut0nxv4xuhIYMGDAgDmmjbvHbbrzYbLPcbrjV9UcpWLAgAEDBgyY/76F71fKjgNl58FUv18dl80nU8XoSmDAgAED5nU5ZpUfVnkjGsfJ5pAr+XtX8fdUjK4EBgwYMGDel2NW+SD7XCV6v1J0/hXkn+5zGu+J1JXAgAEDBsx7cszu/rnZHBHlk7vuV8WAAQMGDBgwj2/tdddR664rqu77+6l5xyoGDBgwYMCAOSfHVNc1rfLK+NL1dvOPigEDBgwYMGDOyTFXkBeifLA7rpRt1l3rSmDAgAEDRo7JrpeuzvddfT6Lv9vNP/bB05XAgAEDBsz7ckw2L3Tn+941TzjbjCvpSmDAgAED5vGt/b7r6vsEsjlodX51nVR3fo+KAQMGDBgwYJ6fY3bnp2T3d4nWV2fHlXbXWasYMGDAgAED5pwccxVzQfX92HfvH5N9XpPNOyoGDBgwYMCAeX6OiXJEdn1S93eqz2+i+8jOy1ExYMCAAQMGzDk5ZrdF65uy+99V1z9185WKAQMGDBgwYN6bY6rPT6rjV7vrmzyP0ZXAgAEDBsx7ckx3fKi6n272vZLZXJTdz0bF6EpgwIABA+a8HLO7T8un94fp7qdnXElXAgMGDBgwj29jMlAxYMCAAQMGDBgwYMBoYMCAAQMGDBgwYMCA0cDE7S817sBHuOj+jQAAAABJRU5ErkJggg=='),loadImg(W.F99V50PersonalServicesQR),loadImg(new URL('./assets/haqwah-display.png',D.baseURI).href),loadImg(!b.test&&bankLogo(b.id))]);
    if(!platform||!services||!logo)throw Error('CARD_ASSET_UNAVAILABLE');
    const cv=D.createElement('canvas'),ctx=cv.getContext('2d'),family=getComputedStyle(D.body).fontFamily||'sans-serif';
    if(D.fonts)await D.fonts.ready;
    const navy='#122d43',green='#07614c',red='#932a36',gold='#845800',slate='#40576a',pale='#f3f6f7',white='#fff';
    const font=(size,weight)=>{ctx.font=weight+' '+size+'px '+family;};
    const lines=(value,size,weight,width)=>{
      font(size,weight);const out=[];let s='';
      for(const w of String(value).trim().split(/\s+/)){
        const z=s?s+' '+w:w;if(s&&ctx.measureText(z).width>width){out.push(s);s=w;}else s=z;
      }
      if(s)out.push(s);return out;
    };
    const limits=r66cc(cfg),vis=limits.image?limits.f:Object.assign({},DESIGN_DEF,cfg.card_design||{});
    const personal=[['الاسم',vis.name&&name],['القطاع',vis.sector!==false&&sector],['تاريخ الميلاد',vis.birth&&birth],['الراتب الصافي',(limits.image?vis.net:vis.salary)&&salary],['الرتبة',vis.rank&&rank],['تاريخ التعيين',vis.appoint&&appointed],['نوع المنتج',product],['الدعم',support]].filter(r=>r[1]);
    const info=[];
    for(let i=0;i<personal.length;i+=2){const pair=personal.slice(i,i+2).map(([k,v])=>[k,lines(v,28,750,306)]);info.push([pair,Math.max(...pair.map(p=>p[1].length))*42+6]);}
    const debts=(vis.obligations!==false?obligations:[]).map(s=>lines(s,28,700,944));
    const items=[];
    const pair=(k,v,color=navy,sz=32,fill=white)=>{if(!v)return;const names=lines(k,sz,700,640),vals=lines(v,sz+1,850,310),lh=Math.ceil(sz*1.4);items.push({names,vals,sz,lh,h:Math.max(names.length,vals.length)*lh+14,color,fill});};
    pair('مبلغ التمويل العقاري من جهة التمويل',principal,green);
    if(up)pair('الدعم السكني المقدم',money(up),green);
    if(ep){
      pair('قرض اعتزاز الحسن',money(ez),green);
      if(ep.inst>0)pair('قسط اعتزاز الشهري',exact(ep.inst),gold,29);
      if(ep.firstPay&&ep.lastPay)pair('سداد اعتزاز من الشهر '+Math.max(1,ep.firstPay)+' إلى '+ep.lastPay,ep.months?monthsTxt(ep.months):'',navy,29);
      if(ep.grace>0)pair('فترة السماح',monthsTxt(ep.grace),navy,29);
      if(ep.last>0&&Math.abs(ep.last-ep.inst)>=.005)pair('قسط اعتزاز الأخير',exact(ep.last),gold,29);
    }
    items.push({plan:true,h:70});
    rows.forEach(([k,v],i)=>pair(k,v,gold,34,i%2?pale:white));
    items.push({terms:true,h:82});
    pair('أرباح جهة التمويل',profit,red);pair('الرسوم الإدارية شاملة الضريبة',admin,red);pair('إجمالي السداد',due,navy,34,pale);
    const bankLines=lines(b.name,42,850,bank?783:950),bankH=Math.max(112,bankLines.length*59+24);
    const disclosure=lines(note701,26,600,984),cta=lines('في حال رغبتك في متابعة إجراءات تمويلك عن طريقنا، أرسل لنا هذه الحسبة عبر الواتساب.',34,750,970);
    const infoH=info.reduce((n,p)=>n+p[1],0)+24+(debts.length?debts.reduce((n,p)=>n+p.length*42,0)+54:0);
    const H=196+20+infoH+bankH+161+items.reduce((n,r)=>n+r.h,0)+disclosure.length*39+(prepared?40:0)+28+cta.length*49+592;
    cv.width=1080;cv.height=H;ctx.direction='rtl';ctx.textBaseline='middle';
    const rect=(x,y,w,h,fill,r=0)=>{ctx.fillStyle=fill;ctx.beginPath();if(r&&ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();};
    const label=(t,x,y,size,weight,color,align='right',max=980)=>{font(size,weight);ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y,max);};
    const fit=(img,x,y,w,h)=>{const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);};
    rect(0,0,1080,H,white);rect(0,0,1080,196,navy);rect(0,192,1080,4,'#d3af65');fit(logo,920,28,136,136);
    label('على هقوتك وأكثر',892,62,42,800,'#f7df9e');label(title,892,130,44,800,white);
    let y=216;rect(32,y,1016,infoH,pale,21);y+=12;
    for(const [cols,h] of info){cols.forEach(([key,vals],i)=>{const x=1023-i*494;label(key,x,y+23,27,650,slate,'right',159);vals.forEach((v,j)=>label(v,x-171,y+23+j*42,28,750,navy,'right',306));});y+=h;}
    if(debts.length){rect(54,y+4,970,2,'#d7e1e6');label('الالتزامات الشهرية',1023,y+31,28,800,navy);y+=54;for(const text of debts)for(const line of text){label(line,1023,y+20,28,700,navy);y+=42;}}
    y+=12;
    if(bank)fit(bank,846,y+12,172,bankH-24);
    bankLines.forEach((n,i)=>label(n,bank?820:1020,y+bankH/2+(i-(bankLines.length-1)/2)*59,42,850,navy,'right',bank?783:950));y+=bankH;
    rect(32,y,1016,151,green,22);label('إجمالي المبلغ المتاح لشراء العقار',540,y+39,35,750,white,'center');label(total,540,y+101,65,900,white,'center');y+=161;
    for(const r of items){
      if(r.plan){rect(32,y+3,1016,64,'#fff4d9',14);label(X.planLabel415,540,y+35,37,850,gold,'center');}
      else if(r.terms){rect(32,y+4,1016,74,'#eaf0f4',14);rect(540,y+16,2,50,'#c3d0d8');label('مدة التمويل',1020,y+41,30,700,navy);label(months,800,y+41,32,850,navy,'right',230);label('نسبة الربح السنوي',511,y+41,30,700,navy,'right',277);label(rate,200,y+41,33,850,navy,'right',150);}
      else{rect(32,y,1016,r.h,r.fill);rect(52,y+r.h-1,976,1,'#dae3e6');r.names.forEach((line,j)=>label(line,1020,y+7+(j+.5)*r.lh,r.sz,700,navy,'right',640));r.vals.forEach((v,j)=>label(v,356,y+7+(j+.5)*r.lh,r.sz+1,850,r.color,'right',310));}
      y+=r.h;
    }
    y+=12;for(const s of disclosure){label(s,540,y+20,26,600,slate,'center',984);y+=39;}
    if(prepared){label('تاريخ إعداد الحسبة: '+prepared,540,y+21,26,650,slate,'center');y+=40;}y+=16;
    rect(0,y,1080,H-y,'#fbf8ef');rect(0,y,1080,3,'#d7bd83');label('اختصر مشاويرك',540,y+42,41,850,navy,'center');y+=80;
    for(const s of cta){label(s,540,y+24,34,750,navy,'center');y+=49;}
    label('ننجزك بأسرع وقت بدون تعقيدات',540,y+36,36,850,'#b32132','center');y+=70;
    const qr=(img,x,t)=>{rect(x-181,y+6,362,362,white,16);const w=img===services?333:336,h=img===services?340:336;ctx.drawImage(img,Math.round(x-w/2),y+187-h/2,w,h);label(t,x,y+397,32,800,navy,'center',340);};
    qr(platform,882,'منصة هقوة');qr(services,198,'باقي خدماتنا');
    ctx.direction='ltr';label(CARD_UI_PHONE,540,y+161,46,900,green,'center',298);label('www.haqwah.com',540,y+228,33,800,navy,'center',299);rect(0,H-9,1080,9,navy);
    return {cv,H,url:cv.toDataURL('image/png')};
  }
  async function drawResult(X, nativeCard=false) {
    const R = X.R, T = X.T || {}, cfg = X.cfg || {}, d = X.data || {}; const DZ = Object.assign({}, DESIGN_DEF, cfg.card_design || {}, X.design || {});
    const list = X.only || (R ? R.results.slice(0, 3) : []); const RK0 = X.rank || 0, TRX = X.product === 'transfer'; const NATIVE_CARD = nativeCard === true && !TRX && !X.trial; const WD = 1080, M = NATIVE_CARD ? 24 : 36, IN = NATIVE_CARD ? 24 : 30, CW = WD - 2 * M - 2 * IN, XR = WD - M - IN, XL = M + IN;
    const card701=X.ready701===true&&NATIVE_CARD&&X.product==='quote'&&d.property==='ready'&&X.only?.length===1&&!X.ownerMortgageDesk&&!isOwner();
    if(card701&&X.compact415===true)return compact701(X);
    const full701=card701&&!X.compact415;
    const readyInk = X.product === 'quote' && (d.property || 'ready') === 'ready' && !X.trial;
    const palette = full701 ? {
      '#0b2545':'#122d43','#073b67':'#122d43','#0a5187':'#122d43',
      '#34506b':'#122d43','#587182':'#526170','#2f4a63':'#526170',
      '#334':'#122d43','#223':'#122d43','#16324a':'#122d43','#1d2b3a':'#122d43',
      '#047857':'#07614c','#24543a':'#07614c','#0f6b3d':'#07614c','#0b7a3e':'#07614c',
      '#704800':'#845800','#8a5a00':'#845800','#5a4a20':'#845800',
      '#eefaf3':'#f0f7f4','#f7f9fc':'#f5f7f8','#f3f8ff':'#f5f7f8',
      '#e6eef7':'#eef2f4','#f5f8fc':'#f5f7f8','#e1e8f0':'#dce4e7',
      '#b8dfca':'#c8ded4','#9cc0dc':'#c8d5db','#c9dcf3':'#dce4e7','#5fbf8a':'#c8ded4'
    } : readyInk ? {'#073b67':'#132431','#0a5187':'#213848','#34506b':'#374955','#587182':'#45545e','#2f4a63':'#42525c','#047857':'#705321','#eefaf3':'#f9f6ee','#f7f9fc':'#f5f5f2','#f3f8ff':'#fafaf8','#e6eef7':'#ebe7dc','#f5f8fc':'#f5f5f2','#e1e8f0':'#e1dfd7','#b8dfca':'#d8caab','#9cc0dc':'#c9bd9e','#c9dcf3':'#dad7ce','#5fbf8a':'#d3c294'} : null;
    /* FINO99-NATIVE-COMPACT-CONTENT-1252 */
    if(full701&&D.fonts)await D.fonts.ready;
    const font = (getComputedStyle(D.body).fontFamily || 'sans-serif'); const mc = D.createElement('canvas').getContext('2d'); mc.direction = 'rtl';
    const wrapT = (t, sz, wt, w) => { const lim = w || CW; mc.font = (wt || 400) + ' ' + sz + 'px ' + font; const out = [];
      String(t || '').split('\n').forEach(par => { let cur = ''; par.split(/\s+/).filter(Boolean).forEach(w0 => { let wd = w0;
          while (mc.measureText(wd).width > lim) { let k = wd.length - 1; while (k > 1 && mc.measureText(wd.slice(0, k)).width > lim) k--; if (cur) { out.push(cur); cur = ''; } out.push(wd.slice(0, k)); wd = wd.slice(k); }
          const tt = cur ? cur + ' ' + wd : wd; if (cur && mc.measureText(tt).width > lim) { out.push(cur); cur = wd; } else cur = tt; }); if (cur) out.push(cur); });
      return out; };
    const ops = []; let y = 0; const LH = sz => Math.round(sz * (full701 ? 1.45 : NATIVE_CARD ? 1.28 : 1.5)); const gap = h => { y += !full701 && NATIVE_CARD && h <= 30 ? Math.round(h * .6) : h; };
    const text = (t, sz, wt, col) => { if (full701) sz = Math.max(26, sz); else if (NATIVE_CARD) sz = Math.max(32, sz); if (!TRX&&!full701) { if (sz < 30) sz = Math.round(sz * 1.2); if (col === '#587182') col = '#2f4a63'; } /* r85: clearer image text (mortgage) */ wrapT(t, sz, wt, full701 ? CW - 36 : CW).forEach(l => { y += LH(sz); ops.push({ k: 't', t: l, sz, wt: wt || 400, col: col || (full701 ? '#122d43' : '#0b2545'), x: full701 ? XR - 18 : XR, y: y - Math.round(sz * .42) }); }); };
    const pairs = (arr, sz) => { if(full701){arr.forEach(([a,v])=>kvr(a,v,sz,{bg:'#f5f7f8'}));return;} if (NATIVE_CARD) sz = Math.max(32, sz); if (!TRX && sz < 30) sz = Math.round(sz * 1.2); /* r85 */ const half = CW / 2 - 14; for (let k = 0; k < arr.length; k += 2) { const a = arr[k], b = arr[k + 1];
        const la = wrapT(a[0] + ': ' + a[1], sz, 400, half), lb = b ? wrapT(b[0] + ': ' + b[1], sz, 400, half) : []; const n = Math.max(la.length, lb.length);
        for (let j = 0; j < n; j++) { y += LH(sz); const yy = y - Math.round(sz * .42); if (la[j]) ops.push({ k: 't', t: la[j], sz, wt: 400, col: '#223', x: XR, y: yy }); if (lb[j]) ops.push({ k: 't', t: lb[j], sz, wt: 400, col: '#223', x: XR - CW / 2 - 14, y: yy }); } gap(4); } };
    const card = (bg, bd, fn) => { const y0 = y; gap(20); fn(); gap(22); ops.push({ k: 'c', y0, y1: y, bg, bd }); gap(16); };
    const kvr = (a, v, sz, o) => {
      if(full701){
        o=o||{};sz=Math.max(32,sz);
        const pad=18,cg=28,lw=Math.floor((CW-2*pad-cg)*.58),vw=CW-2*pad-cg-lw;
        const wl=o.lw||700,wv=o.vw||800,line=LH(sz),y0=y;
        const A=wrapT(String(a==null?'':a),sz,wl,lw),V=wrapT(String(v==null?'':v),sz,wv,vw);
        const n=Math.max(1,A.length,V.length),h=n*line+24,valueX=XL+pad+vw;
        ops.push({k:'r',x0:XL,y0,w:CW,h,bg:o.bg||'#ffffff'});
        A.forEach((t,j)=>ops.push({k:'t',t,sz,wt:wl,col:o.lc||'#122d43',x:XR-pad,y:y0+12+(j+1)*line-Math.round(sz*.26)}));
        V.forEach((t,j)=>ops.push({k:'t',t,sz,wt:wv,col:o.vc||'#122d43',x:valueX,y:y0+12+(j+1)*line-Math.round(sz*.26)}));
        y+=h;return;
      }
      o = o || {}; if (NATIVE_CARD) sz = Math.max(32, sz); if (!TRX && sz < 30) sz = Math.round(sz * 1.2); const wl = o.lw || 700, wv = o.vw || 800, pad = 12, L1 = LH(sz), lc = o.lc || '#34506b', vc = o.vc || '#073b67', bg = o.bg || '#ffffff'; /* r87: label right, value left, one clear row */
      mc.font = wl + ' ' + sz + 'px ' + font; const la = mc.measureText(a).width; mc.font = wv + ' ' + sz + 'px ' + font; const lv = mc.measureText(v).width; const y0 = y;
      if (la + lv + 4 * pad <= CW) { const h = L1 + (NATIVE_CARD ? 8 : 14); ops.push({ k: 'r', x0: XL, y0, w: CW, h, bg }); const yy = y0 + h / 2 + sz * .36; ops.push({ k: 't', t: a, sz, wt: wl, col: lc, x: XR - pad, y: yy }); ops.push({ k: 't', t: v, sz, wt: wv, col: vc, x: XL + pad, y: yy, al: 'left' }); y += h; return; }
      const A = wrapT(a, sz, wl, CW - 2 * pad), V = wrapT(v, sz, wv, CW - 2 * pad), h = (A.length + V.length) * L1 + (NATIVE_CARD ? 8 : 14); ops.push({ k: 'r', x0: XL, y0, w: CW, h, bg }); let yy = y0 + 7;
      A.forEach(l => { yy += L1; ops.push({ k: 't', t: l, sz, wt: wl, col: lc, x: XR - pad, y: yy - Math.round(sz * .42) }); }); V.forEach(l => { yy += L1; ops.push({ k: 't', t: l, sz, wt: wv, col: vc, x: XL + pad, y: yy - Math.round(sz * .42), al: 'left' }); }); y += h; };
    const table = (rowsAll) => { const ez = rowsAll.some(r => r.ez > 0), post = rowsAll.some(r => r.post); const rows = !full701 && rowsAll.length > 8 ? rowsAll.slice(0, 7).concat([rowsAll[rowsAll.length - 1]]) : rowsAll;
      const cols = ['الفترة (شهر)', 'القسط العقاري', 'التزامات أخرى'].concat(ez ? ['اعتزاز'] : []).concat(['إجمالي الاستقطاع']).concat(DZ.salary ? ['الدخل'] : []); const n = cols.length, cw = (CW - 8) / n, rh = 52;
      const row = (vals, bg, col, wt, sz) => { const y0 = y; ops.push({ k: 'r', x0: XL + 4, y0, w: CW - 8, h: rh, bg }); vals.forEach((v, j) => ops.push({ k: 't', t: v, sz, wt, col, x: XR - 4 - cw * j - cw / 2, y: y0 + rh / 2 + sz * .36, al: 'center', max: cw - 8 })); y += rh; };
      text('تفاصيل الأقساط', 24, 700, '#34506b'); gap(6); row(cols, '#e6eef7', '#34506b', 700, 21);
      rows.forEach((r, k) => row([(r.from === r.to ? String(r.from) : r.from + '–' + r.to) + (r.post ? ' تقاعد' : ''), fmt(r.pay), r.ob > 0 ? fmt(r.ob) : '—'].concat(ez ? [r.ez > 0 ? fmt(r.ez) : '—'] : []).concat([fmt(r.total)]).concat(DZ.salary ? [fmt(r.income)] : []), r.post ? '#fbf3e4' : (k % 2 ? '#f5f8fc' : '#ffffff'), '#1d2b3a', 400, 23));
      if (!full701 && rowsAll.length > 8) text('… عرضنا أول 7 فترات وآخر فترة', 19, 400, '#667'); if (post) text(DZ.salary ? '«تقاعد» = بعد التقاعد، والدخل فيها هو المعاش التقاعدي التقديري' : '«تقاعد» = بعد التقاعد', 19, 400, '#8a5a00'); };
    gap(full701 ? 220 : NATIVE_CARD ? 148 : 196); const panel0 = y; gap(14);
    const info = []; const rk = ((cfg.military || {}).ranks || []).find(r => r.key === d.rank); const sb = (cfg.banks || []).find(b => b.id === d.salary_bank); const pr = R && R.profile;
    const C6 = r66cc(cfg), CCI = C6.image; if (CCI) r66rows(d, cfg, pr, C6.f).forEach(r => info.push(r)); /* r66: client details card (owner fields) */
    if (!CCI) {
    if (DZ.name && d.name) info.push(['الاسم', d.name]); if (DZ.rank && rk) info.push(['الرتبة', rk.name]); if (DZ.employer && (d.mil_entity || d.employer) && (d.mil_entity || d.employer) !== '-') info.push(X.product !== 'transfer' && d.sector === 'military' && d.mil_entity ? ['القطاع والجهة', 'عسكري — ' + d.mil_entity] : ['جهة العمل', d.mil_entity || d.employer]); // r65
    if (DZ.birth && d.birth) info.push(['تاريخ الميلاد', gStr(d.birth) + 'م']); if (DZ.appoint && d.appoint) info.push(['تاريخ التعيين', gStr(d.appoint) + 'م']);
    if (DZ.salary && d.net) info.push(['الراتب الصافي', fmt(d.net) + ' ريال']); if (DZ.salary && d.basic) info.push(['الراتب الأساسي', fmt(d.basic) + ' ريال']);
    if (DZ.retirement && pr && pr.sector === 'military' && pr.R > 0) { info.push(['التقاعد', 'بعد ' + pr.R + ' شهرًا']); if (pr.pension != null) info.push(['المعاش التقديري', fmt2(pr.pension) + ' ريال']); }
    } /* r66 */
    if (DZ.salary_bank && sb) info.push(['بنك الراتب', sb.name]);
    if ((cfg.phone || {}).show === true && d.phone) info.push(['الجوال', d.phone]); // r54: future optional field (owner controlled)
    if (TRX) { const ob = (cfg.banks || []).find(b => b.id === d.tr_bank); info.push(['البنك الحالي', ob ? ob.name : 'جهة أخرى']); if (d.tr_left) info.push(['المتبقي على العقد', monthsTxt(d.tr_left)]); }
    text(tpl(T.duration_title || 'مدة التمويل لك يا {name}', DZ.name ? d : {}).replace(/\s+يا\s*$/, ''), 38, 700); text(X.months + ' شهرًا — ' + durTxt(X.months) + (X.extend ? ' — تمتد بعد التقاعد' : ''), 28, 400, '#334');
    if(!full701)text(X.plan === 'fixed' ? 'نوع القسط: ثابت' : (TRX ? 'نوع القسط: متزايد' + (list.some(b => b.rateSource === 'same_margin') ? ' (تقديري على هامش الثابت — غير معتمد من جهات التمويل)' : '') : 'نوع القسط: متغير'), 26, 400, '#334'); // r55
    if (X.scn === 'closed') { const n8 = (d.close || []).map(c => String((d.obligations[c.i] || {}).label || '')).filter(Boolean); text(!TRX ? (n8.length > 1 ? 'مشروطة بسداد العميل لهذه التمويلات: ' : 'مشروطة بسداد العميل لهذا التمويل: ') + n8.join('، ') : 'حسبة مشروطة بإقفال العقود المحددة بالكامل قبل التمويل', 22, 700, '#8a5a00'); } /* r88 */
    if (TRX && X.trScn === 'buy') text('سيناريو: تحويل العقاري مع شراء التمويل الشخصي (تمويل مستقل)', 22, 700, '#8a5a00');
    if (TRX && d.tr_keep) text('الدعم الشهري تقديري، واستمراره مشروط بموافقة الجهات المختصة', 22, 700, '#8a5a00'); gap(10);
    const OBL6 = TRX && CCI && C6.f.obligations ? ((d.obligations || []).length ? d.obligations.map((o, i) => r66obl(o, r66closed(d).has(i))) : ['لا توجد التزامات']) : []; const b6 = list[0]; const ST6 = TRX && CCI && C6.f.stages && b6 && b6.stages ? b6.stages.map(st => stLbl65(st) + ': ' + fmt2(st.raw != null ? st.raw : st.amount) + ' ريال') : [];
    if (info.length || OBL6.length || ST6.length) card('#f7f9fc', '#e1e8f0', () => { if (CCI) text('تفاصيل العميل', 26, 800, '#34506b'); if (info.length) pairs(info, 24); if (OBL6.length) { text('الالتزامات', 22, 700, '#587182'); OBL6.forEach(t => text(t, 22, 400, '#223')); } if (ST6.length) { text('مراحل القسط العقاري' + (list.length > 1 ? ' (' + (DZ.bank_name ? b6.name : 'الترشيح الأول') + ')' : ''), 22, 700, '#587182'); ST6.forEach(t => text(t, 22, 700, '#073b67')); } }); /* r66 */
    if (!TRX && CCI && C6.f.obligations) card('#f7f9fc', '#e1e8f0', () => { text('الالتزامات الشهرية', 26, 800, '#34506b'); gap(4); const L7 = d.obligations || [], cs7 = r66closed(d); /* r87: short rows; no stage lines outside the recommendation */
      if (!L7.length) text('لا توجد التزامات', 22, 400, '#223'); L7.forEach((o, k) => { const lb = String(o.label || '') + (cs7.has(k) ? ' (يُقفل قبل التمويل)' : '');
        if (o.type === 'card') kvr(lb, 'تقديري ' + fmt87(o.amount) + ' ريال' + (o.limit ? ' (' + o.pct + '% من الحد ' + fmt(o.limit) + ')' : '') + ' — مستمر', 22);
        else kvr(lb, fmt87(o.amount) + ' ريال — متبقي ' + monthsTxt(Number(o.months)), 22); if (Number(o.final) > 0) kvr('الدفعة الأخيرة — ' + String(o.label || ''), fmt(o.final) + ' ريال', 22, { bg: '#fbf7ee' }); }); });
    if (X.custom && !full701) card('#fff8e6', '#f0d9a6', () => { text(T.r65_custom_note || 'النسبة مدخلة من العميل وليست عرضًا موثقًا أو ترشيحًا من FINO99', 24, 800, '#8a5a00'); // r65: source of the client rate on the image
      text('مصدر النسبة: العميل — ' + X.custom.bankName + ' — ' + X.custom.rate + '% — ' + (X.custom.plan === 'step' ? 'القسط المتغير' : 'القسط الثابت'), 22, 400, '#5a4a20'); });
    if (R && R.etizaz && !TRX) { const ep = R.etizaz, g8 = { lc: '#24543a', vc: '#0f6b3d' }; card('#eefaf3', '#5fbf8a', () => { text('قرض اعتزاز الحسن', 26, 800, '#0f6b3d'); gap(4); /* r88 */
      kvr('مبلغ قرض اعتزاز', fmt(ep.amount) + ' ريال', 22, g8); kvr('القسط الشهري', fmt2(ep.inst) + ' ريال', 22, g8); kvr('بداية السداد', 'من الشهر ' + Math.max(1, ep.firstPay), 22, g8);
      kvr('فترة السداد', 'من الشهر ' + Math.max(1, ep.firstPay) + ' إلى ' + ep.lastPay + ' (' + ep.months + ' شهرًا)', 22, g8); if (ep.grace > 0) kvr('فترة السماح', monthsTxt(ep.grace), 22, g8); }); }
    else if (R && R.etizaz) { const ep = R.etizaz; card('#f3f8ff', '#c9dcf3', () => { text('قرض اعتزاز الحسن ' + fmt(ep.amount) + ' ريال', 30, 800, '#13315c');
        pairs([['القسط الشهري', fmt2(ep.inst) + ' ريال'], ['فترة السماح', monthsTxt(ep.grace)], ['السداد', 'الشهر ' + Math.max(1, ep.firstPay) + ' – ' + ep.lastPay], ['مدة السداد', ep.months + ' شهرًا']], 23); }); }
    const ORDN = ['الترشيح الأول', 'الترشيح الثاني', 'الترشيح الثالث'];
    const bank87 = (b, i) => {
      if(full701){
  const stL87 = (s, sector) => (s.from === s.to ? 'القسط العقاري في الشهر ' + s.from : 'القسط العقاري من الشهر ' + s.from + ' إلى ' + s.to) + (s.post && sector !== 'retired' ? ' (بعد التقاعد)' : '');
 const sa = b.sup || {}; const up = sa.upfrontCounted && sa.upfront > 0 ? sa.upfront : 0; const ez = b.etz ? b.etz.amount : 0; const nm = (DZ.bank_name ? b.name : 'جهة تمويلية ' + (i + 1)) + (b.test ? ' (اختبار)' : ''); /* r87 */
      if(full701){text(nm,40,900,'#122d43');}
      else if (DZ.rates) kvr(nm, 'نسبة الربح ' + pct(b.rate), 32, { lw: 900, vw: 900, lc: '#073b67', vc: '#0a5187' }); else text(nm, 34, 900, '#073b67'); gap(6);
      if(!full701&&X.planLabels415?.[i])text(X.planLabels415[i],26,400,'#334');
      const h0 = y; gap(full701 ? 20 : 12); text(full701 || up || ez ? 'إجمالي المبلغ المتاح لشراء العقار' : 'مبلغ التمويل العقاري من جهة التمويل', full701 ? 34 : 24, 800, full701 ? '#ffffff' : readyInk ? '#f4efdf' : '#34506b'); text(fmt(full701 || up || ez ? b.propertyValueR : b.amount) + ' ريال', full701 ? 68 : 60, 900, full701 ? '#ffffff' : readyInk ? '#f4d99b' : '#0a5187'); gap(full701 ? 20 : 12); ops.push({ k: 'h', y0: h0, y1: y, bg: full701 ? '#07614c' : readyInk ? '#142633' : '#eef5fc', bd: full701 ? '#07614c' : readyInk ? '#142633' : '#c9dcf3' }); gap(10);
      if (full701 || up || ez) { const g701=full701?{lc:'#122d43',vc:'#07614c'}:undefined; kvr('مبلغ التمويل العقاري من جهة التمويل', fmt(b.amount) + ' ريال', 22, g701); if (ez) kvr('+ قرض اعتزاز الحسن', fmt(ez) + ' ريال', 22, g701); if (up) kvr('+ الدعم السكني المقدم', fmt(up) + ' ريال', 22, g701); gap(10); }
      if(full701&&sa.monthly>0)kvr('الدعم الشهري',fmt(sa.monthly)+' ريال'+(sa.monthlyMonths>0?' لمدة '+sa.monthlyMonths+' شهرًا':''),32,{vc:'#07614c'});
      if(full701)text(X.planLabel415||X.planLabels415?.[i]||('نوع القسط: '+(b.plan==='fixed'?'ثابت':'متغير')),34,800,'#845800');
      const st = full701 ? periods701(b) : b.stages.slice(0, 6); if (st.length) { text(st.length > 1 ? 'الأقساط حسب الفترات' : 'القسط الشهري', full701 ? 32 : 23, 800, full701 ? '#845800' : '#34506b'); gap(4); st.forEach((s0, k) => kvr(stL87(s0, d.sector), (full701 ? fmt2(s0.pay) : fmt87(s0.raw != null ? s0.raw : s0.amount)) + ' ريال', full701 ? 35 : 23, { bg: full701 ? (k % 2 ? '#fff8e6' : '#ffffff') : s0.post ? '#fbf3e4' : (k % 2 ? '#f5f8fc' : '#ffffff'), lc: full701 ? '#122d43' : '#1d2b3a', vc: full701 ? '#845800' : '#073b67' })); gap(10); }
      const FE = b.fees || {};
      kvr(full701 ? 'أرباح جهة التمويل' : 'إجمالي الأرباح', fmt(b.profit) + ' ريال', 22, full701 ? {vc:'#932a36'} : undefined);
      kvr('الرسوم الإدارية', FE.fee > 0 ? fmt2(FE.total) + ' ريال' : (FE.mode === 'exempt' ? 'معفاة' : 'لا توجد'), 22, full701 ? {vc:'#932a36'} : undefined);
      kvr('إجمالي السداد', fmt(b.totalDue) + ' ريال', 22);
      kvr('المدة', b.months + ' شهرًا', 22);
      if(full701){
        if(DZ.rates||X.custom)kvr('نسبة الربح',pct(b.rate),32);
        if(X.custom){
          text(String(T.r65_custom_note||'').replace('ترشيحًا من FINO99','ترشيحًا من هقوة') || 'النسبة مدخلة من العميل وليست عرضًا موثقًا أو ترشيحًا من هقوة',24,800,'#8a5a00');
          text('مصدر النسبة: العميل — ' + X.custom.bankName,22,400,'#5a4a20');
        }
      }
      if (X.follow && X.follow.id === b.id) kvr('أتعاب متابعة الإجراءات (بند مستقل)', fmt2(X.follow.fee) + ' ريال', 22);
        return;
      }
 const sa = b.sup || {}; const up = sa.upfrontCounted && sa.upfront > 0 ? sa.upfront : 0; const ez = b.etz ? b.etz.amount : 0; const nm = (DZ.bank_name ? b.name : 'جهة تمويلية ' + (i + 1)) + (b.test ? ' (اختبار)' : ''); /* r87 */
      if (DZ.rates) kvr(nm, 'نسبة الربح ' + pct(b.rate), 32, { lw: 900, vw: 900, lc: '#073b67', vc: '#0a5187' }); else text(nm, 34, 900, '#073b67'); gap(6);
      const h0 = y; gap(12); text(up || ez ? 'إجمالي المبلغ المتاح لشراء العقار' : 'مبلغ التمويل العقاري من جهة التمويل', 24, 800, readyInk ? '#f4efdf' : '#34506b'); text(fmt(up || ez ? b.propertyValueR : b.amount) + ' ريال', 60, 900, readyInk ? '#f4d99b' : '#0a5187'); gap(12); ops.push({ k: 'h', y0: h0, y1: y, bg: readyInk ? '#142633' : '#eef5fc', bd: readyInk ? '#142633' : '#c9dcf3' }); gap(10);
      if (up || ez) { kvr('مبلغ التمويل العقاري من جهة التمويل', fmt(b.amount) + ' ريال', 22); if (ez) kvr('+ قرض اعتزاز الحسن', fmt(ez) + ' ريال', 22); if (up) kvr('+ الدعم السكني المقدم', fmt(up) + ' ريال', 22); gap(10); }
      const st = b.stages.slice(0, 6); if (st.length) { text(st.length > 1 ? 'الأقساط حسب الفترات' : 'القسط الشهري', 23, 800, '#34506b'); gap(4); st.forEach((s0, k) => kvr(stL87(s0), fmt87(s0.raw != null ? s0.raw : s0.amount) + ' ريال', 23, { bg: s0.post ? '#fbf3e4' : (k % 2 ? '#f5f8fc' : '#ffffff'), lc: '#1d2b3a', vc: '#073b67' })); gap(10); }
      const FE = b.fees || {}; kvr('إجمالي الأرباح', fmt(b.profit) + ' ريال', 22); kvr('الرسوم الإدارية', FE.fee > 0 ? fmt2(FE.total) + ' ريال' : (FE.mode === 'exempt' ? 'معفاة' : 'لا توجد'), 22); kvr('إجمالي السداد', fmt(b.totalDue) + ' ريال', 22); kvr('المدة', b.months + ' شهرًا', 22);
      if (X.follow && X.follow.id === b.id) kvr('أتعاب متابعة الإجراءات (بند مستقل)', fmt2(X.follow.fee) + ' ريال', 22); };
    if (list.length) list.forEach((b, i) => card('#ffffff', i === 0 ? '#9cc0dc' : '#dbe6ef', () => { // r51: one line per value, instalments by period once
        const logoStart = y, idx = ops.length;
        text((X.custom ? 'حسبة بنسبة مدخلة من العميل' : (ORDN[i + RK0] || 'الترشيح ' + (i + RK0 + 1))) + (DZ.salary_bank && d.salary_bank === b.id ? ' — بنك نزول راتبك' : ''), 23, 800, '#0a5187');
        if (DZ.bank_name && Object.hasOwn(mortgageCompanyLogo,b.id)) { const row=ops.slice(idx).find(o=>o.k==='t'); if(row){row.x-=52;ops.push({k:'companyLogo',id:b.id,x:XR-40,y:logoStart+1});}}
        if (!TRX) return bank87(b, i); /* r87 */
        text((DZ.bank_name ? b.name : 'جهة تمويلية ' + (i + 1)) + (b.test ? ' (اختبار)' : '') + (DZ.rates ? ' — ' + pct(b.rate) : ''), 34, 900, '#073b67');
        const sa = b.sup || {}; const up = sa.upfrontCounted && sa.upfront > 0 ? sa.upfront : 0; const ez = b.etz ? b.etz.amount : 0; const a = []; const UPT = !TRX && up > 0; const T85 = !TRX && (up > 0 || ez > 0); // r55: total = bank financing + eligible upfront support (r85: mortgage image = same as the card)
        if (T85) { text('إجمالي المبلغ المتاح لشراء العقار', 23, 800, '#587182'); text(fmt(b.propertyValueR) + ' ريال', 56, 900, '#0a5187'); /* r85 */
          text('مبلغ التمويل العقاري من جهة التمويل: ' + fmt(b.amount) + ' ريال', 23, 700, '#073b67'); if (ez) text('+ قرض اعتزاز الحسن: ' + fmt(ez) + ' ريال', 23, 700, '#073b67'); if (up) text('+ الدعم السكني المقدم: ' + fmt(up) + ' ريال', 23, 700, '#073b67'); gap(8); } else {
        text(TRX ? 'مبلغ التمويل اللازم للتحويل' : (UPT ? 'إجمالي التمويل المتاح مع الدعم' : 'مبلغ التمويل العقاري من البنك'), 23, 700, '#587182'); text(fmt(b.amount + (UPT ? up : 0)) + ' ريال', 56, 900, '#0a5187');
        if (UPT) a.push(['تمويل البنك', fmt(b.amount) + ' ريال']);
        if (up) a.push(['الدعم السكني المقدم', fmt(up) + ' ريال']); if (ez) a.push(['قرض اعتزاز الحسن', fmt(ez) + ' ريال']); if (TRX ? (up || ez) : ez) a.push(['إجمالي القيمة المتاحة للشراء', fmt(b.propertyValueR) + ' ريال']);
        }
        const SL = []; b.stages.slice(0, 6).forEach(st => { if (!TRX) SL.push(stLbl65(st) + ': ' + fmt2(st.raw != null ? st.raw : st.amount) + ' ريال'); else a.push([(st.from === st.to ? 'قسط الشهر ' + st.from : 'القسط ' + st.from + '–' + st.to) + (st.post ? ' (تقاعد)' : ''), fmt2(st.raw != null ? st.raw : st.amount) + ' ريال']); }); // r65: full stage lines
        const FE = b.fees || {}; if (!TRX && !UPT && !T85) a.push(['أصل التمويل البنكي', fmt(b.amount) + ' ريال']); a.push(['إجمالي الأرباح', fmt(b.profit) + ' ريال'], ['الرسوم الإدارية', FE.fee > 0 ? fmt2(FE.total) + ' ريال' : (FE.mode === 'exempt' ? 'معفاة' : 'لا توجد')], ['المدة', b.months + ' شهرًا']);
        if (!TRX) a.push(['إجمالي السداد', fmt(b.totalDue) + ' ريال']); if (X.follow && X.follow.id === b.id) a.push(['أتعاب متابعة الإجراءات (بند مستقل)', fmt2(X.follow.fee) + ' ريال']); // r65
        const TX = b.transfer; if (TX) { const TC = cfg.transfer || {}; // r54
          if (TX.oldInst > 0) a.push(['قسطك الحالي', fmt2(TX.oldInst) + ' ريال']); if (TX.saving != null && TX.saving > 0.5) a.push(['الفرق الشهري التقديري', fmt2(TX.saving) + ' ريال']);
          if (TX.extra > 0.5 && TC.show_extra !== false) a.push(['كاش إضافي متاح (منفصل)', 'حتى ' + fmt(TX.extra) + ' ريال']); if (TX.shortest && TX.shortest < b.months) a.push(['أقصر مدة متاحة', TX.shortest + ' شهرًا']);
          if (TX.support && TX.support.monthly > 0) a.push(['الدعم الشهري المتوقع (تقديري)', fmt2(TX.support.monthly) + ' ريال']);
          if (TX.personalBuy) a.push(['شراء الشخصي (مستقل)', fmt(TX.personalBuy.amount) + ' ريال — قسط ' + fmt2(TX.personalBuy.inst)]);
          if (TX.personalNew) a.push(['تمويل شخصي جديد (خيار مستقل)', 'حتى ' + fmt(TX.personalNew.amount) + ' ريال' + (TX.personalNew.source === 'assumed' ? ' — نسبة افتراضية' : '')]); }
        if (SL.length) { text(SL.length > 1 ? 'الأقساط حسب الفترات' : 'القسط الشهري', 21, 700, '#587182'); SL.forEach(t => text(t, 25, 800, '#073b67')); gap(6); } pairs(a, 23); }));
    else card('#fff4f4', '#f3c2c2', () => { text('لا توجد جهة مؤهلة حاليًا', 36, 700, '#a00'); text(X.why || tpl(T.no_banks, d), 28, 400, '#7a1d1d'); text('تقدر تعدّل البيانات أو المدة وتعيد الحسبة.', 26, 400, '#556'); });
    { const t0 = (X.trial ? 'تجربة داخلية — نسب اختبار غير معتمدة. ' : '') + (full701?String(T.disclaimer||'').replace('FINO99 ليست جهة تمويلية','هقوة ليست جهة تمويلية'):(T.disclaimer || '')), k0 = 'حسبة مبدئية', j0 = t0.indexOf(k0); // r65: only «حسبة مبدئية» is emphasised
      const reviewText = !TRX && !X.trial && !X.custom && X.only?.length === 1 ? W.F99ReviewMortgage107?.outputNotice(list[0]) : '';
      if (reviewText) text(reviewText, 21, 400, '#555'); // Existing native footer typography, no box and no multi-bank advisory.
      if (!TRX && j0 >= 0) { text(k0, 23, 900, '#073b67'); text((t0.slice(0, j0) + t0.slice(j0 + k0.length)).trim(), 21, 400, '#555'); } else text(t0, 21, 400, '#555');
      if(full701){gap(12);text(note701,26,500,'#122d43');}
      const CT = cfg.contact || {}; if (!TRX && CT.enabled === true && NATIVE_CARD) {
        const wa = String(CT.whatsapp || '').replace(/\D/g, ''), ln = [];
        if (wa.length >= 9 && !paidMortgageApprovedPhone(CT.whatsapp)) ln.push('واتساب: +' + wa);
        if (/^https:\/\//.test(CT.snap_url || '') && !/^(?:https:\/\/)?www\.fino99\.com\/?$/.test(CT.snap_url)) ln.push('سناب شات: ' + CT.snap_url.replace(/^https:\/\//, ''));
        const subtitle = paidMortgageContactCopy(CT.text || (ln.length ? T.r65_contact_text || 'للاستفسار وبدء الإجراءات' : ''));
        if (subtitle || ln.length) { gap(6); if (subtitle) text(subtitle, 22, 800, '#0a5187'); if (ln.length) text(ln.join(' — '), 21, 400, '#0a5187'); }
      } else if (!TRX && CT.enabled === true) { const wa = String(CT.whatsapp || '').replace(/\D/g, ''); const ln = [];
        if (wa.length >= 9) ln.push('واتساب: +' + wa); if (/^https:\/\//.test(CT.snap_url || '')) ln.push('سناب شات: ' + CT.snap_url.replace(/^https:\/\//, ''));
        if (ln.length) { gap(6); text(CT.text || T.r65_contact_text || 'للاستفسار وبدء الإجراءات', 22, 800, '#0a5187'); text(ln.join(' — '), 21, 400, '#0a5187'); } } }
    // New paid mortgage PNG only: flow-measured contact, before the unchanged QR/site footer. Historical PNGs never enter this renderer.
    if (NATIVE_CARD && d.sector === 'military' && String(d.name || '').trim()) card('#fff8e6', '#f0d9a6', () => { text('دامك عسكري يا ' + String(d.name).trim() + '، قد لا تُحتسب بعض البدلات ضمن الراتب المعتمد لدى بعض جهات التمويل، مما قد يؤثر على نتيجة الحسبة', 32, 700, '#704800'); });
    if (NATIVE_CARD) card('#eefaf3', '#b8dfca', () => { text(CARD_UI_CONTACT, 32, 700, '#16324a'); gap(6); text(CARD_UI_PHONE, 40, 800, '#047857'); text(full701?'www.haqwah.com':'www.fino99.com', 34, 800, '#073b67'); });
    const WA87 = (() => { if (NATIVE_CARD) return '';  const wa = wa85(cfg), CT = cfg.contact || {}; return !TRX && wa && !(CT.enabled === true && String(CT.whatsapp || '').replace(/\D/g, '').length >= 9) ? '0' + wa.slice(3) : ''; })(); /* r87: the official number only in the image footer */
    gap(20); const panel1 = y;
    const QR = DZ.qr ? await loadQR() : null; const foot = NATIVE_CARD ? (QR ? 192 : 62) : (QR ? 210 : (WA87 ? 140 : 86)); gap(foot); const H = Math.ceil(y);
    const logo = await loadImg(full701 ? new URL('./assets/haqwah-display.png', D.baseURI).href : W.F99_APP_ICON || './icon-192.png');
    const companyImages = new Map(await Promise.all([...new Set(ops.filter(o=>o.k==='companyLogo').map(o=>o.id))].map(async id=>[id,await loadImg(bankLogo(id))])));
    const paint = lg => { const cv = D.createElement('canvas'); cv.width = WD; cv.height = H; const x = cv.getContext('2d'); x.direction = 'rtl'; x.textAlign = 'right';
      const rr = (x0, y0, w, h, r) => { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); };
      if(full701){
        x.fillStyle='#f3f5f6';x.fillRect(0,0,WD,H);x.fillStyle='#122d43';x.fillRect(0,0,WD,196);
        x.fillStyle='#d3af65';x.fillRect(0,192,WD,4);
        let tx=WD-M-18;
        if(lg){const box=136,k=Math.min(box/lg.naturalWidth,box/lg.naturalHeight),iw=lg.naturalWidth*k,ih=lg.naturalHeight*k,lx=WD-M-box; x.drawImage(lg,lx+(box-iw)/2,28+(box-ih)/2,iw,ih);tx=lx-28;}
        x.fillStyle='#f7df9e';x.font='800 42px '+font;x.fillText('على هقوتك وأكثر',tx,78);x.fillStyle='#fff';
        x.font='800 44px '+font;x.fillText('حسبة تمويل عقاري مبدئية',tx,146);
      }else{
      x.fillStyle = readyInk ? '#efeee9' : '#eef3f8'; x.fillRect(0, 0, WD, H); const gr = x.createLinearGradient(0, 0, WD, NATIVE_CARD ? 132 : 180); gr.addColorStop(0, readyInk ? '#0c151d' : '#0b2545'); gr.addColorStop(1, readyInk ? '#20333f' : '#134074'); x.fillStyle = gr; x.fillRect(0, 0, WD, NATIVE_CARD ? 132 : 180); if (readyInk) { x.fillStyle = '#b99a56'; x.fillRect(0, (NATIVE_CARD ? 132 : 180) - 4, WD, 4); }
      let tx = WD - M; if (lg) { const ls = NATIVE_CARD ? 88 : 112, ly = NATIVE_CARD ? 22 : 34; x.save(); rr(WD - M - ls, ly, ls, ls, 24); x.clip(); x.drawImage(lg, WD - M - ls, ly, ls, ls); x.restore(); tx = WD - M - ls - 24; }
      x.fillStyle = '#ffffff'; x.font = '800 60px ' + font; x.fillText('FINO99', tx, NATIVE_CARD ? 72 : 98); x.font = (NATIVE_CARD ? '700 32px ' : '400 30px ') + font; x.fillText(TRX ? 'حسبة تحويل مديونية عقارية مبدئية' : 'حسبة تمويل عقاري مبدئية', tx, NATIVE_CARD ? 110 : 142);
      }
      x.fillStyle = '#ffffff'; rr(M, panel0, WD - 2 * M, panel1 - panel0, 24); x.fill();
      ops.filter(o => o.k === 'c').forEach(o => { x.fillStyle = (palette && palette[o.bg]) || o.bg; rr(M + 16, o.y0, WD - 2 * M - 32, o.y1 - o.y0, 18); x.fill(); x.strokeStyle = (palette && palette[o.bd]) || o.bd; x.lineWidth = 2; x.stroke(); });
      ops.filter(o => o.k === 'h').forEach(o => { x.fillStyle = (palette && palette[o.bg]) || o.bg; rr(XL, o.y0, CW, o.y1 - o.y0, 16); x.fill(); x.strokeStyle = (palette && palette[o.bd]) || o.bd; x.lineWidth = 2; x.stroke(); }); /* r87 */
      ops.filter(o => o.k === 'r').forEach(o => { x.fillStyle = (palette && palette[o.bg]) || o.bg; x.fillRect(o.x0, o.y0, o.w, o.h); x.fillStyle = full701 ? '#e3e9ec' : readyInk ? '#e4e1d9' : '#e3e9f1'; x.fillRect(o.x0, o.y0 + o.h - 1, o.w, 1); });
      ops.filter(o=>o.k==='companyLogo').forEach(o=>{const im=companyImages.get(o.id);if(im){const k=Math.min(40/im.naturalWidth,37/im.naturalHeight);x.drawImage(im,o.x,o.y,im.naturalWidth*k,im.naturalHeight*k);}});
      ops.filter(o => o.k === 't').forEach(o => { let sz = o.sz; x.font = o.wt + ' ' + sz + 'px ' + font; while (o.max && x.measureText(o.t).width > o.max && sz > 13) { sz--; x.font = o.wt + ' ' + sz + 'px ' + font; }
        x.textAlign = o.al || 'right'; x.fillStyle = (palette && palette[o.col]) || o.col; x.fillText(o.t, o.x, o.y); });
      x.textAlign = 'right'; const fy = panel1 + 20;
      if (QR) { try { const q = QR(0, 'M'); q.addData(full701?'https://www.haqwah.com':'https://www.fino99.com'); q.make(); const n = q.getModuleCount(), cs = Math.floor(160 / n), qs = cs * n, qx = M + 6, qy = fy + 10; x.fillStyle = '#ffffff'; x.fillRect(qx - 8, qy - 8, qs + 16, qs + 16); x.fillStyle = '#0b2545';
          for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(qx + c * cs, qy + r * cs, cs, cs); } catch (e) {} }
      if (WA87) { x.fillStyle = '#047857'; x.font = '800 30px ' + font; x.fillText(WA87, WD - M - 10, fy + (QR ? 52 : 42)); } const o87 = WA87 ? (QR ? 16 : 44) : 0; /* r87 */
      if (NATIVE_CARD) { x.fillStyle = '#34506b'; x.font = '500 32px ' + font; x.fillText(full701?'هقوة | على هقوتك وأكثر':'FINO99 | للحلول التمويلية الذكية', WD - M - 10, fy + (QR ? 80 : 28)); }
      if (DZ.contact && !NATIVE_CARD) { x.fillStyle = '#0b2545'; x.font = '700 32px ' + font; x.fillText('www.fino99.com', WD - M - 10, fy + (QR ? 84 : 46) + o87); x.font = '400 22px ' + font; x.fillStyle = '#556'; x.fillText('FINO99 | للحلول التمويلية الذكية', WD - M - 10, fy + (QR ? 122 : 76) + o87); }
      return cv; };
    let cv = paint(logo), url; try { url = cv.toDataURL('image/png'); } catch (e) { cv = paint(null); url = cv.toDataURL('image/png'); }
    return { cv, url, H };
  }
  // Mortgage paid R65 card display only. No renderer/replay, receipt or transport fallback here.
  const CARD_UI_CONTACT = 'في حال رغبتك في متابعة إجراءات هذا التمويل عن طريقنا، أرسل لنا هذه الحسبة على الواتساب وتواصل معنا:';
  const CARD_UI_PHONE = '0506214458';
  /* FINO99-PAID-MORTGAGE-SHARE-CONTACT-V2 */
  function paidMortgageShareText(txt, data) {
    // Native paid output only. Keep distinct contact data; normalize only the approved contact once.
    const contact = CARD_UI_CONTACT + '\n' + CARD_UI_PHONE + '\nwww.fino99.com';
    const name = String(data?.name || '').trim();
    const military = data?.sector === 'military' && name ? 'دامك عسكري يا ' + name + '، قد لا تُحتسب بعض البدلات ضمن الراتب المعتمد لدى بعض جهات التمويل، مما قد يؤثر على نتيجة الحسبة' : '';
    let out = paidMortgageContactCopy(txt);
    if (military) out = out.split(military).join('');
    out = out.replace(/\n{3,}/g, '\n\n').trim();
    return [out, military, contact].filter(Boolean).join('\n');
  }
  function paidMortgageApprovedPhone(value) {
    let n = digits(value).replace(/\D/g, '');
    if (/^00966/.test(n)) n = n.slice(2);
    if (/^05\d{8}$/.test(n)) n = '966' + n.slice(1);
    return n === '966506214458';
  }
  function paidMortgageContactCopy(value) {
    // Only whole recognized contact segments are redundant. Never strip arbitrary numeric/financial copy.
    const phoneOnly = /^(?:(?:📞\s*)?(?:واتساب\s*:\s*)?)?([+\d٠-٩۰-۹ ()-]+)$/;
    const prior = /^في حال رغبتك في التواصل معنا، تواصل على رقمنا:\s*([+\d٠-٩۰-۹ ()-]+)$/;
    const ctaPhone = new RegExp('^(?:📞\\s*)?' + CARD_UI_CONTACT + '\\s*([+\\d٠-٩۰-۹ ()-]+)$');
    return String(value || '').split('\n').map(line => line.split(/\s+—\s+/).filter(part => {
      const t = part.trim(), m = t.match(phoneOnly) || t.match(prior) || t.match(ctaPhone);
      return !(t === CARD_UI_CONTACT || t === '📞 ' + CARD_UI_CONTACT || /^(?:https:\/\/)?www\.fino99\.com\/?$/.test(t) || (m && paidMortgageApprovedPhone(m[1])));
    }).join(' — ')).join('\n').trim();
  }
  /* FINO99-PAID-MORTGAGE-NATIVE-ACTIONS-V1 */
  // Immutable saved bytes only; no canvas encoding, fetching, upload or URL sharing.
  function nativeMortgageImageFile(r) {
    try {
      let bytes = r.savedBlob;
      if (!bytes) {
        const m = /^data:image\/png;base64,([A-Za-z0-9+/]*={0,2})$/.exec(r.url || '');
        if (!m) return null;
        bytes = Uint8Array.from(atob(m[1]), c => c.charCodeAt(0));
      }
      return new File([bytes], 'FINO99-mortgage.png', {type:'image/png'});
    } catch (e) { return null; }
  }
  function nativeMortgageSendImage(file, status) {
    // Deliberately synchronous up to navigator.share: the final tap owns activation.
    status.textContent = '';
    if (!file || typeof navigator.canShare !== 'function' || typeof navigator.share !== 'function') {
      status.textContent = 'مشاركة الصورة غير مدعومة هنا. احفظ الصورة وأرفقها في واتساب بنفسك.'; return null;
    }
    try {
      if (!navigator.canShare({files:[file]})) {
        status.textContent = 'مشاركة الصورة غير مدعومة هنا. احفظ الصورة وأرفقها في واتساب بنفسك.'; return null;
      }
      if (navigator.userActivation && !navigator.userActivation.isActive) {
        status.textContent = 'الصورة جاهزة. اضغط «مشاركة عبر واتساب صورة» لفتح نافذة المشاركة، ثم اختر واتساب.'; return null;
      }
      status.textContent = 'اختر واتساب من نافذة المشاركة في جهازك. لا يتم الإرسال تلقائيًا.';
      return Promise.resolve(navigator.share({files:[file]}));
    } catch (e) { return Promise.reject(e); }
  }
  function nativeCardScreen(r, title, waitOp, ctx) {
    if (!D.getElementById('re42-native-card-css')) {
      const style = el('style'); style.id = 're42-native-card-css';
      style.textContent = '.re42-ov.re42-native-card{position:fixed!important;inset:0!important;top:var(--card-top,0)!important;bottom:auto!important;width:100%!important;height:var(--card-height,100dvh)!important;align-items:stretch!important;background:var(--bg,#f2f6fa);padding:0!important}.re42-native-card>.re42-sheet{width:100%!important;max-width:none!important;height:100%!important;max-height:none!important;border-radius:0!important;box-shadow:none!important;min-height:0}.re42-native-card .re42-head{flex:0 0 auto;padding:calc(8px + env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) 8px max(12px,env(safe-area-inset-left,0px));flex-wrap:nowrap;background:#fff;min-width:0}.re42-native-card .re42-head b{font-size:15px;overflow-wrap:anywhere}.re42-native-card .re42-body{min-height:0;overflow:auto;overscroll-behavior:contain;padding:12px max(10px,env(safe-area-inset-right,0px)) 16px max(10px,env(safe-area-inset-left,0px));touch-action:pan-x pan-y pinch-zoom}.re42-native-card .re42-card-original{display:block;width:100%;max-width:1080px;height:auto;object-fit:contain;margin:0 auto;border:0;border-radius:0;max-height:none}.re42-native-card .re42-card-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));direction:rtl;flex:0 0 auto;gap:8px;background:#fff;border-bottom:1px solid #dbe6ef;padding:8px max(10px,env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) max(10px,env(safe-area-inset-left,0px))}.re42-native-card .re42-card-tools .re42-btn,.re42-native-card .re42-head .re42-btn{min-height:44px;white-space:normal;line-height:1.4}.re42-native-card .re42-card-tools .re42-btn{width:100%;min-width:0;max-width:none;box-sizing:border-box;margin:0;overflow-wrap:anywhere}.re42-native-card .re42-card-share-image{grid-column:1;grid-row:1;background:#047857!important;color:#fff!important;border-color:#047857!important}.re42-native-card .re42-card-share-text{grid-column:2;grid-row:1}.re42-native-card .re42-card-save{grid-column:1/-1;grid-row:2}.re42-native-card .re42-head .re42-btn{flex:0 0 auto;margin:0}.re42-native-card .re42-card-status{grid-column:1/-1;margin:0;color:#b91c1c;font-size:13px;text-align:center}.re42-native-card .re42-card-status:empty{display:none}';
      (D.head || D.documentElement).append(style);
    }
    const s = sheet(title || 'البطاقة العقارية', 're42-img re42-native-card'); if (ctx.parent.ov.classList.contains('f99-ready-visual')) s.ov.classList.add('f99-ready-visual');
    applyTheme(s.ov, ctx.cfg.theme);
    s.ov.setAttribute('aria-label', title || 'البطاقة العقارية');
    s.ov.style.zIndex = String(Math.max(2147483100, Number(getComputedStyle(ctx.parent.ov).zIndex) || 0) + 1);
    const previousFocus = D.activeElement;
    const scrolls = [ctx.parent.ov, ctx.parent.box, ctx.parent.body, ...ctx.parent.body.querySelectorAll('.re42-log,.re55-det')].map(n => [n, n.scrollTop, n.scrollLeft]);
    const oldInert = ctx.parent.ov.inert, oldHidden = ctx.parent.ov.getAttribute('aria-hidden');
    ctx.parent.ov.inert = true; ctx.parent.ov.setAttribute('aria-hidden', 'true');
    const im = el('img', 're42-card-original'); im.alt = 'البطاقة العقارية الأصلية كاملة، بما فيها البيانات والباركود والتنويهات';
    im.src = r.url; im.dataset.h = String(r.H); s.body.append(im);
    const tools = el('div', 're42-card-tools'), status = el('p', 're42-card-status'); status.setAttribute('role', 'status');
    const file = nativeMortgageImageFile(r);
    const shareImage = btn(tools, 'مشاركة عبر واتساب صورة', () => {
      if (shareImage.disabled || !s.ov.isConnected) return;
      const sent = nativeMortgageSendImage(file, status);
      try{if(true) window.F99Usage103?.note?.('share_request',{service:'mortgage',step:'image'});}catch(_f99u103){}
      if (!sent) return;
      shareImage.disabled = true;
      sent.then(() => { status.textContent = ''; }, e => {
        status.textContent = e && e.name === 'AbortError' ? '' : 'تعذرت مشاركة الصورة. اضغط زر المشاركة للمحاولة مجددًا، أو احفظها وأرفقها في واتساب بنفسك.';
      }).finally(() => { shareImage.disabled = false; });
    }, 're42-wa re42-card-share-image');
    btn(tools, 'مشاركة نصًا', () => ctx.share(ctx.text, s.ov), 're42-card-share-text');
    const a = el('a', 're42-btn re42-card-save', 'حفظ الصورة'); a.href = r.url; a.download = 'FINO99-mortgage.png'; tools.append(a);
      a.addEventListener('click',()=>{try{if(true) window.F99Usage103?.note?.('download_request',{service:'mortgage',step:'image'});}catch(_f99u103){}});
    tools.append(status); s.box.insertBefore(tools, s.body);
    s.shareImage = shareImage.onclick;
    s.prepareShare = () => { status.textContent = 'الصورة جاهزة. اضغط «مشاركة عبر واتساب صورة» لفتح نافذة المشاركة، ثم اختر واتساب.'; shareImage.focus({preventScroll:true}); };
    let cleaned = false;
    const fit = () => { const vv = W.visualViewport; s.ov.style.setProperty('--card-height', (vv ? vv.height : W.innerHeight) + 'px'); s.ov.style.setProperty('--card-top', (vv ? vv.offsetTop : 0) + 'px'); };
    const restoreScroll = () => scrolls.forEach(([n, top, left]) => { if (n.isConnected) { n.scrollTop = top; n.scrollLeft = left; } });
    const cleanup = () => {
      if (cleaned) return; cleaned = true; mo.disconnect();
      W.removeEventListener('resize', fit); if (W.visualViewport) { W.visualViewport.removeEventListener('resize', fit); W.visualViewport.removeEventListener('scroll', fit); }
      ctx.parent.ov.inert = oldInert; if (oldHidden === null) ctx.parent.ov.removeAttribute('aria-hidden'); else ctx.parent.ov.setAttribute('aria-hidden', oldHidden);
      restoreScroll(); if (previousFocus && previousFocus.isConnected) { try { previousFocus.focus({preventScroll:true}); } catch (e) {} }
      requestAnimationFrame(restoreScroll);
    };
    const close = () => { s.ov.remove(); cleanup(); };
    s.head.querySelector('.re42-x').remove();
    const back = btn(s.head, 'رجوع', close); back.setAttribute('aria-label', 'الرجوع إلى نفس الحسبة والبنك');
    const mo = new MutationObserver(() => { if (!s.ov.isConnected) cleanup(); else if (!ctx.parent.ov.isConnected) close(); }); mo.observe(D.body, {childList:true});
    s.ov.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); }
      if (ev.key === 'Tab') { const list = [...s.ov.querySelectorAll('button,a[href]')].filter(n => !n.disabled); const first = list[0], last = list[list.length - 1]; if (ev.shiftKey && D.activeElement === first) { ev.preventDefault(); last.focus(); } else if (!ev.shiftKey && D.activeElement === last) { ev.preventDefault(); first.focus(); } }
    });
    W.addEventListener('resize', fit); if (W.visualViewport) { W.visualViewport.addEventListener('resize', fit); W.visualViewport.addEventListener('scroll', fit); } fit(); back.focus({preventScroll:true});
    const op = waitOp || W.F99WaitCards.start('card', s.ov);
    W.F99WaitCards.image(im, op, () => s.ov.isConnected, () => toast('تعذر تحميل الصورة', true));
    /* FINO99-D1402-NATIVE-CARD: PNG and original tools are not changed */
    const cardMark1402=el('span','f14-brand','FINO'); cardMark1402.dir='ltr'; cardMark1402.setAttribute('aria-hidden','true'); cardMark1402.append(el('b','','99')); s.head.append(cardMark1402);
    const cardFoot1402=el('footer','f14-foot'); const cardWeb1402=el('span','','www.fino99.com'); cardWeb1402.dir='ltr'; cardFoot1402.append(cardWeb1402); s.box.append(cardFoot1402);
    s.close = close; return s;
  }

  function imgSheet(r, title, waitOp=null) { const s2 = sheet(title || 'صورة النتيجة', 're42-img'); const im = el('img'); im.alt = 'صورة نتيجة الحسبة'; im.src = r.url; im.dataset.h = String(r.H); s2.body.append(im);
    const row = el('div', 're42-actions'); const a = el('a', 're42-btn', 'حفظ الصورة'); a.href = r.url; a.download = 'FINO99-mortgage.png'; row.append(a);
    if (navigator.canShare) btn(row, 'مشاركة الصورة', () => { const send = bl => { const f = new File([bl], 'FINO99-mortgage.png', { type: 'image/png' }); if (navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: 'https://www.fino99.com' }).catch(() => {}); else a.click(); }; if (r.savedBlob) send(r.savedBlob); else r.cv.toBlob(send); });
    s2.body.append(row); const op=waitOp||W.F99WaitCards.start('card',s2.ov);W.F99WaitCards.image(im,op,()=>s2.ov.isConnected,()=>toast('تعذر تحميل الصورة',true));return s2; }
  function sampleCase(c) { const RK = (c.military || {}).ranks || []; const rk = RK.find(r => r.name === 'عريف') || RK[0] || {}; const sb = (c.banks || [])[0];
    const data = { name: 'عميل تجريبي', sector: 'military', rank: rk.key, mil_entity: 'وزارة الدفاع', birth: { y: 1990, m: 3, d: 10 }, appoint: { y: 2011, m: 6, d: 1 }, basic: 6215, net: 9500, salary_bank: sb ? sb.id : null, supported: true, supportType: 'upfront', property: 'ready', obligations: [] };
    const inp = { sector: 'military', rank: rk.key, pilot: false, birth: data.birth, appoint: data.appoint, excludedMonths: 0, basic: 6215, grade: null, net: 9500, obligations: [], supported: true, supportType: 'upfront', property: 'ready', entity: 'وزارة الدفاع', mil_entity: 'وزارة الدفاع', etizaz: false, salary_bank: data.salary_bank };
    const dc = E().durationCard(inp, c); const plan = c.default_plan || 'fixed'; const R = E().compare(inp, c, { plan, months: dc.months, extend: dc.extend });
    return { R, data, months: dc.months, extend: dc.extend, plan, cfg: c, T: c.texts || {}, trial: false, why: R.results.length ? '' : 'لا توجد جهة مؤهلة في الحالة التجريبية' }; }
  async function launchCall(action, data) { if (typeof finoCentralAdminCall !== 'function') throw Error('اتصال المركزية غير متاح'); const r = await finoCentralAdminCall('f99r50_launch_owner', { p_action: action, p_data: data || {} });
    if (!r || !r.ok) throw Error((r && (r.reason || r.error)) || 'تعذر الاتصال بالمركزية'); if (r.data && r.data.ok === false) throw Error(r.data.reason || 'رفض الطلب'); return r.data; }
  async function archCall(action, data) { if (typeof finoCentralAdminCall !== 'function') throw Error('اتصال المركزية غير متاح'); const r = await finoCentralAdminCall('f99r54_archive_owner', { p_action: action, p_data: data || {} }); // r54
    if (!r || !r.ok) throw Error((r && (r.reason || r.error)) || 'تعذر الاتصال بالمركزية'); if (r.data && r.data.ok === false) throw Error(r.data.reason || 'رفض الطلب'); return r.data; }
  function toast(msg, bad) { const t = el('div', 're42-toast' + (bad ? ' bad' : ''), msg); D.body.append(t); setTimeout(() => t.remove(), 3200); }

  // =====================================================================
  //                               THE BOT
  // =====================================================================
  function openBot(opt) {
    const cfg = opt.cfg; const PROD = opt.product === 'transfer' ? 'transfer' : 'quote'; const TRC = cfg.transfer || {}; // r54
    const T = PROD === 'transfer' ? Object.assign({}, cfg.texts || {}, TRT, TRC.texts || {}) : (cfg.texts || {}); const trial = !!opt.trial;
    const S = { data: { obligations: [] }, months: null, extend: null, plan: cfg.default_plan || 'step', offers: {}, plans: {}, entity: null, history: [], showRest: false, metered: {}, cut: null, busy: false, meterP: {}, scn: 'now' };
    const REVIEW_CARDS107 = new WeakMap(); // each DOM recommendation owns its originating immutable audit handle/rank
    if (PROD === 'quote' && W.F99ReviewMortgage107) W.F99ReviewMortgage107.registerRe42(cfg);
    if (PROD === 'transfer') { S.plan = TRC.default_plan === 'step' ? 'step' : 'fixed'; S.trScn = 'only'; } // r54
    // r51: the entry captured when the bot opened (the platform heartbeat may clear it on a transient network failure while the overlay is open)
    const ENT0 = (() => { try { const e = typeof finoCentralRestoreEntry === 'function' ? finoCentralRestoreEntry() : null; return e && e.entryToken ? clone(e) : null; } catch (x) { return null; } })();
    // r48: an instalment type is offered only when enabled by the owner AND it has its own approved rates (no reuse of fixed rates for step)
    const IN = cfg.installments || {}; const anyRate = (b, p) => Object.values(((b.rates || {})[p]) || {}).some(v => Number(v) > 0); // r49: same approved margin unless the bank prices step separately
    const planHasRates = p => (trial && Number(IN.sim_rate) > 0) || (cfg.banks || []).some(b => (trial || !b.test) && b.active !== false && (anyRate(b, p) || (IN.same_margin !== false && !(p === 'step' && b.plan_pricing === 'separate') && anyRate(b, p === 'step' ? 'fixed' : 'step'))));
    const planOn = p => (p === 'fixed' ? cfg.plan_fixed_enabled !== false : cfg.plan_step_enabled !== false) && planHasRates(p);
    if (!planOn(S.plan) && planOn(S.plan === 'fixed' ? 'step' : 'fixed')) S.plan = S.plan === 'fixed' ? 'step' : 'fixed';
    const RD = cfg.reduce || {}; const cutOn = t => RD[t] !== false; const termOn = () => RD.term === true;
    const MG = PROD !== 'transfer'; const TP = cfg.term_policy || {}; const FIX = MG && TP.client_change !== true ? Math.max(12, Math.floor(Number(TP.fixed) || 240)) : 0; // r55: fixed package term for the client (owner may allow changes later)

    /* FINO99-MORT-JOURNEY-UI-V2 */
    // UI state only. No saved journeys, prior DOM/results or alternate financial authority.
    const J = { enabled: false, path: 'ref', exitNeeded: false, cards: null, defaultPlan: S.plan, access: typeof activeAccess==='undefined' ? null : activeAccess };
    const J_FIELDS = ['data','months','extend','plan','offers','plans','entity','history','showRest','cut','scn','custom','who','selfData','obMore','calPref','last','reviewRequestId107','reviewOriginal107','reviewHandle107','foSlot','follow','feeOk','foNew','q65Reason','atomicSig','atomicReceipts','metered','meterP'];
    function journeyCurrent() {
      if (!sh.ov.isConnected || (typeof activeAccess!=='undefined' && activeAccess!==J.access)) return false;
      try { const e=typeof finoCentralRestoreEntry==='function' ? finoCentralRestoreEntry() : null; return !!e && !!ENT0 && e.entryToken===ENT0.entryToken && (e.deviceId || '')===(ENT0.deviceId || ''); } catch (x) { return false; }
    }
    function journeyBlocked() {
      if (!journeyCurrent() || S.busy || S.resultsP107) return true;
      // Do not start under a native transient card/exit/renewal/last-use modal.
      if (D.querySelector('.re42-ov.re42-pick,.re42-ov.re42-img')) return true;
      try { return W.F99CalcCommit?.hasPending?.(ENT0) === true; } catch (e) { return true; }
    }
    function journeyDraw() {
      if (!J.enabled || !J.cards) return;
      const B=bal85(), expired=S.st85 && S.st85.ms != null && S.st85.ms <= 0;
      ['ref','custom'].forEach(kind => {
        const c=J.cards[kind], n=B ? (kind==='custom' ? B.cl : B.rl) : null;
        const available=kind!=='custom' || customOn();
        c.count.textContent=!available ? 'غير متاح' : 'المتبقي: ' + (n == null ? '—' : n);
        c.box.classList.toggle('on',J.path===kind);
        c.start.setAttribute('aria-pressed',J.path===kind ? 'true' : 'false');
        c.start.disabled=!available || !(n>0) || !!expired || journeyBlocked();
      });
    }
    function journeyUnavailable(kind) {
      const B=bal85();
      if (B && !B.rl && !B.cl) return out85();
      clearDock(); bot(kind==='custom' ? 'لا توجد حسبات متاحة في مسار النسبة من اختيارك. يمكنك اختيار احتساب مع الترشيح من أعلى الشاشة.' : 'لا توجد حسبات متاحة في مسار الترشيح. يمكنك اختيار احسب بنسبة من اختيارك من أعلى الشاشة.');
      journeyDraw(); scroll();
    }
    function journeyBegin() {
      try{if(PROD==='quote' && opt.mode==='client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('form_started',{service:'mortgage',step:J.path});}catch(_f99u103){}
      if (!(Q.name && Q.name.enabled !== false)) { bot(T.greeting || 'أهلًا بك'); need85(J.enabled ? J.path : 'ref',next); }
      else nameCard();
    }
    function journeySelect(kind) {
      if (!J.enabled || !['ref','custom'].includes(kind)) return;
      if (journeyBlocked()) { toast('أكمل تأكيد المحاولة الحالية قبل تبديل المسار.',true); return; }
      if (kind==='custom' && !customOn()) return;
      const allowed=() => { const B=bal85(); return !!B && (kind==='custom' ? B.cl : B.rl)>0 && !(S.st85 && S.st85.ms != null && S.st85.ms<=0); };
      if (!allowed()) return journeyUnavailable(kind);
      const begin=() => {
        // Recheck after the original before-last confirmation: never discard an unresolved request.
        if (journeyBlocked()) return;
        if (!allowed()) return journeyUnavailable(kind);
        J.exitNeeded=J.exitNeeded || !!S.last;
      try{if(PROD==='quote' && opt.mode==='client' && !trial && !opt.preview && !isOwner() && !!S.last) window.F99Usage103?.note?.('restart',{service:'mortgage',step:kind});}catch(_f99u103){} try{if(PROD==='quote' && opt.mode==='client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('select',{service:'mortgage',step:kind});}catch(_f99u103){}
        J.path=kind;
        // Current-run memory only. Keep native local request-ID storage, quotas, receipt transport,
        // same-ID pending envelopes, and session-wide last-use/renewal/exit acknowledgements intact.
        J_FIELDS.forEach(k => { delete S[k]; });
        Object.assign(S,{data:{obligations:[]},months:null,extend:null,plan:J.defaultPlan,offers:{},plans:{},entity:null,history:[],showRest:false,cut:null,scn:'now',custom:null,metered:{},meterP:{}});
        syncReadyLook(); log.replaceChildren(); log.hidden=false; sh.body.replaceChildren(log); clearDock(); durEl=null; resEl=null; sh.body.scrollTop=0;
        journeyDraw(); journeyBegin();
      };
      // Only the native last-use acknowledgement. No follow-offer, RPC, admission or result at start.
      last87(kind,begin);
    }
    function journeyInstall() {
      if (J.enabled || !sh.ov.isConnected) return;
      J.enabled=true; sh.ov.classList.add('re-mort-journey');
      const host=el('nav','re-mort-paths'); host.setAttribute('aria-label','مسار الحسبة العقارية'); J.cards={};
      [['ref','احتساب مع الترشيح'],['custom','احسب بنسبة من اختيارك']].forEach(([kind,title]) => {
        const box=el('section','re-mort-path'), count=el('span','re-mort-left'); count.setAttribute('aria-live','polite');
        box.append(el('strong','',title),count);
        const start=btn(box,'ابدأ',()=>journeySelect(kind),'re42-go re-mort-start');
        start.setAttribute('aria-label','ابدأ — '+title); box.dataset.path=kind; J.cards[kind]={box,count,start}; host.append(box);
      });
      /* FINO99-D1402-MORT-INTRO: decorative card; native starts remain authoritative */
      const intro1402=el('section','f14-intro');
      const icon1402=el('span','f14-house'); icon1402.setAttribute('aria-hidden','true'); icon1402.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 11 12 3l10 8M5 10v11h14V10M10 21v-7h4v7"/></svg>';
      intro1402.append(icon1402,el('h2','','اختر طريقة الاحتساب'),el('p','','رصيد كل مسار مستقل. ابدأ من الزر الخاص به.')); log.append(intro1402);
      sh.box.insertBefore(host,ST); journeyDraw(); draw85();
      // Native overlays are direct body children; repaint after close without polling or requests.
      const modalWatch=new MutationObserver(() => { if (!sh.ov.isConnected) modalWatch.disconnect(); else journeyDraw(); });
      modalWatch.observe(D.body,{childList:true});
      const x=sh.head.querySelector('.re42-x'), original=x && x.onclick;
      if (x && original) x.onclick=ev => {
        // A Boolean keeps the native exit warning after a fresh start; never restore prior content.
        if (!S.last && J.exitNeeded && !S.exitOk) return exitAsk();
        original(ev);
      };
    }
    function journeyBoot() {
      // r65:null, trial, owner/embedded preview, transfer and missing entry retain the original UI.
      if (!MG || opt.mode!=='client' || trial || opt.preview || isOwner() || !ENT0) return journeyBegin();
      Promise.resolve(S.q65P).then(() => {
        if (!sh.ov.isConnected) return;
        // An existing transport job needs original questions/recovery, not an empty locked selector.
        let pending=true; try { pending=W.F99CalcCommit?.hasPending?.(ENT0) === true; } catch (e) {}
        if (S.reviewPaid107===true && S.q65 && journeyCurrent() && !pending) journeyInstall(); else journeyBegin();
      },() => { if (sh.ov.isConnected) journeyBegin(); });
    }
    const fixMsg = () => tpl(String(T.term_fixed_msg || 'باقتك تدعم حاليًا مدة {months} شهرًا فقط، ولا تشمل تغيير المدة.').replace(/\{months\}/g, String(FIX)), S.data);
    const PLN = p => p === 'fixed' ? 'قسط ثابت' : (MG ? 'قسط متغير' : 'قسط متزايد'); const upOf = b => { const sa = b.sup || {}; return MG && sa.upfrontCounted && sa.upfront > 0 ? Number(sa.upfront) : 0; };
    D.querySelectorAll('.re42-ov.re42-bot').forEach(o => o.remove()); // r59: one chat only — a new chat never opens over an old one
    const sh = sheet(PROD === 'transfer' ? (TRC.title || 'تحويل المديونية العقارية') : 'احتساب التمويل العقاري فورًا', 're42-bot' + (PROD === 'transfer' ? ' re54-tr' : '')); const log = el('div', 're42-log'); const dock = el('div', 're42-dock'); sh.body.append(log); sh.box.append(dock); // r49: dock = footer above the keyboard
    try{if(opt.mode==='client'&&!trial&&!opt.preview&&!isOwner())W.F99Usage103?.enter(PROD==='transfer'?'transfer':'mortgage_quote',sh.body);}catch(_){}
      try{if(PROD==='quote' && opt.mode==='client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('open',{service:'mortgage',step:'service'});}catch(_f99u103){}
    /* FINO99-D1402-MORT-HEADER: additive native client presentation only */
    if (MG && opt.mode === 'client' && !trial && !opt.preview) {
      const mark1402 = el('span','f14-brand','FINO'); mark1402.dir='ltr'; mark1402.setAttribute('aria-hidden','true'); mark1402.append(el('b','','99')); sh.head.append(mark1402);
      const foot1402=el('footer','f14-foot'); const web1402=el('span','','www.fino99.com'); web1402.dir='ltr'; foot1402.append(web1402); sh.box.append(foot1402);
    }
    if (MG && opt.mode === 'client' && !trial && !opt.preview) sh.ov.setAttribute('data-f99-wait-copy', 'mortgage'); // F99WAIT-COPY-PAID-V1: normal paid quote view only
    { const x0 = sh.head.querySelector('.re42-x'); if (x0 && MG && opt.mode === 'client') x0.onclick = () => ((nativeMortgageCard() || J.enabled) && !paidExitReady() ? sh.ov.remove() : (S.last && !S.exitOk ? foGate(exitAsk) : sh.ov.remove())); } // r73: review → rating → exit (only after a result)
    const ST = el('div', 're59-st'); ST.hidden = true; sh.head.after(ST); const STAT = new WeakMap(); // r59: package bar (calculations / validity) on top of the chat
    const stDraw = d => { if (!d || d.ok !== true) return; const mx = Number(d.max_calculations) || 0, du = Number(d.duration_minutes) || 0, left = Math.max(0, Number(d.calculations_remaining) || 0); if (!mx && !du) return;
      const DA = typeof W.F99DurationAr === 'function' ? W.F99DurationAr : (m => m + ' دقيقة'), CA = typeof W.F99CalcCountAr === 'function' ? W.F99CalcCountAr : (n => n + ' حسبات'); if (!STAT.has(d)) STAT.set(d, Date.now());
      let ms = null; if (d.expires_at) { const st = Date.parse(d.server_time || '') || STAT.get(d); ms = Date.parse(d.expires_at) - (st + (Date.now() - STAT.get(d))); }
      if (MG) { S.st85 = { mx, left, ms }; return draw85(); } /* r85 */
      const ratio = Math.max(0, Math.min(1, mx ? left / mx : 1, ms != null && du ? Math.max(0, ms) / (du * 60000) : 1)); ST.innerHTML = ''; ST.hidden = false;
      ST.append(el('span', 're59-st-t', (du ? 'صلاحية الباقة: ' + DA(du) : '') + (du && mx ? ' | ' : '') + (mx ? 'عدد الحسبات: ' + CA(mx) : '')));
      const bar = el('span', 're59-st-m'); const fi = el('i'); fi.style.width = Math.round(ratio * 100) + '%'; bar.append(fi); ST.append(bar);
      if (mx) ST.append(el('span', 're59-st-l', left <= 0 ? 'انتهت الحسبات: 0 من ' + mx : 'المتبقي: ' + CA(left) + ' من ' + mx));
      if (ms != null && ms > 0) { const t = Math.floor(ms / 60000), h = Math.floor(t / 60), m = t % 60; ST.append(el('span', 're59-st-l', 'الوقت المتبقي: ' + (h ? h + ' ساعة' + (m ? ' و' : '') : '') + (m || !h ? m + ' دقيقة' : ''))); }
      ST.dataset.level = (mx && left <= 0) || (ms != null && ms <= 0) ? 'danger' : ratio < .34 ? 'warning' : 'normal'; };
    const draw85 = () => { const z = S.st85 || {}, q = S.q65; const mx = Number(z.mx) || 0, left = Math.max(0, Number(z.left) || 0); /* r87: one short row + its own bar per path; a bar moves only with a new counted result of that path */
      let tl = ''; if (z.ms != null && z.ms > 0) { const t = Math.floor(z.ms / 60000), h = Math.floor(t / 60), m = t % 60; tl = 'الوقت المتبقي: ' + (h ? h + ' ساعة' + (m ? ' و' : '') : '') + (m || !h ? m + ' دقيقة' : ''); }
      if (J.enabled) { journeyDraw(); ST.replaceChildren(); ST.hidden=!tl; ST.classList.remove('re87-st'); if (tl) ST.append(el('span','re87-tm',tl)); ST.dataset.level=z.ms != null && z.ms<=0 ? 'danger' : 'normal'; return; }
      const P = []; if (q) { const rm = Number(q.ref_max) || 0, cm = Number(q.custom_max) || 0, cOn = q.custom_enabled !== false && customOn() && cm > 0; if (rm > 0) P.push(['حسابات الترشيح', rm, Math.min(rm, Math.max(0, Number(q.ref_used) || 0))]); if (cOn) P.push(['حسابات إدخال النسبة بنفسك', cm, Math.min(cm, Math.max(0, Number(q.custom_used) || 0))]); }
      if (!P.length) { if (!mx) return; P.push(['حسابات باقتك', mx, Math.max(0, mx - left)]); } ST.innerHTML = ''; ST.hidden = false; ST.classList.add('re85-st', 're87-st'); let all = 0;
      P.forEach(([lb, m, u]) => { const l = m - u; all += l; const r = el('div', 're87-row' + (l <= 0 ? ' out' : '')); r.append(el('span', 're87-lb', lb + ': ' + (l <= 0 ? 'انتهت (0 من ' + m + ')' : 'المتبقي ' + l + ' من ' + m)));
        const bar = el('span', 're87-bar' + (m > 10 ? ' c' : '')); if (m > 10) { const b0 = el('b'); b0.style.width = Math.round(u / m * 100) + '%'; bar.append(b0); } else for (let k = 0; k < m; k++) bar.append(el('i', k < u ? 'on' : '')); r.append(bar);
        if (u > 0) r.append(el('span', 're87-dn', '✓ اكتملت الحسبة ' + (ORD87[u - 1] || 'رقم ' + u))); ST.append(r); }); if (tl) ST.append(el('span', 're87-tm', tl));
      ST.dataset.level = all <= 0 || (z.ms != null && z.ms <= 0) ? 'danger' : 'normal'; };
    const stRefresh = () => { if (opt.mode !== 'client') return; try { const p = typeof W.F99V22RefreshStatus === 'function' ? W.F99V22RefreshStatus() : null; Promise.resolve(p).then(d => stDraw(d || W.F99V22LatestStatus)).catch(() => {}); } catch (e) {} };
    stRefresh(); { const iv = setInterval(() => { if (!sh.ov.isConnected) return clearInterval(iv); stDraw(W.F99V22LatestStatus); }, 30000); }
    if (trial) sh.head.append(el('span', 're42-trial', 'وضع التجربة'));
    const Q65 = el('div', 're65-q'); Q65.hidden = true; ST.after(Q65); S.q65P = new Promise(z => setTimeout(() => Promise.resolve(q65Fetch()).then(z, z), 60)); /* r85 */ // r65: reference / client-rate counters shown separately
    if (MG) { const n85 = notice78(sh.box, sh.body, (cfg.banks || []).filter(b => b && !b.test && b.approved !== false && b.active !== false && b.included !== false)); if (n85) n85.classList.add('f99n85'); } /* r85: short neutral line, same content */ // r78: red notice outside the scrolling chat (never covers questions/results/buttons)
    if (opt.preview) sh.head.append(el('span', 're42-trial alt', opt.preview));
    // Ready-unit presentation only. With multiple eligible property types, wait for the confirmed property.
    const readyClientView = MG && opt.mode === 'client' && !trial && !opt.preview;
    const readyByDefault = readyClientView && !(cfg.properties || []).some(p => p && p.enabled !== false && p.hidden !== true && p.key !== 'ready');
    let readyVisible = false;
    function syncReadyLook() {
      const selected = S.data.property;
      const on = readyClientView && (selected ? selected === 'ready' : readyByDefault);
      if (readyVisible === on) return;
      readyVisible = on;
      if (on && !D.getElementById('f99-ready-look-css')) { const l = D.createElement('link'); l.id = 'f99-ready-look-css'; l.rel = 'stylesheet'; l.media = 'screen'; l.href = './extensions/fino99_ready_look.0654c05cd4e90ef5.css'; D.head.append(l); }
      sh.ov.classList.toggle('f99-ready-visual', on);
    }
    syncReadyLook();
    applyTheme(sh.ov, cfg.theme); // r51
    const OWN = (opt.mode === 'owner' && !opt.preview) || trial; // r51: technical details for the owner only (not in the client preview)
    // r49: smooth scroll — newest message fully visible (tall cards from their top), no jumps; keyboard-aware via visualViewport; dock is a footer
    const RM = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scroll = () => { requestAnimationFrame(() => requestAnimationFrame(() => { const b = sh.body, t = log.lastElementChild; if (!t) return; const max = b.scrollHeight - b.clientHeight;
      const want = t.offsetHeight > b.clientHeight - 16 ? Math.min(t.offsetTop - 8, max) : max; if (Math.abs(b.scrollTop - want) < 2) return;
      try { b.scrollTo({ top: want, behavior: RM ? 'auto' : 'smooth' }); } catch (e) { b.scrollTop = want; } })); };
    { const vv = W.visualViewport, ov = sh.ov; let lastH = 0; const CO84 = !!(W.matchMedia && W.matchMedia('(pointer: coarse)').matches); /* r84: typing on a touch screen = keyboard open */ const typing84 = () => { const a = D.activeElement; return CO84 && !!a && ov.contains(a) && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(button|checkbox|radio|submit|range|file|hidden)$/i.test(a.type || ''))); };
      const fit = ev => { if (!ov.isConnected) return cleanup(); const h = vv ? vv.height : W.innerHeight; ov.style.setProperty('--vvh', h + 'px'); ov.style.setProperty('--vvt', (vv ? vv.offsetTop : 0) + 'px');
        ov.classList.toggle('kb', (!!vv && (W.innerHeight - vv.height) > 120) || (MG && typing84())); if (Math.abs(h - lastH) > 40) { lastH = h; scroll(); } };
      const mo = new MutationObserver(() => { if (!ov.isConnected) cleanup(); });
      function cleanup() { if (vv) { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); } W.removeEventListener('resize', fit); if (!D.querySelector('.re42-ov.re42-bot')) D.documentElement.classList.remove('re42-lock'); mo.disconnect(); }
      mo.observe(D.body, { childList: true }); if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); } W.addEventListener('resize', fit);
      D.documentElement.classList.add('re42-lock'); fit(); dock.addEventListener('focusin', () => setTimeout(() => { lastH = 0; fit(); }, 320)); if (MG) { ov.addEventListener('focusin', ev => { if (nativeMortgageCard() && ev.target && ev.target.matches('.re42-bank,.re55-tg')) return; /* F99-LENDER-FOCUS-SCROLL-1252: no delayed chat scroll for a lender toggle */ if (typing84()) fit(); setTimeout(() => { lastH = 0; fit(); const nc = ev.target && ev.target.closest ? ev.target.closest('.re59-name') : null; if (nc) { try { nc.scrollIntoView({ block: 'start' }); } catch (e) {} } }, 350); }); ov.addEventListener('focusout', () => setTimeout(fit, 120)); } }
    const greetWord = () => { try { if (typeof W.F99SaudiGreetingWord === 'function') return W.F99SaudiGreetingWord(); } catch (e) {} let h = 0; try { h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Riyadh' }).format(new Date())) || 0; } catch (e) { h = new Date().getHours(); } return h < 12 ? 'صباح الخير' : 'مساء الخير'; }; // r58
    const bot = (txt, cls) => { const b = el('div', 're42-msg bot' + (cls ? ' ' + cls : '')); if (txt) b.textContent = txt; log.append(b); if (MG) { const p = log.querySelector('.re84-cur'); if (p) p.classList.remove('re84-cur'); b.classList.add('re84-cur'); } scroll(); return b; };
    const me = txt => { const b = el('div', 're42-msg me', txt); log.append(b); scroll(); };
    const clearDock = () => { dock.innerHTML = ''; };
    const sectors = () => (cfg.sectors || []).filter(s => s.enabled !== false);
    const isMil = () => S.data.sector === 'military';
    const rankObj = () => ((cfg.military || {}).ranks || []).find(r => r.key === S.data.rank);
    const entities = sec => (cfg.entities || []).filter(e => !e.sector || e.sector === sec).map(e => e.name);
    const Q = {}; (cfg.questions || []).forEach(q => { Q[q.key] = q; });
    const order = (cfg.questions || []).map(q => q.key);
    { const gi = order.indexOf('grade'); if (gi > -1) order.splice(gi, 1); } // r51: never asked (derived from rank + basic via the scale)
    { const oi = order.indexOf('obligations'); order.splice(oi < 0 ? order.length : oi + 1, 0, 'closing'); } // r51: optional full-closure path
    { const si = order.indexOf('support'), ci = order.indexOf('sector'); if (ci > -1 && si > ci + 1 && cfg.support_first !== false) { order.splice(si, 1); order.splice(ci + 1, 0, 'support'); } } // r50
    { const ei = order.indexOf('etizaz'); if (ei > -1) order.splice(ei, 1); const at = Math.max(order.indexOf('support'), order.indexOf('mil_entity')); order.splice(at < 0 ? order.length : at + 1, 0, 'etizaz'); } // r50: after sector+support+entity
    if (PROD === 'transfer') { ['support', 'etizaz', 'closing', 'property', 'obligations'].forEach(k => { const i = order.indexOf(k); if (i > -1) order.splice(i, 1); }); order.push('tr_bank', 'tr_payoff', 'tr_inst', 'tr_left', 'tr_sup', 'obligations'); } // r54
    if ((cfg.phone || {}).enabled === true) { const ni = order.indexOf('name'); order.splice(ni + 1, 0, 'phone'); } // r54: optional, off by default
    const visible = k => {
      if (k === 'phone') return (cfg.phone || {}).enabled === true; if (String(k).indexOf('tr_') === 0) return PROD === 'transfer'; // r54
      const d = S.data; if (Q[k] && Q[k].enabled === false && !['name', 'sector', 'birth', 'net'].includes(k) && !(isMil() && ['rank', 'mil_entity', 'appoint', 'basic'].includes(k))) return false;
      if (['rank', 'mil_entity'].includes(k)) return isMil();
      if (k === 'appoint' || k === 'basic') return isMil() && needRet(); // r51: only when the financing reaches retirement
      if (k === 'closing') return !!d.obl_done && !!overInfo() && d.obligations.some(o => o.type !== 'other' && o.type !== 'card' && !o.dec); /* r66 */
      if (k === 'pilot') { const r = rankObj(); return isMil() && r && r.group === 'officer' && Number(r.pilot_age) > 0; }
      if (k === 'grade') return false; // r51
      if (k === 'etizaz') return !!E().etizazEligible({ sector: d.sector, supported: d.supported === true, mil_entity: d.mil_entity, entity: d.mil_entity }, cfg); // r50: military + supported + MoD only
      if (k === 'employer') return !!d.sector && !isMil() && d.sector !== 'retired';
      if (k === 'property') return (cfg.properties || []).filter(p => p.enabled !== false && p.hidden !== true).length > 0;
      return true;
    };
    const answered = k => k === 'tr_sup' ? !!S.data.tr_sup_done : k === 'phone' ? !!S.data.phone_done : k === 'appoint' ? (S.data.appoint != null && S.data.excl_months != null) : k === 'obligations' ? !!S.data.obl_done : k === 'closing' ? !!S.data.close_done : k === 'support' ? S.data.supported != null : k === 'etizaz' ? S.data.etizaz != null : S.data[k] != null && S.data[k] !== '';
    // r51: does the chosen term reach retirement? (birth + rank only)
    function needRet() { const d = S.data; if (!isMil() || !d.birth || !d.rank) return true;
      try { const L = cfg.limits || {}; const p = E().profile(Object.assign(inp(), { appoint: null, basic: null, net: d.net || 1 }), cfg); const want = Math.min(Number(S.months || L.default_term || 240), Number(L.max_term || 300)); return p.R < Math.max(want, Number(L.default_term || 240)); } catch (e) { return true; } }
    // r51: SAMA 15/ب — current non-real-estate obligations above consumer_pct% (income below the second band)
    const r66x = () => { const R6 = cfg.r66 || {}, C = R6.car || {}, K = R6.card || {}; const p = Number(K.pct); /* r66: car hidden unless the owner enables it; credit card shown unless the owner hides it */
      return { carOn: MG ? C.enabled !== false : C.enabled === true, /* r85: car lease shown in the mortgage calculator unless the owner hides it */ fm: Math.max(1, Math.floor(Number(C.final_months) || 24)), carWarn: C.warn || R66_CAR_WARN, carColor: C.color || '#b42318', cardOn: K.enabled !== false, pct: p > 0 && p <= 100 ? p : 5, cardWarn: K.warn || R66_CARD_WARN, cardColor: K.color || '', scn: R6.default_scn === 'closed' ? 'closed' : 'now' }; };
    const r66sc = () => ((S.data.obligations || []).some(o => o.dec === 'close') ? r66x().scn : 'now');
    function CL() { const d = S.data; const a = (d.close || []).slice(); (d.obligations || []).forEach((o, i) => { if (o.dec === 'close' && !a.some(c => c.i === i)) a.push({ i, entity: '', payoff: null, k: o.type }); }); return a; } /* r66: car/card closure chosen by the client = conditional scenario only (never treated as closed) */
    function clientBox(R) { const C6 = r66cc(cfg); if (!C6.screen) return null; const d = S.data; const dt = el('details', 're42-info re66-cli'); dt.append(el('summary', '', 'تفاصيل العميل')); /* r66: folded on screen, full on the image */
      r66rows(d, cfg, R && R.profile, C6.f).forEach(([a, b]) => dt.append(kv(a, b)));
      if (C6.f.obligations) { dt.append(el('b', 're66-h', 'الالتزامات')); const cs = r66closed(d); ((d.obligations || []).length ? d.obligations.map((o, i) => r66obl(o, cs.has(i))) : ['لا توجد التزامات']).forEach(t => dt.append(el('div', 're42-st', t))); }
      const b = R && R.results && R.results[0]; if (C6.f.stages && b && b.stages) { dt.append(el('b', 're66-h', 'مراحل القسط العقاري — ' + b.name)); b.stages.forEach(st => dt.append(el('div', 're42-st', stLbl65(st) + ': ' + fmt2(st.raw != null ? st.raw : st.amount) + ' ريال'))); }
      return dt; }
    function overInfo() { const d = S.data; const net = Number(d.net); if (!(net > 0)) return null; const DP = cfg.dti_policy || {}; const cp = Number(DP.consumer_pct == null || DP.consumer_pct === '' ? 45 : DP.consumer_pct);
      if (E().dtiTier(net, DP) >= 3) return null; const ob = d.obligations.reduce((t, o) => t + (Number(o.months) > 0 ? Number(o.amount) || 0 : 0), 0); return ob > net * cp / 100 + 1e-9 ? { ob, net, cp } : null; }
    function scopedSupportChoice() {
      const d = S.data, local = E().readySupportChoices(inp(), cfg, { product: PROD });
      const monthly = local ? local.includes('monthly') : !!((cfg.support || {}).monthly_enabled && !(cfg.support_options || []).some(o => o.key === 'monthly' && o.enabled === false));
      if (!monthly) { d.supportType = 'upfront'; d.support_choice_done = true; return next(); }
      return choice('#وش نوع الدعم؟', [{ label: 'دعم مقدم', value: 'upfront' }, { label: 'دعم شهري', value: 'monthly' }], v => { d.supportType = v; d.support_choice_done = true; next(); });
    }
    function next() {
      syncReadyLook();
      // Keep the configured salary/property order; defer only the support subtype until both are known.
      const d = S.data;
      for (const k of order) if (visible(k) && !answered(k)) return ask(k);
      if (MG && cfg.ready_quote_support && d.supported === true && (d.property || !visible('property')) && Number(d.net) > 0 && d.support_choice_done !== true) return scopedSupportChoice();
      if (J.enabled) { const B=bal85(); if (B && (J.path==='custom' ? !B.cl : !B.rl)) return journeyUnavailable(J.path); if (J.path==='custom') return customStart(); }
      if (MG && !S.custom) { const B = bal85(); if (B && !B.rl) return B.cl > 0 ? customStart() : out85(); } /* r85: no reference calculation without reference balance */
      return durationCard();
    }
    const DEFQ = { close_q: 'هل عندك عقود تمويل تنوي إقفالها بالكامل قبل الحصول على التمويل العقاري؟', close_n: 'كم عقدًا تنوي إقفاله يا {name}؟', etizaz: 'هل أنت مستفيد من مبادرة اعتزاز السكنية؟', grade: 'كم رقم درجتك الحالية في رتبتك حسب سلم الرواتب؟ (نحتاجها لتقدير راتبك الأساسي عند التقاعد)', tr_bank: 'وش البنك الحالي لتمويلك العقاري يا {name}؟', tr_payoff: 'كم مبلغ السداد المبكر لتمويلك العقاري الحالي؟ (حسب خطاب المخالصة من بنكك)', tr_inst: 'كم قسطك العقاري الشهري الحالي؟', tr_left: 'كم شهر متبقي على تمويلك العقاري الحالي؟',
      tr_sup: 'هل تمويلك العقاري الحالي مدعوم بالدعم السكني الشهري؟', tr_keep: 'تبي تنقل تمويلك مع استمرار الدعم أو بدونه؟', tr_sm: 'كم قيمة الدعم الشهري الحالي؟', tr_sp: 'كم عدد الأشهر اللي صُرف فيها الدعم إلى الآن؟', tr_sl: 'كم المدة المتبقية لعقد الدعم بالأشهر؟',
      tr_po: 'كم مبلغ السداد المبكر لهذا التمويل الشخصي؟ (إذا تعرفه)', phone: 'رقم جوالك؟ (اختياري)', appoint_excl: 'هل لديك مدة لا تُحتسب في التقاعد؟ (غياب دون إجازة، أو إجازة بدون راتب عدا المرضية والدراسية، أو حرمان من الراتب) اكتب عدد الأشهر، أو اختر «لا يوجد».',
      // r82: «احسب بنسبتك الخاصة» questions (were shown as their keys: no text in the central list nor here)
      r65_bank: 'وش جهة التمويل اللي عطتك النسبة؟', r65_bank_name: 'وش اسم جهة التمويل؟', r65_rate: 'كم نسبة الربح اللي عطتك إياها جهة التمويل؟',
      r65_plan: 'وش نوع القسط في العرض اللي عطتك إياه جهة التمويل؟', r65_term: 'كم مدة التمويل اللي تبي تحسب عليها؟ (بالأشهر أو بالسنوات)' };
    const qText = k => String(k).charAt(0) === '#' ? String(k).slice(1) : tpl((Q[k] || {}).text || DEFQ[k] || k, S.data); // r51: '#' = literal question
    function choice(k, items, onPick, opt2) {
      clearDock(); bot(qText(k)); const wrap = el('div', 're42-choices' + (opt2 && opt2.grid ? ' grid' : ''));
      let done = false; const born = Date.now(); items.forEach(it => { const b = btn(wrap, '', () => { if (done || Date.now() - born < 400) return; done = true; wrap.querySelectorAll('button').forEach(z => { z.disabled = true; }); me(it.label); onPick(it.value); }, 're42-chip'); if (it.logo) b.append(it.logo); b.append(el('span', '', it.label)); });
      dock.append(wrap); scroll();
    }
    function textIn(k, type, onOk, ph, skip) {
      clearDock(); bot(qText(k)); const f = el('form', 're42-input'); const i = el('input'); i.type = 'text'; if (type === 'money' || type === 'int') i.inputMode = 'decimal'; i.placeholder = ph || ''; i.autocomplete = 'off';
      const go = btn(null, 'التالي', null, 're42-go'); go.type = 'submit'; f.append(i, go); const err = el('div', 're42-err'); dock.append(f, err);
      let sent = false; const born = Date.now(); if (skip) btn(dock, skip.label, () => { if (sent || Date.now() - born < 400) return; sent = true; me(skip.label); skip.fn(); }, 're42-skip');
      if (k === 'net') dock.append(el('div', 're42-muted re42-hint', T.net_hint || 'الراتب الصافي هنا: الأساسي بعد حسم التقاعد مع البدلات الثابتة، قبل خصم أقساط التمويلات.'));
      f.onsubmit = ev => { ev.preventDefault(); if (sent || Date.now() - born < 400) return; const v = i.value.trim(); const r = onOk(v); if (typeof r === 'string') { err.textContent = r; i.focus(); } else { sent = true; go.disabled = true; if (k === '#وش اسم الشخص اللي تبي تحسب له؟') { try { if (opt.mode === 'client' && !trial && !opt.preview && !isOwner()) W.F99Usage103?.identity?.({service:PROD === 'transfer' ? 'transfer' : 'mortgage',name:i.value,role:'beneficiary',source:'re42_other',archiveAllowed:()=>(cfg.archive||{}).enabled!==false}); } catch (_) {} } else if (k === 'name') { try { if (opt.mode === 'client' && !trial && !opt.preview && !isOwner()) W.F99Usage103?.identity?.({service:PROD === 'transfer' ? 'transfer' : 'mortgage',name:i.value,role:'entered_name',source:'re42_name_edit',archiveAllowed:()=>(cfg.archive||{}).enabled!==false}); } catch (_) {} } } };
      setTimeout(() => { try { i.focus({ preventScroll: true }); } catch (e) {} }, 60); scroll();
    }
    function dateIn(k, onOk) {
      clearDock(); bot(qText(k)); const wrap = el('div', 're42-date'); const src0 = S.data[k + '_src']; let cal = src0 ? src0.cal : (S.calPref || (isMil() ? 'hijri' : 'gregorian'));
      const tabs = el('div', 're42-seg'); const tG = btn(tabs, 'ميلادي', () => setCal('gregorian')); const tH = btn(tabs, 'هجري', () => setCal('hijri'));
      const row = el('div', 're42-drow'); const mk = (ph, n) => { const i = el('input'); i.type = 'text'; i.inputMode = 'numeric'; i.placeholder = ph; i.maxLength = n; row.append(i); return i; };
      const dd = mk('يوم', MG ? 2 : 4), mm = mk('شهر', MG ? 2 : 4), yy = mk('سنة', 4);
      const adv = (a, b2, hi) => a.addEventListener('input', ev => { if (ev && ev.inputType && ev.inputType.indexOf('delete') === 0) return; const v = digits(a.value).replace(/\D/g, ''); if (v.length >= 2 || (v.length === 1 && Number(v) > hi)) { try { b2.focus(); } catch (x) {} } }); if (MG) { adv(dd, mm, 3); adv(mm, yy, 1); } /* r83 (mortgage only): day → month → year automatically */
      const conv = el('div', 're42-conv'); const err = el('div', 're42-err');
      const ok = btn(null, 'اعتماد التاريخ', () => { if (ok.disabled) return; const g = read(); if (!g) { err.textContent = 'تحقق من اليوم والشهر والسنة'; return; } ok.disabled = true; const h = E().toHijri(g); S.calPref = cal; S.data[k + '_src'] = { cal, d: parseInt(digits(dd.value), 10), m: parseInt(digits(mm.value), 10), y: parseInt(digits(yy.value), 10) }; me(cal === 'hijri' ? gStr(h) + 'هـ (يوافق ' + gStr(g) + 'م)' : gStr(g) + 'م (يوافق ' + gStr(h) + 'هـ)'); onOk(g); }, 're42-go wide');
      wrap.append(tabs, row, conv, err, ok); dock.append(wrap);
      function read() {
        const d = parseInt(digits(dd.value), 10), m = parseInt(digits(mm.value), 10), y = parseInt(digits(yy.value), 10); if (!(d && m && y)) return null;
        if (cal === 'hijri') return E().fromHijri({ y, m, d }); const g = { y, m, d }; return E().validG(g) ? g : null;
      }
      function show() { const g = read(); err.textContent = ''; conv.textContent = g ? (cal === 'hijri' ? 'يوافق ' + gStr(g) + 'م' : 'يوافق ' + gStr(E().toHijri(g)) + 'هـ') : ''; }
      function setCal(c) { const g = read(); cal = c; tG.classList.toggle('on', c === 'gregorian'); tH.classList.toggle('on', c === 'hijri'); yy.placeholder = c === 'hijri' ? 'سنة (مثل 1410)' : 'سنة (مثل 1990)';
        if (g) { const v = c === 'hijri' ? E().toHijri(g) : g; dd.value = v.d; mm.value = v.m; yy.value = v.y; } show(); }
      [dd, mm, yy].forEach(i => i.addEventListener('input', show)); setCal(cal);
      if (src0) { dd.value = src0.d; mm.value = src0.m; yy.value = src0.y; show(); } else { const prev = S.data[k]; if (prev) { dd.value = prev.d; mm.value = prev.m; yy.value = prev.y; cal = 'gregorian'; setCal('gregorian'); } }
      scroll();
    }
    function ask(k) {
      const d = S.data;
      if (k === 'name') return textIn(k, 'text', v => { if (v.length < 2 || v.length > 40) return 'اكتب اسمك (حرفان على الأقل)'; d.name = v.replace(/[<>]/g, ''); me(d.name); bot(greetWord() + ' يا ' + first(d) + '، حياك الله.'); next(); }); // r58
      if (k === 'sector') return choice(k, sectors().map(s => ({ label: s.label, value: s.key })), v => { d.sector = v; if (MG && T['r65_note_' + v]) bot(T['r65_note_' + v], 're65-note'); next(); }); // r65: owner-editable sector note
      if (k === 'rank') return choice(k, ((cfg.military || {}).ranks || []).map(r => ({ label: r.name, value: r.key })), v => { d.rank = v; d.pilot = null; d.grade = null; next(); }, { grid: true });
      if (k === 'grade') { const sc = E().rankScale(rankObj(), cfg.military || {}) || { grades: 0 }; return textIn(k, 'int', v => { const n = money(v); if (!(Number.isInteger(n) && n >= 1 && n <= sc.grades)) return 'اكتب رقم الدرجة من 1 إلى ' + sc.grades; d.grade = n; me('الدرجة ' + n); next(); }, 'رقم الدرجة', { label: 'ما أعرف', fn: () => { d.grade = 0; next(); } }); }
      if (k === 'pilot') return choice(k, [{ label: 'نعم', value: true }, { label: 'لا', value: false }], v => { d.pilot = v; next(); });
      if (k === 'mil_entity' || k === 'employer') {
        const list = entities(k === 'mil_entity' ? 'military' : d.sector);
        const other = () => textIn(k, 'text', v => { if (v.length < 2) return 'اكتب اسم الجهة'; d[k] = v.slice(0, 80); me(d[k]); next(); }, 'اسم الجهة', k === 'employer' ? { label: 'تخطي', fn: () => { d[k] = '-'; next(); } } : null);
        if (!list.length) return other();
        return choice(k, list.map(n => ({ label: n, value: n })).concat([{ label: 'جهة أخرى', value: '__other' }]), v => { if (v === '__other') other(); else { d[k] = v; next(); } });
      }
      if (k === 'appoint') {
        const excl = () => textIn('appoint_excl', 'int', v => { const n = money(v); if (!(Number.isInteger(n) && n >= 0 && n <= 600)) return 'اكتب عدد الأشهر (رقم صحيح)'; d.excl_months = n; me(n ? n + ' شهر' : 'لا يوجد'); next(); }, 'عدد الأشهر', { label: 'لا يوجد', fn: () => { d.excl_months = 0; next(); } });
        if (d.appoint != null && d.excl_months == null) return excl();
        return dateIn(k, g => { d.appoint = g; d.excl_months = null; excl(); });
      }
      if (k === 'birth') return dateIn(k, g => { d.birth = g; next(); });
      if (k === 'net' || k === 'basic') return textIn(k, 'money', v => { const n = money(v); if (!(n >= 1000 && n <= 1000000)) return 'أدخل مبلغًا صحيحًا بالريال'; d[k] = n; if (MG && k === 'net' && cfg.ready_quote_support) d.support_choice_done = false; if (k === 'basic') d.grade = null; me(fmt(n) + ' ريال'); next(); }, 'المبلغ بالريال');
      if (k === 'salary_bank') {
        const list = (cfg.banks || []).filter(b => !b.test && b.salary !== false && b.active !== false && b.id !== 'OTHER');
        const items = list.map(b => ({ label: b.name, value: b.id, logo: logoBox(b) }));
        if (cfg.salary_other && cfg.salary_other.enabled) items.push({ label: 'بنك آخر', value: 'OTHER' });
        return choice(k, items, v => { d.salary_bank = v; next(); }, { grid: true });
      }
      if (k === 'support') {
        const items = [{ label: 'نعم، مدعوم', value: 'yes' }, { label: 'لا، غير مدعوم', value: 'no' }];
        // r50: «اعتزاز» is its own question (3 conditions), no longer a support type
        choice(k, items, v => {
          if (v === 'no') { d.supported = false; d.supportType = null; return next(); }
          if (v === 'etizaz') { d.supported = true; d.supportType = 'etizaz'; return next(); }
          d.supported = true; d.supportType = 'upfront';
          if (MG && cfg.ready_quote_support) { d.support_choice_done = false; return next(); }
          if ((cfg.support || {}).monthly_enabled && !((cfg.support_options || []).some(o => o.key === 'monthly' && o.enabled === false))) { clearDock(); bot('وش نوع الدعم؟'); const w = el('div', 're42-choices'); btn(w, 'دعم مقدم', () => { me('دعم مقدم'); d.supportType = 'upfront'; next(); }, 're42-chip'); btn(w, 'دعم شهري', () => { me('دعم شهري'); d.supportType = 'monthly'; next(); }, 're42-chip'); dock.append(w); scroll(); return; }
          next();
        });
        // The manual-rate journey keeps its original supported/unsupported policy.
        if (nativeMortgageCard() && !S.custom && (!J.enabled || J.path === 'ref')) {
          const unsupported = dock.querySelectorAll('.re42-choices .re42-chip')[1];
          unsupported.classList.add('na'); unsupported.disabled = true; unsupported.setAttribute('aria-disabled', 'true');
        }
        return;
      }
      if (k === 'etizaz') return choice(k, [{ label: 'نعم، مستفيد', value: true }, { label: 'لا، لست مستفيدًا', value: false }], v => { d.etizaz = v; next(); });
      if (k === 'property') { // r51
        clearDock(); bot(qText(k)); const w = el('div', 're42-choices grid re42-props'); const nt = el('p', 're42-note'); let done = false; const born = Date.now();
        (cfg.properties || []).filter(p => p.hidden !== true).forEach(p => { const on = p.enabled !== false;
          const b = btn(w, '', () => { if (done || Date.now() - born < 400) return; if (!on) { nt.textContent = tpl(T.product_unavailable || 'هذه الخدمة غير مشمولة باشتراكك الحالي', d); return; }
            done = true; w.querySelectorAll('button').forEach(z => { z.disabled = true; }); nt.textContent = ''; me(p.label); d.property = p.key; if (MG && cfg.ready_quote_support) d.support_choice_done = false; next(); }, 're42-chip ' + (on ? 'ok' : 'na'));
          b.append(el('span', '', p.label)); if (!on) { b.setAttribute('aria-disabled', 'true'); b.append(el('small', 're42-soon', MG ? tpl(T.product_unavailable || 'اشتراكك في الباقة الحالية لا يدعم هذا المنتج.', d) : 'غير متاح حاليًا')); } }); // r55
        dock.append(w, nt); scroll(); return; }
      if (k === 'phone') return textIn(k, 'int', v => { const n = digits(v); if (!/^(05\d{8}|9665\d{8})$/.test(n)) return 'اكتب رقم جوال صحيح (05xxxxxxxx)'; d.phone = n; d.phone_done = true; me(n); next(); }, '05xxxxxxxx', { label: 'تخطي', fn: () => { d.phone = null; d.phone_done = true; next(); } });
      if (k === 'tr_bank') { const list = (cfg.banks || []).filter(b => !b.test && b.active !== false && b.id !== 'OTHER');
        return choice(k, list.map(b => ({ label: b.name, value: b.id, logo: logoBox(b) })).concat([{ label: 'جهة أخرى', value: 'OTHER' }]), v => { d.tr_bank = v; next(); }, { grid: true }); }
      if (k === 'tr_payoff') return textIn(k, 'money', v => { const n = money(v); if (!(n >= 10000 && n <= 20000000)) return 'أدخل مبلغ السداد المبكر بالريال'; d.tr_payoff = n; me(fmt(n) + ' ريال'); next(); }, 'مبلغ السداد المبكر بالريال');
      if (k === 'tr_inst') return textIn(k, 'money', v => { const n = money(v); if (!(n >= 100 && n <= 500000)) return 'أدخل قيمة القسط الشهري'; d.tr_inst = n; me(fmt(n) + ' ريال'); next(); }, 'القسط الشهري الحالي بالريال');
      if (k === 'tr_left') return textIn(k, 'int', v => { const n = parseInt(digits(v), 10); if (!(n >= 1 && n <= 420)) return 'أدخل عدد الأشهر (1 إلى 420)'; d.tr_left = n; me(monthsTxt(n)); next(); }, 'عدد الأشهر المتبقية');
      if (k === 'tr_sup') return trSupport();
      if (k === 'obligations') return obligations();
      if (k === 'closing') return closing();
      next();
    }
    function trSupport() { // r54: continuation of the monthly support is conditional; the simulation is internal until the owner enables it for clients
      const d = S.data; const SR = TRC.support_remain || {}; const simOK = (opt.mode === 'owner' && !opt.preview) || trial || SR.client_enabled === true;
      const fin = () => { d.tr_sup_done = true; next(); };
      const askSL = () => textIn('tr_sl', 'int', v => { const m = parseInt(digits(v), 10); if (!(m >= 1 && m <= 420)) return 'أدخل عدد الأشهر (1 إلى 420)'; d.tr_sl = m; me(monthsTxt(m)); fin(); }, 'عدد الأشهر المتبقية', { label: 'نفس المدة المتبقية للتمويل', fn: () => { d.tr_sl = d.tr_left; fin(); } });
      const askSP = () => textIn('tr_sp', 'int', v => { const n = parseInt(digits(v), 10); if (!(n >= 0 && n <= 420)) return 'أدخل عدد الأشهر (رقم صحيح)'; d.tr_sp = n; me(n ? monthsTxt(n) : 'لا يوجد'); askSL(); }, 'عدد الأشهر المصروفة', { label: 'لا يوجد', fn: () => { d.tr_sp = 0; askSL(); } });
      const askSM = () => textIn('tr_sm', 'money', v => { const a = money(v); if (!(a > 0 && a <= 50000)) return 'أدخل قيمة الدعم الشهري بالريال'; d.tr_sm = a; me(fmt(a) + ' ريال'); askSP(); }, 'الدعم الشهري بالريال');
      choice('tr_sup', [{ label: 'نعم، مدعوم', value: true }, { label: 'لا، غير مدعوم', value: false }], v => { d.tr_supported = v; d.tr_keep = false; d.tr_sm = d.tr_sp = d.tr_sl = null;
        if (!v) return fin();
        bot(T.tr_keep_note || 'استمرار الدعم بعد نقل التمويل مشروط بموافقة الجهات المختصة (صندوق التنمية العقارية) والبنك الجديد، والحسبة تقديرية.', 'warn');
        if (!simOK) { bot(T.tr_keep_off || 'احتساب استمرار الدعم بعد النقل غير متاح حاليًا، وبنعرض لك الحسبة بدون احتساب الدعم.'); return fin(); }
        choice('tr_keep', [{ label: 'النقل مع استمرار الدعم', value: true }, { label: 'النقل بدون الدعم', value: false }], k2 => { d.tr_keep = k2; if (!k2) return fin(); askSM(); });
      });
    }
    function obligations() {
      const d = S.data; const X6 = r66x(); const TYPES = MG ? [['personal', 'تمويل شخصي']].concat(X6.carOn ? [['car', 'تمويل تأجيري (سيارة)']] : [], [['company', 'التزام شركة تمويل']], X6.cardOn ? [['card', 'بطاقة ائتمانية']] : [], [['other', 'التزام شهري آخر']]) /* r85 */ : [['personal', 'تمويل شخصي'], ['company', 'التزام شركة تمويل']].concat(X6.carOn ? [['car', 'تمويل سيارة']] : [], X6.cardOn ? [['card', 'بطاقة ائتمانية']] : [], [['other', 'التزام شهري آخر']]); /* r66 */
      if (MG && d.obligations.length && !S.obMore) return choice('#' + tpl('عندك التزام ثاني يا {name}؟', d), [{ label: 'نعم', value: true }, { label: 'لا', value: false }], v => { if (v) { S.obMore = true; return obligations(); } d.obl_done = true; next(); }); /* r85: after each obligation; the same type can be added again */
      S.obMore = false; clearDock(); bot(d.obligations.length ? (MG ? 'وش نوع الالتزام؟' : 'تبي تضيف التزامًا آخر؟') : qText('obligations'));
      const w = el('div', 're42-choices');
      let used = false; const born = Date.now(); TYPES.forEach(([t, l]) => btn(w, l, () => { if (used || Date.now() - born < 400) return; used = true; me(l); addOne(t, l); }, 're42-chip' + (MG && t === 'personal' ? ' re85-p1' : '')));
      btn(w, d.obligations.length ? 'انتهيت من الالتزامات' : 'ما عندي التزامات', () => { if (used || Date.now() - born < 400) return; used = true; me(d.obligations.length ? 'انتهيت' : 'ما عندي التزامات'); d.obl_done = true; next(); }, 're42-chip end');
      dock.append(w); scroll();
      function askPO(o) { textIn('tr_po', 'money', v => { const a = money(v); if (!(a > 0 && a <= 5000000)) return 'أدخل المبلغ بالريال'; o.payoff = a; me(fmt(a) + ' ريال'); obligations(); }, 'مبلغ السداد المبكر بالريال', { label: 'ما أعرف', fn: () => { o.payoff = null; obligations(); } }); } // r54
      function warn6(col) { const m = log.querySelectorAll('.re42-msg.bot'); const b = m[m.length - 1]; if (!b) return; b.classList.add('warn', 're66-warn'); if (/^#[0-9a-f]{6}$/i.test(col || '')) { b.style.color = col; b.style.borderColor = col; b.style.background = col + '12'; } } /* r66: owner colour */
      function carFinal(o) { const X6 = r66x(); /* r66: optional final (balloon) payment, spread over fm months right after the monthly instalments */
        choice('#هل على السيارة دفعة أخيرة؟', [{ label: 'نعم', value: true }, { label: 'لا', value: false }], v => { if (!v) { o.final = 0; return obligations(); }
          textIn('#كم مبلغ الدفعة الأخيرة للسيارة؟', 'money', x => { const a = money(x); if (!(a > 0 && a <= 5000000)) return 'أدخل المبلغ بالريال'; me(fmt(a) + ' ريال'); o.final = a; o.final_months = X6.fm; const n = Number(o.months);
            bot('احتسبنا الدفعة الأخيرة مبدئيًا ' + fmt2(a / X6.fm) + ' ريال شهريًا لمدة ' + monthsTxt(X6.fm) + '، من الشهر ' + (n + 1) + ' إلى الشهر ' + (n + X6.fm) + ' بعد انتهاء أقساط السيارة مباشرة.');
            choice('#' + tpl(X6.carWarn, d), [{ label: 'أعرف ذلك، واحسب على التزاماتي الحالية', value: 'keep' }, { label: 'بسدد السيارة وبقفل عقدها قبل بدء التمويل العقاري', value: 'close' }], v2 => {
              if (v2 === 'keep') { o.dec = 'keep'; o.ack = new Date().toISOString(); return obligations(); }
              choice('#يعني بتسدد السيارة بالكامل وتقفل عقدها قبل بدء التمويل العقاري، صحيح؟', [{ label: 'نعم، صحيح', value: true }, { label: 'لا، احسب على التزاماتي الحالية', value: false }], ok6 => { o.dec = ok6 ? 'close' : 'keep'; o.ack = new Date().toISOString();
                if (ok6) { S.scn = X6.scn; bot('تمام. بنعرض لك حسبتك على التزاماتك الحالية، وحسبة مشروطة بعد إغلاق السيارة. النتيجة مشروطة بإثبات السداد وإغلاق العقد فعليًا قبل التمويل العقاري.'); } obligations(); }); });
            warn6(X6.carColor); }, 'مبلغ الدفعة الأخيرة بالريال'); }); }
      function addCard(l) { const X6 = r66x(); /* r66: estimated monthly obligation = owner % of the credit limit (not a rule for all banks) */
        textIn('#كم الحد الائتماني للبطاقة؟', 'money', v => { const lim = money(v); if (!(lim > 0 && lim <= 5000000)) return 'أدخل الحد الائتماني بالريال'; me(fmt(lim) + ' ريال');
          const a = Math.round(lim * X6.pct) / 100; d.obligations.push({ type: 'card', label: l, amount: a, months: 600, limit: lim, pct: X6.pct }); const o = d.obligations[d.obligations.length - 1];
          bot('تمت إضافة: ' + l + ' — التزام شهري تقديري ' + fmt2(a) + ' ريال (' + X6.pct + '% من الحد الائتماني). النسبة تقديرية وتختلف حسب سياسة كل بنك.');
          choice('#' + tpl(X6.cardWarn, d), [{ label: 'أعرف ذلك، واحسب مع البطاقة', value: 'keep' }, { label: 'بقفل البطاقة قبل بدء التمويل العقاري', value: 'close' }], v2 => { o.dec = v2; o.ack = new Date().toISOString();
            if (v2 === 'close') { S.scn = X6.scn; bot('تمام. بنعرض لك حسبتك الحالية مع البطاقة، وحسبة مشروطة بعد إغلاقها. الحسبة مشروطة بإغلاق البطاقة فعليًا قبل التمويل العقاري.'); } obligations(); });
          warn6(X6.cardColor); }, 'الحد الائتماني بالريال'); }
      function addOne(t, l) { if (t === 'card') return addCard(l); /* r66 */
        textIn('#كم قسط «' + l + '» الشهري؟', 'money', v => { // r51
          const a = money(v); if (!(a > 0 && a <= 500000)) return 'أدخل قيمة القسط الشهري';
          me(fmt(a) + ' ريال'); clearDock(); bot('كم شهر متبقي على «' + l + '»؟');
          const f = el('form', 're42-input'); const i = el('input'); i.type = 'text'; i.inputMode = 'numeric'; i.placeholder = 'عدد الأشهر المتبقية';
          const g = btn(null, 'إضافة', null, 're42-go'); g.type = 'submit'; f.append(i, g); const err = el('div', 're42-err'); dock.append(f, err);
          f.onsubmit = ev => { ev.preventDefault(); if (g.disabled) return; const m = parseInt(digits(i.value), 10); if (!(m >= 1 && m <= 600)) { err.textContent = 'أدخل عدد الأشهر (1 إلى 600)'; return; } g.disabled = true;
            d.obligations.push({ type: t, label: l, amount: a, months: m }); me(monthsTxt(m)); bot('تمت إضافة: ' + l + ' — ' + fmt(a) + ' ريال لمدة ' + monthsTxt(m)); if (t === 'car') return carFinal(d.obligations[d.obligations.length - 1]); /* r66 */ if (PROD === 'transfer' && t === 'personal') return askPO(d.obligations[d.obligations.length - 1]); obligations(); };
          setTimeout(() => { try { i.focus({ preventScroll: true }); } catch (e) {} }, 60); scroll();
        }, 'قيمة القسط الشهري بالريال');
        const last = log.lastElementChild; if (last) last.textContent = 'كم قسط «' + l + '» الشهري؟';
      }
    }
    function closing() { // r55: high non-mortgage obligations → review the contracts (count + details), pick the ones the client can fully close, confirm, then current vs conditional calculation (never treated as closed)
      const d = S.data; const BK = (cfg.banks || []).filter(b => !b.test && b.active !== false && b.id !== 'OTHER'); const TY = { personal: 'تمويل شخصي', company: 'التزام شركة تمويل' };
      const fin = () => d.obligations.map((o, i) => ({ o, i })).filter(x => x.o.type !== 'other' && x.o.type !== 'card' && !x.o.dec); /* r66 */ const rev = [];
      choice('#' + tpl(T.close_warn || 'يا {name}، التزاماتك الحالية مرتفعة، وقد تؤثر على قبول طلبك لدى جهات التمويل. تبي نراجع العقود اللي تقدر تقفلها بالكامل ونحسب لك الفرق؟', d), [{ label: 'نعم، نراجعها', value: true }, { label: 'لا، كمّل بوضعي الحالي', value: false }], v => {
        if (!v) { d.close = []; d.close_done = true; S.scn = r66sc(); return next(); }
        const n = Math.max(1, fin().length); const opts = []; for (let k = n; k <= n + 3; k++) opts.push({ label: String(k), value: k });
        choice('#كم عدد عقود التمويل اللي عندك حاليًا؟' + (fin().length ? ' (سجّلت منها ' + fin().length + ' في التزاماتك)' : ''), opts, N => one(0, N));
      });
      { const m = log.querySelectorAll('.re42-msg.bot'); if (m.length) m[m.length - 1].classList.add('warn'); }
      function one(j, N) { if (j >= N) return review(); const ex = fin()[j];
        if (ex) { bot('العقد ' + (j + 1) + ': ' + ex.o.label + ' — قسط ' + fmt(ex.o.amount) + ' ريال — متبقي ' + monthsTxt(ex.o.months)); return ent(ex.i, j, N); }
        choice('#العقد ' + (j + 1) + ': وش نوعه؟', [{ label: TY.personal, value: 'personal' }, { label: TY.company, value: 'company' }], t => {
          textIn('#كم قسط «' + TY[t] + '» الشهري؟', 'money', v => { const a = money(v); if (!(a > 0 && a <= 500000)) return 'أدخل قيمة القسط الشهري'; me(fmt(a) + ' ريال');
            textIn('#كم شهر متبقي على هذا العقد؟', 'int', v2 => { const m = parseInt(digits(v2), 10); if (!(m >= 1 && m <= 600)) return 'أدخل عدد الأشهر (1 إلى 600)'; me(monthsTxt(m));
              d.obligations.push({ type: t, label: TY[t], amount: a, months: m }); ent(d.obligations.length - 1, j, N); }, 'عدد الأشهر المتبقية'); }, 'قيمة القسط الشهري بالريال'); }); }
      function ent(i, j, N) { const o = d.obligations[i];
        choice('#وش جهة «' + o.label + '» (' + fmt(o.amount) + ' ريال شهريًا)؟', BK.map(b => ({ label: b.name, value: b.name, logo: logoBox(b) })).concat([{ label: 'جهة أخرى', value: 'جهة أخرى' }]), v => {
          textIn('#كم مبلغ السداد المبكر لهذا العقد؟ (إذا تعرفه)', 'money', v2 => { const a = money(v2); if (!(a > 0 && a <= 5000000)) return 'أدخل المبلغ بالريال'; me(fmt(a) + ' ريال'); rev.push({ i, entity: v, payoff: a }); one(j + 1, N); }, 'مبلغ السداد المبكر بالريال', { label: 'ما أعرف', fn: () => { rev.push({ i, entity: v, payoff: null }); one(j + 1, N); } });
        }, { grid: true }); }
      function review() { clearDock();
        const line = r => { const o = d.obligations[r.i]; return o.label + ' — ' + r.entity + ' — قسط ' + fmt(o.amount) + ' ريال — متبقي ' + monthsTxt(o.months) + (r.payoff ? ' — سداد مبكر ' + fmt(r.payoff) + ' ريال' : ''); };
        bot('عقودك اللي ذكرتها:\n' + rev.map((r, k) => (k + 1) + ') ' + line(r)).join('\n')); bot('أي عقد تقدر تسدده بالكامل وتنهيه؟ (تقدر تختار أكثر من عقد)');
        const w = el('div', 're42-choices grid re55-multi'); const sel = new Set(); let done = false; const born = Date.now();
        const ok = btn(null, 'تأكيد الاختيار', () => { if (done || !sel.size) return; done = true; w.querySelectorAll('button').forEach(z => { z.disabled = true; }); ok.disabled = true; const pick = rev.filter((r, k) => sel.has(k)); me(pick.map(r => d.obligations[r.i].label + ' — ' + r.entity).join('، ')); confirmPick(pick); }, 're42-go wide'); ok.disabled = true;
        rev.forEach((r, k) => { const o = d.obligations[r.i]; const b = btn(w, '', () => { if (done || Date.now() - born < 400) return; if (sel.has(k)) sel.delete(k); else sel.add(k); b.classList.toggle('on', sel.has(k)); b.setAttribute('aria-pressed', sel.has(k) ? 'true' : 'false'); ok.disabled = !sel.size; }, 're42-chip'); b.setAttribute('aria-pressed', 'false'); b.append(el('span', '', (k + 1) + ') ' + o.label + ' — ' + r.entity + ' — ' + fmt(o.amount) + ' ريال')); });
        const none = btn(null, 'ما أقدر أقفل أي عقد', () => { if (done) return; done = true; me('ما أقدر أقفل أي عقد'); d.close = []; d.close_done = true; S.scn = r66sc(); next(); }, 're42-skip');
        dock.append(w, ok, none); scroll(); }
      function confirmPick(pick) { const po = pick.reduce((t, r) => t + (Number(r.payoff) || 0), 0);
        choice('#بنحسب لك حسبتين: وضعك الحالي، وحسبة مشروطة بعد إقفال ' + (pick.length === 1 ? 'العقد المختار' : pick.length + ' عقود') + ' بالكامل (' + pick.map(r => d.obligations[r.i].label + ' — ' + r.entity).join('، ') + ')' + (po > 0 ? '، ومبلغ سدادها المبكر ' + fmt(po) + ' ريال تسدده قبل التمويل وليس جزءًا منه' : '') + '. السيناريو تقديري، ولا يُعتبر أي عقد مقفلًا حتى يتم إقفاله فعليًا. نعتمد؟', [{ label: 'تأكيد', value: true }, { label: 'تعديل الاختيار', value: false }], v => {
          if (!v) return review(); d.close = pick.map(r => ({ i: r.i, entity: r.entity, payoff: r.payoff })); d.close_done = true; S.scn = r66sc(); next(); }); }
    }
    // ---------- engine input ----------
    function inp() {
      const d = S.data;
      return { sector: d.sector, rank: d.rank, pilot: !!d.pilot, birth: d.birth, appoint: d.appoint, excludedMonths: d.excl_months || 0, basic: d.basic, grade: d.grade || null, net: d.net,
        obligations: d.obligations.map(o => ({ type: o.type, amount: o.amount, months: o.months, payoff: o.payoff || null, final: Number(o.final) || 0, final_months: o.final_months || 0 })), /* r66 */ supported: !!d.supported, supportType: d.supportType || 'upfront',
        property: d.property || 'ready', entity: (d.mil_entity && d.mil_entity !== '-') ? d.mil_entity : (d.employer && d.employer !== '-' ? d.employer : null), salary_bank: d.salary_bank, mil_entity: (d.mil_entity && d.mil_entity !== '-') ? d.mil_entity : null, etizaz: PROD !== 'transfer' && d.etizaz === true,
        transfer: PROD === 'transfer' ? { supported: d.tr_supported, bank: d.tr_bank, payoff: d.tr_payoff, inst: d.tr_inst, left: d.tr_left } : undefined };
    }
    // ---------- duration card ----------
    let durEl = null, resEl = null;
    function durationCard() {
      clearDock(); if (resEl) { resEl.remove(); resEl = null; }
      let dc; try { dc = E().durationCard(Object.assign(inp(), FIX ? { months: FIX, extend: true } : { months: S.months == null ? Number((cfg.limits || {}).default_term || 300) : S.months, extend: S.extend }), cfg); }
      catch (e) { bot(ERR[e.message] || 'تحقق من البيانات: ' + e.message, 'warn'); return editMenu(); }
      if (FIX) { const p0 = dc.profile; S.months = FIX; S.extend = !!(p0.extendAllowed && p0.R > 0 && p0.R < FIX); } else if (S.extend == null) S.extend = dc.extend; // r55
      if (PROD === 'transfer' && S.data.tr_keep) { const SR = TRC.support_remain || {}; const L = Math.floor(Number(S.data.tr_left) || 0); // r54: not beyond the old contract unless documented + approved by the owner
        if (!(SR.allow_extend === true && String(SR.source || '').trim()) && L >= 12 && dc.months > L) { dc.months = L; dc.cap = Math.min(dc.cap, L); dc.keepCut = L; } }
      if (durEl) durEl.remove(); durEl = el('div', 're42-card re42-dur'); log.append(durEl);
      durEl.append(el('h3', '', tpl(T.duration_title || 'مدة التمويل لك يا {name}', S.data)));
      const big = el('div', 're42-big'); const bm = el('b', '', String(dc.months)); big.append(bm, el('span', '', ' شهر')); const yr = el('div', 're42-years', durTxt(dc.months)); durEl.append(big, yr);
      { const pq = dc.profile; if (pq.sector === 'military' && S.extend && pq.R > 0 && pq.R < dc.months) { // r49: extended term — retirement split
          const rm = el('div', 're42-retmsg'); rm.append(el('p', '', 'يا ' + (S.data.name || '') + '، باقي على تقاعدك ' + durTxt(pq.R) + '، ومدة تمويلك المختارة تمتد بعد التقاعد.'),
            el('p', 're42-muted', (pq.retireDate ? 'تاريخ التقاعد المتوقع: ' + gStr(E().toHijri(pq.retireDate)) + 'هـ (' + gStr(pq.retireDate) + 'م). ' : '') + 'أشهر التمويل قبل التقاعد: ' + monthsTxt(pq.R) + '، وبعده: ' + monthsTxt(dc.months - pq.R) + '.'));
          if (!FIX) btn(rm, 'تقدر تقلل المدة من هنا', () => { const t = durEl.querySelector('.re42-slider,.re42-locked'); if (!t) return; try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} const lb = t.querySelector('button'); if (!termOn() && lb) lb.click(); }, 're42-link');
          durEl.append(rm); } }
      if (FIX && dc.cap < FIX) { const p0 = dc.profile; const ageEnd = Number((cfg.limits || {}).max_age_end || 70); bm.textContent = String(FIX); yr.textContent = durTxt(FIX); // r55: not eligible — no automatic shortening, no result
        durEl.append(el('p', 're42-warn', tpl(p0.monthsToMaxAge < FIX ? 'نعتذر يا {name}، عمرك عند نهاية مدة الباقة (' + FIX + ' شهرًا) سيتجاوز الحد الأعلى لعمر نهاية التمويل (' + ageEnd + ' سنة)، لذلك لا تنطبق عليك مدة الباقة الحالية. لم نغيّر المدة ولم نحسب نتيجة، ولم تُخصم أي حسبة.' : 'نعتذر يا {name}، المدة المتبقية حتى تقاعدك أقل من مدة الباقة (' + FIX + ' شهرًا) والتمويل بعد التقاعد غير متاح لحالتك، لذلك لا تنطبق عليك مدة الباقة الحالية. لم نغيّر المدة ولم نحسب نتيجة، ولم تُخصم أي حسبة.', S.data)));
        return editMenu(); }
      if (dc.cap < 12) { durEl.append(el('p', 're42-warn', 'المدة المتاحة لحالتك أقل من الحد الأدنى للتمويل العقاري حاليًا. تقدر تعدّل بياناتك.')); return editMenu(); }
      if (dc.extendShown && !FIX) {
        const lab = el('label', 're42-switch'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!S.extend; lab.append(cb, el('span', '', T.extend_label || 'تمويل يمتد إلى بعد التقاعد'));
        cb.onchange = () => { S.extend = cb.checked; S.months = null; durationCard(); }; durEl.append(lab);
      }
      const termMsg = tpl(T.term_reduce_unavailable || 'نعتذر منك يا {name}، تقليل المدة غير متاح حاليًا ضمن اشتراكك', S.data);
      const sl = el('div', 're42-slider'); sl.append(el('span', 're42-sl-lab', T.reduce_label || 'تقليل المدة'));
      const r = el('input'); r.type = 'range'; r.min = String(Math.max(12, Math.min(dc.minTerm || 60, dc.cap))); r.max = String(dc.cap); r.step = '1'; r.value = String(dc.months); r.setAttribute('aria-label', 'مدة التمويل بالأشهر');
      const steps = el('div', 're42-steps'); const upd = v => { v = Math.max(Number(r.min), Math.min(Number(r.max), v)); r.value = String(v); bm.textContent = String(v); yr.textContent = durTxt(v); };
      btn(steps, '−12', () => upd(Number(r.value) - 12), 're42-mini'); btn(steps, '−1', () => upd(Number(r.value) - 1), 're42-mini'); btn(steps, '+1', () => upd(Number(r.value) + 1), 're42-mini'); btn(steps, '+12', () => upd(Number(r.value) + 12), 're42-mini');
      r.oninput = () => upd(Number(r.value)); sl.append(r, steps);
      if (termOn() && !FIX) durEl.append(sl); else if (!FIX) { const lk = el('div', 're42-locked'); btn(lk, FIX ? 'تغيير المدة' : (T.reduce_label || 'تقليل المدة'), () => { lk.querySelector('p') || lk.append(el('p', 're42-note', FIX ? fixMsg() : termMsg)); }, 're42-mini'); durEl.append(lk); }
      if (dc.corrected && !FIX) durEl.append(el('p', 're42-note', 'عدّلنا المدة تلقائيًا لتناسب عمرك وحالتك الوظيفية.'));
      if (dc.keepCut) durEl.append(el('p', 're42-note', 'مع استمرار الدعم لا تتجاوز مدة التمويل الجديد المدة المتبقية لعقدك الحالي (' + monthsTxt(dc.keepCut) + ').'));
      const pr = dc.profile; const info = el('details', 're42-info'); info.append(el('summary', '', 'تفاصيل حالتك'));
      const add = (a, b) => { const row = el('div', 're42-kv'); row.append(el('span', '', a), el('b', '', b)); info.append(row); };
      add('العمر الحالي', durTxt(pr.ageMonths)); if (MG && S.data.sector === 'military' && S.data.mil_entity) add('القطاع والجهة', 'عسكري — ' + S.data.mil_entity); // r65
      if (pr.retireDate) add('تاريخ التقاعد المتوقع', gStr(E().toHijri(pr.retireDate)) + 'هـ — ' + gStr(pr.retireDate) + 'م');
      if (pr.retireDate || pr.sector === 'military') add('المتبقي للتقاعد', pr.R ? durTxt(pr.R) : 'بلغت سن التقاعد');
      if (pr.sector === 'military' && pr.pension != null && S.extend && pr.R < dc.months) { add('أشهر التمويل قبل التقاعد / بعده', pr.R + ' / ' + (dc.months - pr.R)); if (OWN) { add('الراتب الأساسي المتوقع عند التقاعد', fmt2(pr.basic) + ' ريال'); add('المعاش التقاعدي التقديري', fmt2(pr.pension) + ' ريال'); } } // r58
      if (OWN && pr.sector === 'military' && !pr.pensionSkipped) { const ob = el('div', 're42-owner'); ob.append(el('b', '', 'للمالك فقط'));
        const oa = (a, b) => { const row = el('div', 're42-kv'); row.append(el('span', '', a), el('b', '', b)); ob.append(row); };
        oa('الخدمة المحتسبة الآن / عند التقاعد', pr.serviceNow + ' / ' + pr.serviceAtRet + ' شهر' + (pr.serviceCalendar === 'hijri' ? ' (هجري)' : '')); if (pr.excl) oa('مدة غير محتسبة (م6)', durTxt(pr.excl)); oa('سن التقاعد للرتبة', yearsTxt(pr.retireAge)); oa('الأساسي الحالي', fmt(pr.basicCurrent) + ' ريال');
        const sc = pr.basicMethod === 'scale' || pr.basicMethod === 'scale_grade'; if (sc) oa('الدرجة الآن ← عند التقاعد', pr.grade + ' ← ' + pr.gradeAtRet + ' (علاوات: ' + pr.increments + ')');
        oa('الأساسي المتوقع / المعاش', fmt2(pr.basic) + ' / ' + fmt2(pr.pension) + ' ريال');
        ob.append(el('p', 're42-muted', sc ? 'السلم: ' + pr.scaleSource + (pr.scaleStatus === 'owner_approved' ? ' (معتمد من المالك)' : '') + ' — علاوة كل 1 محرم حتى الإحالة، دون ترقية.' : 'ملاحظة: الأساسي المدخل لا يطابق درجة في سلم الرتبة' + (pr.basicMethod === 'no_scale' ? ' (لا يوجد سلم للرتبة)' : '') + '؛ المعاش محسوب على الأساسي الحالي دون علاوات مستقبلية.'));
        ob.append(el('p', 're42-muted', 'م8: آخر أساسي × أشهر الخدمة ÷ 420، بحد أقصى الأساسي.')); if (T.pension_note) ob.append(el('p', 're42-muted', T.pension_note)); info.append(ob); }
      durEl.append(info);
      const go = btn(durEl, T.approve_label || 'اعتماد المدة', async () => { if (S.busy) return; S.busy = true; go.disabled = true; try { S.months = FIX || (termOn() ? Number(r.value) : dc.months); me('اعتمدت ' + S.months + ' شهر'); await results(true,S.last?'term':'generic'); } finally { S.busy = false; go.disabled = false; journeyDraw(); } }, 're42-go wide');
      go.dataset.k = 'approve'; editMenu(true); scroll();
    }
    // ---------- results ----------
    function snapshot() { return { plan: S.plan, offers: clone(S.offers), plans: clone(S.plans), entity: S.entity, cut: S.cut ? clone(S.cut) : null, scn: S.scn, trScn: S.trScn, months: S.months, custom: S.custom ? clone(S.custom) : null }; }
    function inpScn() { const I = inp(); const C = CL(); if (S.scn === 'closed' && C.length) I.obligations = I.obligations.filter((o, i) => !C.some(c => c.i === i)); return I; }
    function compute() { if (PROD === 'transfer') { const d = S.data; return E().transferCompare(inpScn(), cfg, { plan: S.plan, months: S.months, extend: !!S.extend, trial, plans: S.plans, scn: S.trScn,
        sup: d.tr_keep ? { keep: true, monthly: d.tr_sm, paid: d.tr_sp, left: d.tr_sl || d.tr_left } : null, personalBase }); } // r54
      if (S.custom) return customCompare(); // r65: client-entered rate (never written to the bank rates)
      return E().compare(inpScn(), cfg, cmpOpt()); }
    function cmpOpt() { return { plan: S.plan, months: S.months, extend: !!S.extend, trial, offers: S.offers, plans: S.plans, entity: S.entity || inp().entity, cut: S.cut, fixedTerm: FIX || undefined, rateTerm: Number((cfg.rate_ref || {}).months) || 240, consumerWarn: MG && (cfg.package || {}).consumer_warn_only !== false, review107: MG && opt.mode === 'client' && !trial && !S.custom && S.reviewPaid107 === true }; // r55; r65: consumer >45% = warning only
    }
    function scnBest(sc) { const I = inp(); const C = CL(); if (sc === 'closed') I.obligations = I.obligations.filter((o, i) => !C.some(c => c.i === i)); // r55: capacity difference current vs after closing
      try { const R = E().compare(I, cfg, Object.assign(cmpOpt(), { offers: {}, plans: {}, cut: null })); const b = R.results[0]; return { n: R.results.length, amt: b ? b.amount + upOf(b) : 0, cap: R.capacity ? R.capacity.first : null }; } catch (e) { return null; } }
    function diffBox() { const a = scnBest('now'), c = scnBest('closed'); if (!a || !c) return null; const w = el('div', 're42-sum re55-diff'); w.append(el('b', '', 'الفرق في القدرة التمويلية (تقديري)'));
      w.append(kv('أعلى تمويل متاح — وضعك الحالي', a.n ? fmt(a.amt) + ' ريال' : 'لا يوجد بنك مؤهل'), kv('أعلى تمويل متاح — بعد الإقفال', c.n ? fmt(c.amt) + ' ريال' : 'لا يوجد بنك مؤهل'));
      if (c.amt - a.amt > 0.5) w.append(kv('الفرق', '+' + fmt(c.amt - a.amt) + ' ريال'));
      if (a.cap != null && c.cap != null && Math.abs(c.cap - a.cap) > 0.5) w.append(kv('القسط العقاري المتاح شهريًا (الشهر الأول)', fmt2(Math.max(0, a.cap)) + ' ← ' + fmt2(Math.max(0, c.cap)) + ' ريال'));
      return w; }
    function _r55() { }
    // r48: the real reason when no bank qualifies (never a generic apology, never an invented rate)
    function whyNoneT(R) { // r54
      const rs = R.excluded.map(x => x.reason).filter(r => !['INACTIVE', 'TEST_HIDDEN', 'CURRENT_BANK'].includes(r)); const has = r => rs.includes(r); const out = [];
      if (!rs.length || rs.every(r => r === 'NO_TRANSFER')) return tpl(T.no_banks, S.data);
      if (has('TRANSFER_SHORT')) { const z = R.excluded.filter(x => x.reason === 'TRANSFER_SHORT').sort((a, b) => b.maxAmount - a.maxAmount)[0]; out.push('قدرتك التمويلية بالمدة المختارة (' + fmt(z.maxAmount) + ' ريال) أقل من مبلغ السداد المبكر المطلوب للتحويل (' + fmt(z.need) + ' ريال)'); }
      if (has('NO_CAPACITY') || has('ZERO_STAGE')) out.push('بعد خصم التزاماتك لا يتبقى من حد الاستقطاع قسط كافٍ في بعض أشهر التمويل');
      if (has('PERSONAL_DTI')) out.push('أقساط التمويل الشخصي تتجاوز حد الاستقطاع الشخصي المسموح');
      if (has('NO_PERSONAL') || has('NO_PERSONAL_PAYOFF')) out.push('شراء التمويل الشخصي غير متاح لدى جهات التمويل المفعّلة أو لم يُدخل مبلغ سداده المبكر');
      if (has('NO_TRANSFER_RATE')) out.push('لا توجد نسب تحويل معتمدة لحالتك'); if (has('TERM')) out.push('المدة المتاحة لحالتك أقل من حد الجهات');
      if (has('AGE')) out.push('العمر عند نهاية التمويل يتجاوز حد المنتج'); if (has('MIN_SALARY')) out.push('راتبك أقل من الحد الأدنى لدى الجهات');
      if (!out.length) out.push('لا تنطبق شروط الجهات المفعّلة على حالتك');
      return 'ما فيه بنك مؤهل لتحويل تمويلك حاليًا، والسبب: ' + out.join('، و') + '.';
    }
    function monthRows(R) { try { const N = R.capacity && R.capacity.months ? R.capacity.months : S.months; return E().schedule(R.profile, inpScn(), cfg, N, null, trial) || []; } catch (e) { return []; } } // r59: the engine's own monthly rows
    function noBox(R) { // r59: short respectful reason, month-by-month audit, review obligations / hypothetical early payoff (separate scenario, never treated as paid)
      const d = S.data; const w = el('div', 're59-no'); const z = R.excluded.find(x => x.reason === 'ZERO_STAGE'); const rs = R.excluded.map(x => x.reason);
      const span = z ? (z.zeroFrom === z.zeroTo ? 'الشهر ' + z.zeroFrom : 'الأشهر ' + z.zeroFrom + '–' + z.zeroTo) : ''; let why = '';
      if (z && z.zeroPost) why = 'لأن بعض التزاماتك تستمر بعد تقاعدك، والمعاش التقديري ما يكفي لأقساطها مع قسط عقاري في ' + span + ' من التمويل.';
      else if (z) why = 'لأن التزاماتك الحالية تستهلك حد الاستقطاع المسموح من دخلك في ' + span + ' من التمويل.';
      else if (rs.includes('NO_CAPACITY')) why = 'لأن التزاماتك الحالية تستهلك حد الاستقطاع المسموح من دخلك.';
      w.append(el('p', 're59-no-t', tpl('يا {name}، حاليًا ما فيه بنك مؤهل لحالتك' + (why ? '، ' + why : '.'), d))); if (!why) w.append(el('p', 're42-muted', whyNone(R)));
      const rows = monthRows(R); if (z && rows.length) { const a = Math.max(1, z.zeroFrom - 2), b2 = Math.min(rows.length, z.zeroTo + 1);
        const dt = el('details', 're42-info re59-mt'); dt.append(el('summary', '', 'ليش؟ الحساب شهرًا بشهر')); const hd = el('div', 're59-mr hd'); ['الشهر', 'الدخل', 'الالتزامات', 'الحد المسموح', 'المتبقي للقسط العقاري'].forEach(t => hd.append(el('span', '', t))); dt.append(hd);
        rows.filter(r => r.m >= a && r.m <= b2).forEach(r => { const left = r.limit - r.ob; const ln = el('div', 're59-mr' + (left <= 0 ? ' bad' : '')); ln.dataset.m = r.m;
          [String(r.m) + (r.post ? ' (معاش)' : ''), fmt2(r.income), fmt2(r.ob), fmt2(r.limit) + (OWN ? ' (' + r.rate + '%)' : ''), left > 0 ? fmt2(left) : 'عجز ' + fmt2(-left)].forEach(t => ln.append(el('span', '', t))); dt.append(ln); });
        dt.append(el('p', 're42-muted', 'الدخل قبل التقاعد = راتبك الصافي، وبعده = المعاش التقديري. الالتزامات محسوبة حتى نهاية مدتها اللي أدخلتها. ما نفترض فترة سماح ولا قسطًا عقاريًا صفريًا في أي شهر.')); w.append(dt); }
      if (d.obligations.length) { w.append(el('p', 're42-muted', 'حدد من التزاماتك المسجلة الالتزام اللي تقدر تسدده، ونعيد لك الترشيح على افتراض سداده — بدون حذفه من بياناتك وبدون إعادة إدخال التزاماتك. النتيجة مشروطة بسداده فعلًا.'));
        const ac = el('div', 're42-actions re59-na'); btn(ac, 'حدد الالتزام اللي تقدر تسدده', payoffSim, 're42-go'); btn(ac, 'مراجعة الالتزامات', reviewObl); w.append(ac); } /* r88 */
      return w; }
    function reviewObl() { const d = S.data; const L = d.obligations; clearDock(); // r59: correct one obligation (months / amount / remove) and recalculate
      bot('التزاماتك المسجلة:\n' + L.map((o, i) => (i + 1) + ') ' + o.label + ' — ' + fmt(o.amount) + ' ريال شهريًا — ' + (o.type === 'card' ? 'مستمر' : 'متبقي ' + monthsTxt(o.months))).join('\n'));
      const done = () => { d.close = null; d.close_done = false; S.scn = 'now'; S.offers = {}; S.plans = {}; S.cut = null; S.history = []; results(true); };
      choice('#وش الالتزام اللي تبي تصححه؟', L.map((o, i) => ({ label: (i + 1) + ') ' + o.label, value: i })).concat([{ label: 'إعادة إدخال الالتزامات', value: 'all' }]), v => {
        if (v === 'all') { d.obligations = []; d.obl_done = false; d.close = null; d.close_done = false; S.scn = 'now'; S.months = null; S.offers = {}; S.plans = {}; S.history = []; S.cut = null; return ask('obligations'); }
        const o = L[v]; choice('#«' + o.label + '» — ' + fmt(o.amount) + ' ريال، متبقي ' + monthsTxt(o.months) + '. وش التصحيح؟', [{ label: 'تصحيح المدة المتبقية', value: 'm' }, { label: 'تصحيح القسط الشهري', value: 'a' }, { label: 'حذف الالتزام (انتهى أو سُدد)', value: 'x' }], t => {
          if (t === 'x') { L.splice(v, 1); return done(); }
          if (t === 'm') return textIn('#كم شهر متبقي فعليًا على «' + o.label + '»؟', 'int', x => { const m = parseInt(digits(x), 10); if (!(m >= 1 && m <= 600)) return 'أدخل عدد الأشهر (1 إلى 600)'; me(monthsTxt(m)); o.months = m; done(); }, 'عدد الأشهر المتبقية');
          textIn('#كم القسط الشهري الصحيح لـ«' + o.label + '»؟', 'money', x => { const a = money(x); if (!(a > 0 && a <= 500000)) return 'أدخل قيمة القسط الشهري'; me(fmt(a) + ' ريال'); o.amount = a; done(); }, 'قيمة القسط الشهري بالريال'); }); }); }
    function payoffSim() { const d = S.data; clearDock(); // r59: hypothetical early payoff → separate conditional scenario (same calculation, no extra count)
      bot('هذي التزاماتك المسجلة. حدد الالتزام أو الالتزامات اللي تقدر تسددها، ونعيد الترشيح على افتراض سدادها. ما نحذفها من بياناتك، والنتيجة مشروطة بسدادها فعلًا وليست موافقة نهائية.'); /* r88 */
      const w = el('div', 're42-choices grid re55-multi'); const sel = new Set(); let fin = false; const born = Date.now();
      const ok = btn(null, 'أعد احتساب الترشيح', () => { if (fin || !sel.size) return; fin = true; w.querySelectorAll('button').forEach(z => { z.disabled = true; }); ok.disabled = true; me([...sel].map(i => d.obligations[i].label).join('، '));
        d.close = [...sel].map(i => ({ i, entity: '', payoff: 0 })); d.close_done = true; S.history.push(snapshot()); S.scn = 'closed'; S.offers = {}; S.plans = {}; S.cut = null; results(false); }, 're42-go wide'); ok.disabled = true;
      d.obligations.forEach((o, k) => { const b = btn(w, '', () => { if (fin || Date.now() - born < 400) return; if (sel.has(k)) sel.delete(k); else sel.add(k); b.classList.toggle('on', sel.has(k)); b.setAttribute('aria-pressed', sel.has(k) ? 'true' : 'false'); ok.disabled = !sel.size; }, 're42-chip'); b.setAttribute('aria-pressed', 'false'); b.append(el('span', '', (k + 1) + ') ' + o.label + ' — ' + fmt(o.amount) + ' ريال — ' + (o.type === 'card' ? 'مستمر' : monthsTxt(o.months)))); });
      const back = btn(null, 'رجوع', () => { if (fin) return; fin = true; clearDock(); results(false); }, 're42-skip'); dock.append(w, ok, back); scroll(); }
    function whyNone(R) {
      if (PROD === 'transfer') return whyNoneT(R);
      const rs = R.excluded.map(x => x.reason).filter(r => r !== 'INACTIVE' && r !== 'TEST_HIDDEN'); if (!rs.length) return tpl(T.no_banks, S.data);
      const sk = E().supportKey(inp()); const pr = R.profile; const out = [];
      if (rs.every(r => r === 'NO_RATE' || r === 'NO_STEP_RATE')) {
        if (S.plan === 'step') return T.step_unavailable || 'القسط المتزايد غير متاح حاليًا لعدم اعتماد نسبه الخاصة بعد. اختر القسط الثابت لعرض جهات التمويل.';
        return 'لا توجد حاليًا نسب معتمدة لنوع الدعم في حالتك (' + (sk === 'none' ? 'تمويل غير مدعوم' : sk === 'monthly' ? 'دعم شهري' : 'دعم ' + sk) + ')؛ النسب المعتمدة الحالية للتمويل المدعوم بدعم مقدم. لم نعرض أي بنك حتى لا نعطيك نسبة غير صحيحة.';
      }
      const has = r => rs.includes(r);
      if (has('RATE_STOPPED')) out.push('النسب المطابقة لحالتك موقوفة أو غير مؤكدة في سياسة المراجعة المركزية، ويلزم مراجعتها أو تحديثها قبل استخدامها');
      if (has('CONSUMER_OVER')) out.push('التزاماتك غير العقارية الحالية مرتفعة وتتجاوز الحد المسموح لشريحة دخلك' + (CL().length && S.scn !== 'closed' ? '؛ اختر «بعد الإقفال» لعرض الحسبة المشروطة' : '')); // r55: no percentage in the warning
      if (has('BANK_AGE')) out.push('عمرك عند نهاية مدة ' + S.months + ' شهرًا يتجاوز الحد الأعلى للعمر لدى الجهات المفعّلة'); if (has('BANK_TERM')) out.push('مدة الباقة أطول من الحد الأعلى للمدة لدى الجهات المفعّلة'); if (has('NO_TERM_RATE')) out.push('لا توجد نسب معتمدة لهذه المدة لدى الجهات المفعّلة');
      if (has('NO_CAPACITY')) out.push('بعد خصم التزاماتك لا يتبقى من نسبة الاستقطاع المسموحة قسط للتمويل العقاري' + (S.extend && pr && pr.R > 0 && pr.R < S.months ? ' (خصوصًا بعد التقاعد على المعاش التقديري ' + fmt2(pr.pension) + ' ريال)' : '') + '. تقدر تعدّل الالتزامات' + (S.extend ? ' أو توقف التمويل عند التقاعد' : ''));
      if (has('TERM')) out.push('المدة المتاحة لحالتك أقل من حد الجهات');
      if (has('PROPERTY')) out.push('نوع العقار المختار غير مشمول بالنسب المعتمدة حاليًا');
      if (has('SECTOR')) out.push('قطاعك غير مشمول لدى الجهات المفعّلة');
      if (has('MIN_SALARY')) out.push('راتبك أقل من الحد الأدنى لدى الجهات');
      if (has('ZERO_STAGE')) { const z = R.excluded.find(x => x.reason === 'ZERO_STAGE'); out.push('في ' + (z.zeroFrom === z.zeroTo ? 'الشهر ' + z.zeroFrom : 'الأشهر ' + z.zeroFrom + '–' + z.zeroTo) + (z.zeroPost ? ' (بعد التقاعد)' : '') + ' لا يتبقى من حد الاستقطاع قسط عقاري بعد التزاماتك، ولا نفترض فترة سماح غير معتمدة؛ تقدر تعدّل الالتزامات أو المدة' + (S.extend ? ' أو توقف التمويل عند التقاعد' : '')); }
      if (has('SUPPORT')) out.push('نوع الدعم غير مشمول لدى الجهات المفعّلة'); if (has('ENTITY')) out.push('جهة عملك غير مشمولة لدى الجهات المفعّلة'); if (has('ETIZAZ_BANK')) out.push('الجهات المفعّلة لا تشمل اعتزاز لهذا المنتج حاليًا');
      if (has('AGE')) out.push('العمر عند نهاية التمويل يتجاوز حد المنتج'); if (has('MIN_AMOUNT')) out.push('المبلغ أقل من الحد الأدنى للمنتج'); if (has('MAX_SALARY')) out.push('الراتب خارج فئة المنتج');
      if (has('NO_RATE') && !out.length) out.push('لا توجد نسب معتمدة لحالتك');
      return 'ما فيه بنك مؤهل لحالتك حاليًا، والسبب: ' + out.join('، و') + '.';
    }
    // r51: session-safe metering. One request per signature (double taps share the same promise and request id). If the platform heartbeat cleared the
    // entry (transient network failure while the overlay is open), the entry captured at opening is re-verified on the server and restored only if valid.
    // A network failure is retried once with the SAME request id. All security checks stay on the server.
    async function liveEntry() {
      let e = null; try { e = typeof finoCentralRestoreEntry === 'function' ? finoCentralRestoreEntry() : null; } catch (x) {}
      if (e && e.entryToken) return { e };
      if (!ENT0 || typeof finoRpc !== 'function') return { reason: 'NO_ENTRY' };
      const dev = ENT0.deviceId || (typeof finoCentralDeviceId === 'function' ? finoCentralDeviceId() : '');
      for (let k = 0; k < 2; k++) {
        const r = await finoRpc('fino_client_runtime', { p_entry_token: ENT0.entryToken, p_device_id: dev }, 12000);
        if (r && r.ok && r.data && r.data.ok !== false) { try { if (typeof finoCentralStoreEntry === 'function') finoCentralStoreEntry(Object.assign({}, ENT0, { entry_token: ENT0.entry_token || ENT0.entryToken })); if (typeof finoCentralStartHeartbeat === 'function') finoCentralStartHeartbeat(); } catch (x) {} return { e: Object.assign({}, ENT0, { deviceId: dev }) }; }
        if (!(r && r.network)) return { reason: (r && r.data && r.data.reason) || (r && (r.reason || r.error)) || 'ENTRY_INVALID' };
      }
      return { reason: 'NETWORK' };
    }
    function meterMsg(reason) {
      if (reason === 'R65_REF_DONE') return 'انتهت حسباتك بالنسب المرجعية، ولم تُخصم أي حسبة.' + (custLeft() > 0 ? ' تقدر تكمل بالحسبة على نسبتك الخاصة.' : '') + (foLeft() === 0 ? renewTxt() : ''); // r65 (r85: renewal only at zero balance)
      if (reason === 'R65_CUSTOM_DONE') return 'انتهت حسباتك بنسبتك الخاصة، ولم تُخصم أي حسبة.' + (foLeft() === 0 ? renewTxt() : '');
      if (reason === 'R65_CUSTOM_OFF') return 'الحسبة بالنسبة الخاصة غير متاحة حاليًا، ولم تُخصم أي حسبة.';
      if (reason === 'LAUNCH_FULL') return 'اكتمل عدد مستخدمي الإطلاق المحدود حاليًا، ولم تُخصم أي حسبة.';
      if (reason === 'NETWORK') return 'تعذر الاتصال بالخادم الآن، ولم تُخصم أي حسبة. بياناتك محفوظة؛ اضغط «اعتماد المدة» مرة ثانية بعد التأكد من الاتصال.';
      let m = ''; try { m = typeof finoCentralReasonMessage === 'function' ? finoCentralReasonMessage(reason) : ''; } catch (x) {}
      return (m && m !== reason ? m : 'انتهت صلاحية الكود أو جلسته.') + ' لم تُخصم أي حسبة، وبياناتك محفوظة في المحادثة.';
    }
    function TKT() { try { const e = ENT0 || (typeof finoCentralRestoreEntry === 'function' ? finoCentralRestoreEntry() : null); return e && e.entryToken ? PROD + ':' + String(e.entryToken).slice(-16) : ''; } catch (x) { return ''; } }
    function hash84(t) { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + t.length.toString(36); }
    function meter() {
      S.q65Reason = ''; if (opt.mode !== 'client') return Promise.resolve(true); const kind = S.custom ? 'custom' : 'ref'; const sig = JSON.stringify([inp(), S.months, S.extend, S.custom || null]); /* r65 */ if (S.metered[sig]) return Promise.resolve(true);
      if (S.meterP[sig]) return S.meterP[sig];
      const RK = MG && TKT() ? 'f99r84m:' + TKT() : '', HK = hash84(sig) + ':' + ((S.q65 && S.q65.cycle != null) ? S.q65.cycle : 0); let MM = {}; try { MM = (RK && JSON.parse(W.localStorage.getItem(RK) || '{}')) || {}; } catch (x) { MM = {}; } /* r84 */
      const rid = MM[HK] || (typeof f99v7CreateRequestId === 'function' ? f99v7CreateRequestId() : (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()));
      const pr = (async () => {
        try {
          const le = await liveEntry(); if (!le.e) { bot(meterMsg(le.reason), 'warn'); return false; }
          const e = le.e; const dev = e.deviceId || (typeof finoCentralDeviceId === 'function' ? finoCentralDeviceId() : ''); let r = null;
          if(PROD==='transfer' && S.sourceGate107)W.F99SourceGate107.armRequest(S.sourceGate107,rid);
          if (W.F99CalcCommit?.enabled===true) {
            r = await W.F99CalcCommit.admit(PROD === 'transfer' ? 'f99r54_client_meter' : 'f99r65_client_meter', e, kind, sig, 15000, rid);
          } else {
            if (W.F99CalcCommit && !(await W.F99CalcCommit.originalSafe(e))) { bot('توجد محاولة اعتماد سابقة لم يُحسم ردها؛ لم ننتقل إلى خصم أصلي بمعرّف جديد.', 'warn'); return false; }
            for (let k = 0; k < 2; k++) { r = await finoRpc(PROD === 'transfer' ? 'f99r54_client_meter' : 'f99r65_client_meter', PROD === 'transfer' ? { p_entry_token:e.entryToken,p_device_id:dev,p_request_id:rid } : { p_entry_token:e.entryToken,p_device_id:dev,p_request_id:rid,p_kind:kind },15000); if (!(r&&r.network)) break; }
          }
          if (r && r.network) { bot(meterMsg('NETWORK'), 'warn'); return false; }
          if (!r || !r.ok || (r.data && r.data.ok === false)) { S.q65Reason = (r && r.data && r.data.reason) || ''; if (r && r.data && r.data.r65) { S.q65 = r.data.r65; q65Draw(); } bot(meterMsg((r && r.data && r.data.reason) || (r && (r.reason || r.error)) || 'REFUSED'), 'warn'); return false; }
          if (W.F99CalcCommit?.enabled===true) { S.atomicSig = sig; S.foNew = 0; } else { S.metered[sig] = true; S.atomicSig = null; } // Fixed local build gate; no runtime uncertain-result fallback.
          S.foNew = 1; try { if (RK) { MM[HK] = rid; const ks = Object.keys(MM); while (ks.length > 40) delete MM[ks.shift()]; W.localStorage.setItem(RK, JSON.stringify(MM)); } } catch (x) {} if (r.data && r.data.r65) { S.q65 = r.data.r65; q65Draw(); } setTimeout(stRefresh, 1700); return true; // r59: refresh the bar after a counted calculation
        } catch (x) { bot(meterMsg('NETWORK'), 'warn'); return false; } finally { delete S.meterP[sig]; }
      })(); S.meterP[sig] = pr; return pr;
    }
    // r54: owner archive of client calculations (inputs, results, recommendations, chat). Phone is kept only if the owner enabled it. Best effort; never blocks the client.
    async function archivePut(R, reviewPayload = null) { try {
      if (opt.mode !== 'client' || typeof finoRpc !== 'function') return true;
      // ARCHIVE_OFF must reject an uncharged admitted paid operation, never charge without a saved native print.
      let e = null; try { e = typeof finoCentralRestoreEntry === 'function' ? finoCentralRestoreEntry() : null; } catch (x) {} e = (e && e.entryToken) ? e : ENT0; if (!e || !e.entryToken) return;
      if (W.F99CalcCommit?.enabled!==true && (cfg.archive||{}).enabled===false) return true;
      const exactSig = JSON.stringify([inp(), S.months, S.extend, S.custom || null]);
      if (W.F99CalcCommit?.enabled===true && !W.F99CalcCommit.hasPending(e) && S.atomicReceipts?.[exactSig]) {
        const earned = S.atomicReceipts[exactSig];
        const recovered = await W.F99CalcCommit.recoverExact(e, earned.receipt, earned.requestId);
        return recovered?.ok && recovered.data?.state === 'committed' ? recovered : false;
      }
      const d = clone(S.data); if ((cfg.phone || {}).archive !== true) delete d.phone; delete d.birth_src; delete d.appoint_src;
      const res = (R.results || []).slice(0, 15).map((b, i) => ({ rank: i + 1, id: b.id, name: b.name, rate: b.rate, plan: b.plan, amount: Math.round(b.amount), first: b.firstInstallment, months: b.months, profit: Math.round(b.profit), extra: b.transfer ? Math.round(b.transfer.extra) : null }));
      const chat = Array.from(log.querySelectorAll('.re42-msg')).slice(-150).map(m => (m.classList.contains('me') ? 'C: ' : 'B: ') + String(m.textContent || '').slice(0, 300));
      if (W.F99CalcCommit?.enabled!==true) {
        const originalId=typeof f99v7CreateRequestId==='function'?f99v7CreateRequestId():crypto.randomUUID();
        Promise.resolve(finoRpc('f99r54_archive_put',{p_entry_token:e.entryToken,p_device_id:e.deviceId||(typeof finoCentralDeviceId==='function'?finoCentralDeviceId():''),p_request_id:originalId,p_product:PROD,p_data:{input:d,months:S.months,extend:!!S.extend,plan:S.plan,scn:PROD==='transfer'?S.trScn:S.scn,results:res,excluded:(R.excluded||[]).map(x=>[x.id,x.reason]),chat}},12000)).catch(()=>{});
        return true;
      }
      const rid = W.F99CalcCommit ? W.F99CalcCommit.archiveId(e) : (typeof f99v7CreateRequestId === 'function' ? f99v7CreateRequestId() : null); if (!rid) return false;
      let artifact = null;
      if (W.F99CalcCommit.needsArtifact()) {
        if (!W.F99MaintenancePrint) throw Error('F99CALC_PRINT_HELPER_REQUIRED');
        const X = { R, data:S.data, months:S.months, extend:S.extend, plan:S.plan, cfg, T, trial, why:R&&!R.results.length?whyNone(R):'', scn:S.scn, product:PROD, trScn:S.trScn, custom:S.custom };
        artifact = await W.F99MaintenancePrint.captureMortgage(X, () => drawResult(X, nativeMortgageCard()));
      }
      const reply = await W.F99CalcCommit.finishArchive( { p_entry_token: e.entryToken, p_device_id: e.deviceId || (typeof finoCentralDeviceId === 'function' ? finoCentralDeviceId() : ''), p_request_id: rid, p_product: PROD,
        p_data: { input: d, months: S.months, extend: !!S.extend, plan: S.plan, scn: PROD === 'transfer' ? S.trScn : S.scn, results: res, excluded: (R.excluded || []).map(x => [x.id, x.reason]), chat } },
        {kind:PROD, input:d, result:R, months:S.months, extend:!!S.extend, plan:S.plan, chat,artifact,
         choice_context:{version:'FINO99-R106-CHOICE-CONTEXT-V1',continuation:true,phone_archive:(cfg.phone||{}).archive===true,phone_show:(cfg.phone||{}).show===true}}, reviewPayload);
      if (!reply || !reply.ok || reply.data?.state !== 'committed') { bot('لم يؤكد الخادم حفظ الحسبة مع الخصم؛ أعد نفس المحاولة دون معرّف جديد. الربط بالأرشيف والقيم الأصلية محفوظان إذا اكتمل الاعتماد.', 'warn'); return false; }
      if (S.atomicSig) { S.metered[S.atomicSig] = true; S.atomicReceipts = S.atomicReceipts || {}; S.atomicReceipts[S.atomicSig] = {receipt:reply.data.receipt,requestId:reply.data.request_id}; if (reply.data?.meter?.r65) { S.q65 = reply.data.meter.r65; q65Draw(); } }
      return reply;
    } catch (x) { bot('تعذر تأكيد الحفظ الذري؛ لم نعرض نتيجة مدفوعة غير موثقة.', 'warn'); return false; } }
    // r47: short client note only when the client's case differs from the reference case of the owner-provided rates.
    function refNote(R) {
      const rf = cfg.rate_ref; if (!rf || trial || PROD === 'transfer') return '';
      const d = [];
      if (rf.plan && S.plan !== rf.plan) d.push(rf.plan === 'fixed' ? 'نوع القسط (النسب الحالية للقسط الثابت)' : 'نوع القسط');
      let sk = ''; try { sk = E().supportKey(inp()); } catch (e) {}
      if (rf.support && sk && sk !== rf.support) d.push('نوع الدعم السكني');
      const ms = R.results.length ? R.results.map(b => Number(b.months)) : [Number(S.months)];
      if (rf.months && ms.some(m => m !== Number(rf.months))) d.push('مدة التمويل (المرجع ' + rf.months + ' شهرًا)');
      const hp = (S.data.obligations || []).some(o => o.type === 'personal' && Number(o.amount) > 0 && Number(o.months) > 0);
      if (rf.personal === 'yes' && !hp) d.push('عدم وجود تمويل شخصي');
      if (!d.length) return '';
      return String(T.rate_ref_note || 'تنبيه: النسب الحالية مرجعية لحالة محددة، وحالتك تختلف في: {diff}. لذلك قد تختلف النسبة الفعلية لدى الجهة التمويلية.').replace(/\{diff\}/g, d.join('، '));
    }
    function reviewOn107() { return MG && opt.mode === 'client' && !trial && !S.custom && S.reviewPaid107 === true; }
    function reviewContext107(input) { return {mode:opt.mode,trial,paid:S.reviewPaid107===true,service:'mortgage_quote',requestId:S.reviewRequestId107,input_data:Object.assign({}, input || inpScn(), {months:S.months,extend:!!S.extend})}; }
    // Recovery uses authenticated original native fields before consulting a changed policy catalog.
    // It also clears the transport's pending job through its existing finishArchive acknowledgement path.
    async function recoverQuote107() {
      if (!MG || opt.mode !== 'client' || trial || S.custom || W.F99CalcCommit?.enabled !== true) return null;
      const e = (typeof finoCentralRestoreEntry === 'function' && finoCentralRestoreEntry()) || ENT0;
      if (!e) return null;
      if (!W.F99CalcCommit.hasPending(e)) {
        const sig=JSON.stringify([inp(),S.months,S.extend,S.custom||null]),earned=S.atomicReceipts?.[sig];
        if (!earned || !S.reviewPaid107) return null;
        const exact=await W.F99CalcCommit.recoverExact(e,earned.receipt,earned.requestId);
        if (!exact?.ok || exact.data?.ok !== true || exact.data.state !== 'committed') throw Error('MORTGAGE_RECOVERY_UNCONFIRMED');
        return exact;
      }
      const r = await W.F99CalcCommit.recover();
      if (!r?.ok || r.data?.ok !== true) throw Error('MORTGAGE_RECOVERY_UNCONFIRMED');
      if (r.data.state !== 'committed') return null;
      const p = r.data.payload;
      if (!p?.review107) return null; // Do not change unrelated custom/legacy accepted flows.
      if (!p?.native || p.native.p_product !== PROD || !p.print?.result || !Array.isArray(p.print.result.results)) throw Error('MORTGAGE_RECOVERY_PRODUCT');
      const n = p.native;
      const finished = await W.F99CalcCommit.finishArchive({p_entry_token:e.entryToken,p_device_id:e.deviceId || (typeof finoCentralDeviceId === 'function' ? finoCentralDeviceId() : ''),p_request_id:n.p_request_id,p_product:n.p_product,p_data:n.p_data}, p.print, p.review107 || null);
      if (!finished?.ok || finished.data?.ok !== true || finished.data.state !== 'committed') throw Error('MORTGAGE_RECOVERY_UNCONFIRMED');
      return finished;
    }
    function restoreNative107(data) {
      const p=data.payload, n=p.native.p_data || {}, v=p.print;
      const oldName=S.data.name, oldPhone=S.data.phone;
      S.data=clone(n.input || v.input || {}); if (!S.data.name && oldName) S.data.name=oldName; if (!S.data.phone && oldPhone) S.data.phone=oldPhone;
      syncReadyLook(); S.months=v.months; S.extend=!!v.extend; S.plan=v.plan;
      S.scn=n.scn || 'now'; S.offers={}; S.plans={}; S.cut=null; S.history=[];
      for (const b of v.result.results) { if (b.offer?.id != null) S.offers[b.id]=b.offer.id; if (b.plan && b.plan!==S.plan) S.plans[b.id]=b.plan; }
      S.reviewPaid107=!!p.review107; S.reviewRequestId107=data.request_id;
      const sig=JSON.stringify([inp(),S.months,S.extend,S.custom||null]);
      S.metered[sig]=true; S.atomicReceipts=S.atomicReceipts||{};
      S.atomicReceipts[sig]={receipt:data.receipt,requestId:data.request_id};
      if (data.meter?.r65) { S.q65=data.meter.r65; q65Draw(); }
    }
    // Concurrent approvals share one calculation/commit/bind, not just an admission promise.
    function results(fresh,waitKind=null) {
      if (S.resultsP107) return S.resultsP107;
      const previous=resEl,waitOp=W.F99WaitCards.start(waitKind||(fresh?'generic':'update'),sh.ov);
      const job=results107(fresh); S.resultsP107=job; journeyDraw();
      job.then(()=>{if(resEl===previous||!resEl){waitOp.fail();return;}const shown=resEl;W.F99WaitCards.frames(waitOp,()=>W.F99WaitCards.visible(shown));},()=>waitOp.fail());
      job.then(() => { if (S.resultsP107===job) S.resultsP107=null; journeyDraw(); }, () => { if (S.resultsP107===job) S.resultsP107=null; journeyDraw(); });
      return job;
    }
    async function results107(fresh) {
      const f99Access0736=typeof activeAccess==='undefined'?null:activeAccess;
      const f99Current0736=()=>sh.ov.isConnected&&(typeof activeAccess==='undefined'||activeAccess===f99Access0736);
      const f99Wait0736=W.f99CalcWait0736('calc',f99Current0736,'mortgage-bot',sh.ov);let f99WaitDone0736=false;
      try{
      let sourceGate107=null;
      if(PROD==='transfer' && opt.mode==='client' && !trial && fresh){try{const e=(typeof finoCentralRestoreEntry==='function'&&finoCentralRestoreEntry())||ENT0;const retry=W.F99CalcCommit?.hasPending?.(e)===true;const sig=JSON.stringify([inp(),S.months,S.extend,S.custom||null]);if(!retry && !S.atomicReceipts?.[sig]){if(!W.F99SourceGate107)throw Error('SOURCE_GATE_REQUIRED');sourceGate107=await W.F99SourceGate107.prepare(()=>compute(),'transfer');S.sourceGate107=sourceGate107;}}catch(e){bot('تعذر التحقق من صلاحية مصدر النسبة؛ لم نطلب خصمًا جديدًا: '+e.message,'warn');return;}}
      let recovered107=null;
      if (fresh) { try { recovered107=await recoverQuote107(); } catch (e) { bot('تعذر استرداد إقرار الحسبة السابقة؛ لم نعد الاحتساب أو نطلب خصمًا جديدًا. أعد نفس المحاولة.', 'warn'); return; } }
      if (recovered107) restoreNative107(recovered107.data);
      if (!recovered107 && MG && opt.mode === 'client' && !trial && !S.custom) {
        // R65 status is a guarded read, not a charge. Owner-reserved trial/legacy codes return r65:null.
        if (S.reviewPaid107 == null && S.q65P) await S.q65P;
        if (S.reviewPaid107 == null) await q65Fetch();
        if (S.reviewPaid107 == null) { bot('تعذر التحقق من استحقاق الباقة العقارية من المركزية. لم نعتمد حسبة جديدة ولم نطلب خصمًا؛ حاول مرة أخرى.', 'warn'); return; }
        if (S.reviewPaid107) { try { if (!W.F99ReviewMortgage107) throw Error('MORTGAGE_REVIEW107_UNAVAILABLE'); await W.F99ReviewMortgage107.prepare(); } catch (e) { bot('تعذر تحديث سياسة مراجعة النسب من المركزية. لم نعتمد حسبة جديدة ولم نطلب خصمًا؛ حاول مرة أخرى.', 'warn'); return; } }
      }
      // Paid reference only. Recover the original first; never admit or freeze a report
      // with no eligible ranks. Keep the existing engine, source tickets and charging rules.
      let reviewedQuote=null, staged107=null;
      if (fresh && !recovered107 && reviewOn107()) {
        try {
          reviewedQuote=compute();
          if (Array.isArray(reviewedQuote?.results) && reviewedQuote.results.length===0) {
            bot(whyNone(reviewedQuote),'warn');
            return;
          }
          if (W.F99CalcCommit?.enabled!==true) throw Error('MORTGAGE_NATIVE_COMMIT_REQUIRED');
          staged107=W.F99ReviewMortgage107.stageRe42(reviewedQuote,cfg,reviewContext107());
          if (!staged107) throw Error('MORTGAGE_REVIEW107_INVALID_RESULTS');
        } catch (e) { bot(ERR[e.message] || 'تعذر تأكيد نتيجة مراجعة النسب: ' + e.message + '؛ لم نعرض نتيجة غير مربوطة بإقرارها ولم نطلب خصمًا إضافيًا.','warn'); return; }
      }
      S.foNew = 0; if (fresh && !recovered107 && !(await meter())) { const why = S.q65Reason; // r65
        if (MG && S.custom && (why === 'R65_CUSTOM_DONE' || why === 'R65_CUSTOM_OFF')) { S.custom = null; const w = el('div', 're42-choices'); btn(w, 'الرجوع للحسبة بالنسب المرجعية', () => J.enabled ? journeySelect('ref') : results(true), 're42-chip'); dock.append(w); scroll(); }
        else if (MG && why === 'R65_REF_DONE' && !S.custom && customOn() && custLeft() > 0) { const w = el('div', 're42-choices'); btn(w, 'احسب بنسبة من عندك', () => J.enabled ? journeySelect('custom') : last87('custom', customStart), 're42-chip'); dock.append(w); scroll(); }
        if (MG && foLeft() === 0) renewAsk(); /* r85 */ return; }
      let R, nextHandle107=null, committed107=recovered107;
      try {
        R = recovered107 ? recovered107.data.payload.print.result : reviewedQuote || (sourceGate107 ? sourceGate107.result : compute());
        if (fresh && !recovered107) {
          committed107=await archivePut(R, staged107 ? W.F99ReviewMortgage107.commitPayload(staged107) : null);
          if (!committed107) return;
          if (J.enabled && !S.custom && committed107.data?.payload?.review107) restoreNative107(committed107.data);
          if (committed107.data?.payload?.print?.result) R=committed107.data.payload.print.result;
        }
        if (reviewOn107()) {
          if (fresh) {
            const data=committed107?.data;
            if (!data?.payload?.review107 || !data.payload.print?.result) throw Error('MORTGAGE_REVIEW107_COMMIT_ACK_REQUIRED');
            S.reviewRequestId107=data.request_id;
            // Rebuild only the handle from STORED original outputs; policy tickets are not refreshed for replay.
            nextHandle107=W.F99ReviewMortgage107.stageRe42(R,cfg,reviewContext107(data.payload.native?.p_data?.input));
            await W.F99ReviewMortgage107.bindRe42(nextHandle107,data);
            S.reviewOriginal107=nextHandle107;
          } else {
            if (!S.reviewOriginal107) throw Error('MORTGAGE_REVIEW107_COMMIT_ACK_REQUIRED');
            nextHandle107=W.F99ReviewMortgage107.recordRe42(R,cfg,reviewContext107(),S.reviewOriginal107);
            if (nextHandle107?.ready) await nextHandle107.ready;
          }
        }
      } catch (e) { bot(ERR[e.message] || 'تعذر تأكيد نتيجة مراجعة النسب: ' + e.message + '؛ لم نعرض نتيجة غير مربوطة بإقرارها ولم نطلب خصمًا إضافيًا.', 'warn'); return; }
      S.reviewHandle107=nextHandle107;
      // JSON native replay loses alias identity. Top/rest cards must own the exact accepted
      // result objects checked by the unchanged selected-choice/PNG guard (no numeric/rank change).
      if (committed107?.data?.payload?.print?.result && Array.isArray(R.results)) {
        const topCount=Array.isArray(R.top) ? R.top.length : Math.max(1,Number(cfg.top_n)||3);
        R.top=R.results.slice(0,topCount); R.rest=R.results.slice(topCount);
      }
      f99Wait0736.phase('recommend');
      S.last = R; clearDock(); if (resEl) resEl.remove(); resEl = el('div', 're42-card re42-res'); log.append(resEl);
      resEl.append(el('h3', '', tpl(T.results_title || 'نتائج التمويل العقاري لك يا {name}', S.data)));
      if (MG && S.custom) customHead(); // r65
      if (trial) resEl.append(el('p', 're42-trialnote', T.trial_note || 'وضع تجربة المالك: بنوك ونسب اختبار داخلية.'));
      const seg = el('div', 're42-seg'); [['step', MG ? 'القسط المتغير' : 'القسط المتزايد'], ['fixed', 'القسط الثابت']].forEach(([k, l]) => { const b = btn(seg, l, () => { if (S.plan === k) return;
          if (!planOn(k)) { toast(k === 'step' ? (T.step_unavailable || 'القسط المتزايد غير متاح حاليًا لعدم اعتماد نسبه الخاصة بعد. النتائج المعروضة بالقسط الثابت.') : 'القسط الثابت غير متاح حاليًا.'); return; }
          S.history.push(snapshot()); S.plan = k; S.plans = {}; S.offers = {}; results(false); }); b.classList.toggle('on', S.plan === k); if (!planOn(k)) { b.classList.add('na'); b.setAttribute('aria-disabled', 'true'); b.title = 'غير متاح حاليًا'; } });
      const RKT = { amount: 'مرتبة حسب أعلى مبلغ تمويل متاح', installment: 'مرتبة حسب أقل قسط شهري', profit: 'مرتبة حسب أقل إجمالي أرباح', rate: 'مرتبة حسب أقل نسبة' }; // r54
      resEl.append(S.custom ? el('span') : seg, el('p', 're42-crit', PROD === 'transfer' ? RKT[TRC.ranking || 'amount'] || RKT.amount : (T['rank_' + (cfg.ranking || 'amount')] || 'مرتبة حسب أعلى مبلغ تمويل')));
      resEl.append(el('p', 're42-meta', 'المدة: ' + MO() + ' شهر (' + durTxt(MO()) + ')' + (S.extend ? ' — تمتد بعد التقاعد' : '') + (PROD === 'transfer' ? ' — مبلغ التحويل المطلوب: ' + fmt(S.data.tr_payoff || 0) + ' ريال' : '')));
      { const cb6 = clientBox(R); if (cb6) resEl.append(cb6); } /* r66 */
      if (PROD === 'transfer') { // r54: scenarios + notes
        if ((S.data.obligations || []).some(o => o.type === 'personal' && Number(o.payoff) > 0)) { const sg = el('div', 're42-seg re42-scn'); [['only', 'تحويل العقاري فقط'], ['buy', 'العقاري + شراء الشخصي']].forEach(([k, l]) => { const b = btn(sg, l, () => { if (S.trScn === k) return; S.history.push(snapshot()); S.trScn = k; S.plans = {}; results(false); }); b.classList.toggle('on', S.trScn === k); }); resEl.append(sg); }
        if (S.trScn === 'buy') resEl.append(el('p', 're42-cond', 'سيناريو شراء التمويل الشخصي: يُقفل التمويل الشخصي المحدد بمبلغ سداده المبكر ويُستبدل بتمويل شخصي واحد مستقل (حتى 60 شهرًا) بنسبة شخصية مستقلة، ولا يُضاف للتمويل العقاري. لا يُحتسب القرض القديم والجديد معًا.'));
        if (S.data.tr_keep) { resEl.append(el('p', 're42-note', T.tr_sup_note || 'الدعم الشهري المعروض تقديري، واستمراره بعد النقل مشروط بموافقة الجهات المختصة والبنك الجديد، وليس ضمانًا أو اعتمادًا من الصندوق.'));
          if (OWN) resEl.append(el('p', 're42-trialnote', 'للمالك: محرك الدعم المتبقي محاكاة داخلية غير معتمدة رسميًا' + ((TRC.support_remain || {}).client_enabled === true ? '' : ' — معطّل للعملاء') + '.')); }
        if (R.results.some(b => b.rateSource === 'mortgage' || b.rateSource === 'mortgage_est')) resEl.append(el('p', 're42-muted', T.tr_rate_note || 'لا توجد نسب تحويل خاصة معتمدة بعد؛ استخدمنا نسبة التمويل العقاري المعتمدة لكل بنك، وقد تختلف نسبة التحويل الفعلية.')); }
      if (CL().length) { const sg = el('div', 're42-seg re42-scn'); [['now', 'الوضع الحالي'], ['closed', MG ? 'بعد السداد (مشروط)' : 'بعد الإقفال (مشروط)']].forEach(([k, l]) => { const b = btn(sg, l, () => { if (S.scn === k) return; S.history.push(snapshot()); S.scn = k; S.offers = {}; S.plans = {}; S.cut = null; results(false); }); b.classList.toggle('on', S.scn === k); }); resEl.append(sg); // r51
        if (S.scn === 'closed') { const C = CL(); const po = C.reduce((t, c) => t + (Number(c.payoff) || 0), 0);
          if (MG) { const n8 = C.map(c => ((S.data.obligations[c.i] || {}).label || '') + (c.entity ? ' — ' + c.entity : '')); resEl.append(el('p', 're42-cond', (C.length > 1 ? 'مشروطة بسداد العميل لهذه التمويلات: ' : 'مشروطة بسداد العميل لهذا التمويل: ') + n8.join('، ') + '. ليست موافقة نهائية، ولا يُعتبر مسددًا حتى يتم سداده فعلًا.' + (po > 0 ? ' مبلغ السداد المبكر المتوقع: ' + fmt(po) + ' ريال، تسدده قبل التمويل وليس جزءًا منه.' : ''))); } else /* r88 */
          resEl.append(el('p', 're42-cond', 'حسبة مشروطة بإقفال ' + (C.length === 1 ? 'العقد المحدد' : C.length + ' عقود') + ' بالكامل قبل التمويل العقاري (' + C.map(c => ((S.data.obligations[c.i] || {}).label || '') + (c.entity ? ' — ' + c.entity : '')).join('، ') + '). لا تُعتبر مقفلة حتى يتم الإقفال فعليًا' + (C.some(c => c.k) ? '، والنتيجة مشروطة بإثبات الإغلاق' : '') + '.' + (po > 0 ? ' مبلغ السداد المبكر المتوقع: ' + fmt(po) + ' ريال، تسدده قبل التمويل وليس جزءًا منه.' : ''))); } }
      if (MG && CL().length) { const db = diffBox(); if (db) resEl.append(db); } // r55
      if (MG && S.scn !== 'closed') { const oi = overInfo(); if (oi) { const lim = oi.net * oi.cp / 100; const dt = el('details', 're42-info re55-over'); dt.append(el('summary', '', 'تفاصيل الالتزامات المرتفعة'));
          dt.append(kv('مجموع التزاماتك غير العقارية', fmt2(oi.ob) + ' ريال'), kv('الحد المسموح لشريحة دخلك', fmt2(lim) + ' ريال (' + oi.cp + '% من دخلك)'), kv('مقدار التجاوز', fmt2(oi.ob - lim) + ' ريال')); resEl.append(dt); } }
      { const flat = MG && S.plan === 'step' && R.results.length && R.results.every(b => new Set((b.stages || []).map(x => Math.round(x.amount))).size <= 1); // r59
        if (MG) resEl.append(el('p', 're42-muted re55-pdef' + (flat ? ' re59-flat' : ''), S.plan === 'fixed' ? 'القسط الثابت: قيمة ثابتة طوال المدة إذا سمحت القدرة التمويلية بذلك.' : flat ? 'في حالتك القسط المتغير يطلع بنفس قيمة القسط الثابت طوال المدة، لأن أقل قدرة سداد عندك في أول الأشهر، وما نرفع الأقساط اللاحقة فوق متوسط قدرتك الحالية (مبادئ التمويل المسؤول م13/هـ).' : 'القسط المتغير: أقساط تختلف بين مراحل التمويل صعودًا أو هبوطًا حسب الراتب والالتزامات والتقاعد.')); }
      if (S.extend && R.profile && R.profile.sector === 'military' && R.profile.pension != null && R.profile.R < S.months) resEl.append(el('p', 're42-meta', 'المعاش التقاعدي التقديري: ' + fmt2(R.profile.pension) + ' ريال (تقديري)'));
      { const C = R.capacity; if (C && C.consumerOver && R.results.length && S.scn !== 'closed') resEl.append(el('p', 're42-warn', tpl(T.consumer_over_warn || 'يا {name}، التزاماتك الحالية تتجاوز الحد المسموح به، وقد تؤثر على إمكانية حصولك على التمويل العقاري.', S.data)));
        if (C && OWN && C.stages.some(s => s.amount > 0)) { const cb = el('div', 're42-capbox'); // r49: capacity lines (r51: owner only)
          if (S.plan === 'fixed') { cb.append(el('p', 're42-capline', C.fixedMax > 0 ? 'أعلى قسط ثابت متاح لك: ' + fmt2(C.fixedMax) + ' ريال شهريًا' : 'لا يتوفر قسط ثابت على كامل المدة: في بعض الأشهر لا يتبقى حد استقطاع بعد التزاماتك'),
              el('p', 're42-muted', 'قسط واحد من أول شهر حتى نهاية التمويل، وهو أقل قدرة سداد بين مراحل التمويل' + (C.postMonths ? ' قبل التقاعد وبعده' : '') + '. تقدر تختار قسطًا أقل من «تقليل القسط».')); }
          else { cb.append(el('b', '', 'أقصى قسط عقاري مبدئي حسب المراحل'));
            C.stages.forEach(s => cb.append(el('div', 're42-st', (s.from === s.to ? 'الشهر ' + s.from : 'الأشهر ' + s.from + '–' + s.to) + ': ' + (s.amount > 0 ? fmt2(s.amount) + ' ريال' : 'لا تتوفر قدرة لقسط عقاري') + (s.post ? ' (بعد التقاعد)' : ''))));
            if (R.results.some(b => b.avgAdjusted)) cb.append(el('p', 're42-note', 'وفق المادة 13/هـ من مبادئ التمويل المسؤول تُقيَّم الأقساط غير المتساوية بمتوسطها عند المنح؛ لذلك ضبطنا الأقساط العليا حتى لا يتجاوز متوسط القسط قدرتك الحالية (' + fmt2(C.first) + ' ريال).')); }
          if (C.consumerOver) cb.append(el('p', 're42-warn', 'التزاماتك غير العقارية تتجاوز ' + C.consumerOver.limit + '% من دخلك (م15/ب)؛ قد تطلب الجهة سداد بعضها.'));
          resEl.append(cb); } }
      if (R.etizaz) resEl.append(etzBox(R)); // r50
      { const rs = new Set(R.results.map(b => b.rateSource)); if (!MG && S.plan === 'step' && rs.has('same_margin')) resEl.append(el('p', 're42-muted', T.same_margin_note || 'تقدير: حسبنا القسط المتزايد بهامش القسط الثابت المعتمد لكل بنك، وليس عرضًا متزايدًا مؤكدًا من جهات التمويل؛ إتاحته وشروطه ونسبته تخضع لاعتماد البنك.'));
        if (rs.has('owner_sim')) resEl.append(el('p', 're42-trialnote', 'محاكاة داخلية للمالك: النسبة غير معتمدة — ليست عرض بنك.')); }
      if (S.cut) { const cw = el('div', 're42-applied'); cw.append(el('span', '', 'مطبّق: ' + (S.cut.type === 'amount' ? 'مبلغ تمويل حتى ' : 'قسط شهري حتى ') + fmt(S.cut.value) + ' ريال — نفس المدة والنسبة ')); btn(cw, 'إلغاء التقليل', () => { S.history.push(snapshot()); S.cut = null; results(false); }, 're42-mini'); resEl.append(cw); }
      if (S.history.length) btn(resEl, T.back_prev || 'الرجوع للحسبة السابقة', () => { const p = S.history.pop(); Object.assign(S, p); results(false); }, 're42-back');
      if (!R.results.length) { resEl.append(MG ? noBox(R) : el('p', 're42-warn', whyNone(R))); // r59 // r49: real reason per bank for the owner only
        if (opt.mode === 'owner' || trial) { const RSN = { NO_RATE: 'لا توجد نسبة معتمدة لنوع القسط/الدعم', NO_STEP_RATE: 'تسعير المتزايد مستقل ولم تُدخل نسبته', NO_CAPACITY: 'لا تتبقى قدرة سداد بعد الالتزامات', ZERO_STAGE: 'قسط صفري في مرحلة (لا قدرة) — مستبعد', SUPPORT: 'الدعم غير مشمول', ENTITY: 'الجهة غير مشمولة', ETIZAZ_BANK: 'لا يشمل اعتزاز', AGE: 'تجاوز حد العمر', MIN_AMOUNT: 'أقل من حد المبلغ', MAX_SALARY: 'خارج فئة الراتب', TERM: 'المدة أقل من حد الجهة', PROPERTY: 'نوع العقار غير مشمول', SECTOR: 'القطاع غير مشمول', MIN_SALARY: 'أقل من حد الراتب', INACTIVE: 'غير مفعّل', TEST_HIDDEN: 'بنك اختبار مخفي', OFFER_NOT_ELIGIBLE: 'العرض لا ينطبق', BANK_AGE: 'العمر عند نهاية المدة يتجاوز حد البنك', BANK_TERM: 'المدة أطول من حد البنك', NO_TERM_RATE: 'لا توجد نسبة معتمدة لهذه المدة', CONSUMER_OVER: 'الالتزامات غير العقارية فوق الحد' }; const dt = el('details', 're42-info'); dt.append(el('summary', '', 'السبب لكل جهة (للمالك فقط)')); R.excluded.forEach(z => dt.append(kv(z.name, RSN[z.reason] || z.reason))); resEl.append(dt); } }
      { const rn = !MG ? refNote(R) : ''; /* r65: no red fixed-rate notice in the mortgage package */ if (rn) resEl.append(el('p', 're42-warn re42-refnote', rn)); } // r59: no extra red notice without banks
      const ALL = cfg.results_show_all !== false; // r54: every eligible bank as its own card (3, 5 or 10), ranked by the owner's criterion
      if (R.results.length) resEl.append(el('p', 're42-muted re54-tap', MG ? 'اضغط على أي بنك لعرض تفاصيله.' : 'اضغط على أي بنك لعرض التفاصيل نصيًا أو صورة النتيجة.'));
      (ALL ? R.results : R.top).forEach((b, i) => resEl.append(bankCard(b, i)));
      if (!ALL && R.rest.length) {
        const more = el('div', 're42-more'); more.hidden = !S.showRest; R.rest.forEach((b, i) => more.append(bankCard(b, i + R.top.length)));
        btn(resEl, (S.showRest ? 'إخفاء' : 'عرض') + ' بقية جهات التمويل المشمولة (' + R.rest.length + ')', ev => { S.showRest = !S.showRest; more.hidden = !S.showRest; ev.target.textContent = (S.showRest ? 'إخفاء' : 'عرض') + ' بقية جهات التمويل المشمولة (' + R.rest.length + ')'; }, 're42-link');
        resEl.append(more);
      }
      if (MG && R.results.length && S.data.supported) resEl.append(el('p', 're84-sn', '*احتساب الدعم السكني واعتزاز مبدئي، وقد تختلف إتاحتهما وشروطهما من جهة تمويل لأخرى. الاعتماد النهائي لدى جهة التمويل.')); /* r84 */
      const act = el('div', 're42-actions'); // r55: no merged multi-bank share/image unless the owner enables «مشاركة مقارنة جميع البنوك»
      if (!MG || !R.results.length) { btn(act, 'مشاركة عبر واتساب', share, 're42-wa'); btn(act, 'صورة النتيجة', image); } else if (cfg.share_compare === true) { btn(act, 'مشاركة مقارنة جميع جهات التمويل', () => shareTxt(compareTxt()), 're42-wa'); btn(act, 'صورة مقارنة جهات التمويل', image); }
      if (MG) { S.foSlot = el('div', 're83-slot'); resEl.append(S.foSlot); const p87 = el('div', 're83-main re87-two'); btn(p87, 'احسب من جديد', () => J.enabled ? journeySelect('ref') : foGate(() => need85('ref', () => whoFor(false)))); if (cust87()) btn(p87, 'احسب بنسبة من عندك', () => J.enabled ? journeySelect('custom') : need85('custom', customStart)); resEl.append(p87); /* r87: right / left */ const pr = el('div', 're83-main'); btn(pr, 'تعديل البيانات', () => need85(S.custom ? 'custom' : 'ref', () => editMenu(false, true), S.custom ? () => { S.custom = null; editMenu(false, true); } : null)); /* r85 */ if (R.results.length && cutOn('installment')) btn(pr, 'تقليل القسط', () => cutForm('installment', R));
        resEl.append(pr); } // r83: clear main choices after the full result
      if (!FIX) btn(act, 'تعديل المدة', () => (MG && !S.custom ? need85('ref', durationCard, customStart) : durationCard())); // r59: «تعديل المدة» hidden while the term is locked; r65: «تعديل البيانات» restored (it was swallowed by the r59 comment)
      if (R.results.length && PROD !== 'transfer') { if (cutOn('amount')) btn(act, 'تقليل مبلغ التمويل', () => cutForm('amount', R)); if (cutOn('installment') && !MG) btn(act, 'تقليل القسط', () => cutForm('installment', R)); }
      if (MG && FOon() && R.results.length) btn(act, 'خدمة متابعة إجراءات التمويل', () => { S.foArm = false; foStart(false); }); /* r87: same follow-up path, regular button */
      else if (FF() && R.results.length) btn(act, S.feeOk ? 'أتعاب المتابعة معروضة في البطاقات' : (T.follow_cta || 'خدمة متابعة إجراءات التمويل'), () => { if (S.feeOk) return; // r51: shown only after consent
          const s2 = sheet('خدمة متابعة إجراءات التمويل', 're42-pick'); applyTheme(s2.ov, cfg.theme); s2.body.append(el('p', 're42-note', (cfg.follow_fee || {}).terms || 'أتعاب متابعة إجراءات تمويلك لدى الجهة التمويلية، بند مستقل لا يُخصم من التمويل أو الدعم.'));
          btn(s2.body, 'أوافق على الشروط وأعرض الأتعاب', () => { s2.ov.remove(); S.feeOk = true; results(false); }, 're42-go wide'); });
      if (FOon() && R.results.length && !MG) btn(act, 'أرغب بالمتابعة', () => foStart(false), 're73-cta'); // r73 (r83: MG → «متابعة إجراءات التمويل» above)
      if (!FIX) btn(act, 'تقليل المدة', () => { if (FIX) return toast(fixMsg()); if (termOn()) return MG && !S.custom ? need85('ref', durationCard, customStart) : durationCard(); toast(tpl(T.term_reduce_unavailable || 'نعتذر منك يا {name}، تقليل المدة غير متاح حاليًا ضمن اشتراكك', S.data)); });
      resEl.append(act); r65After(R); resEl.append(discEl()); scroll();
      if (MG && fresh && (opt.mode !== 'client' || S.foNew)) { S.foArm = true; foAfter(R); } // r73 (r85: a NEW counted result arms the follow offer once)
      f99WaitDone0736=true;const f99Result0736=resEl;
try { if (PROD === 'transfer' && opt.mode === 'client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('display',{service:'transfer',step:'results_rendered'}); } catch (_) {}
      f99Wait0736.end(()=>W.f99CalcVisible0736(f99Result0736)&&S.last===R);
      try{if(PROD==='quote' && opt.mode==='client' && !trial && !opt.preview && !isOwner() && W.f99CalcVisible0736(f99Result0736) && S.last===R) window.F99Usage103?.note?.('display',{service:'mortgage',step:'results'});}catch(_f99u103){}
      }finally{if(!f99WaitDone0736)f99Wait0736.fail();}
    }
    function auditError107(host, handle, detailRank) {
      if (!host || host.querySelector('.re107-audit-error')) return;
      const p = el('div', 're42-note re107-audit-error'); p.setAttribute('role', 'status'); p.append(el('span', '', detailRank ? 'تعذر تأكيد تسجيل فتح التفاصيل. أعد محاولة تسجيل الفتح دون خصم حسبة.' : 'تعذر تأكيد حفظ سجل مراجعة النسب. الحسبة المعروضة لا تتغير؛ أعد محاولة حفظ السجل دون خصم حسبة.'));
      if (handle && typeof handle.retry === 'function') btn(p, detailRank ? 'إعادة تسجيل فتح التفاصيل' : 'إعادة حفظ السجل', async ev => { ev.target.disabled = true; try { if (detailRank) await W.F99ReviewMortgage107.open(handle, detailRank); else await handle.retry(); p.remove(); } catch (e) { ev.target.disabled = false; } }, 're42-mini'); host.append(p);
    }
    function auditWatch107(handle, host) { if (handle && handle.ready) Promise.resolve(handle.ready).catch(() => auditError107(host, handle)); }
    // ---------- r65: package quotas, client-rate calculation, contact, disclaimer ----------
    function MO() { return S.custom ? S.custom.months : S.months; }
    function customOn() { return MG && (cfg.package || {}).custom_enabled !== false && !(S.q65 && S.q65.custom_enabled === false); }
    function cust87() { return customOn() && (opt.mode !== 'client' || !S.q65 || custLeft() > 0); } // r87
    function custLeft() { const q = S.q65; return q ? Math.max(0, (Number(q.custom_max) || 0) - (Number(q.custom_used) || 0)) : 0; }
    function renewTxt() { const q = S.q65 || {}; return q.renewal_price ? ' تقدر تجدد باقتك بـ ' + q.renewal_price + ' ريال وتكمل.' : ''; }
    async function q65Fetch() { if (opt.mode !== 'client' || !MG || typeof finoRpc !== 'function') return;
      try { const le = await liveEntry(); if (!le.e) return; const e = le.e; const dev = e.deviceId || (typeof finoCentralDeviceId === 'function' ? finoCentralDeviceId() : '');
        const r = await finoRpc('f99r65_client_meter', { p_entry_token: e.entryToken, p_device_id: dev, p_request_id: null, p_kind: 'status' }, 12000);
        if (r && r.ok && r.data && r.data.ok !== false && Object.prototype.hasOwnProperty.call(r.data, 'r65')) { S.reviewPaid107 = !!r.data.r65; if (r.data.r65) { S.q65 = r.data.r65; q65Draw(); } } } catch (x) {} }
    function q65Draw() { if (!S.q65 || !Q65) return; Q65.innerHTML = ''; Q65.hidden = true; draw85(); } // r85: the path balances are one short line under the single indicator; no renewal box while any balance is left
    function customBank(c) { // «بنك آخر»: a neutral, client-named bank used only for this calculation (never saved)
      return { id: '__client', name: c.bankName, active: true, approved: true, included: true, test: false, plans: ['fixed', 'step'], rates: {}, logo: '' }; }
    function customCompare() { const c = S.custom, known = c.bank === '__client' ? E().resolveManualBank(c, cfg) : null, mx = Math.min(360, Number((cfg.package || {}).custom_max_term) || 360);
      const C2 = Object.assign({}, cfg, { limits: Object.assign({}, cfg.limits || {}, { max_term: mx }),
        banks: c.bank === '__client' ? [known || customBank(c)] : (cfg.banks || []).filter(b => b.id === c.bank) });
      return E().compare(inpScn(), C2, Object.assign(cmpOpt(), { plan: c.plan, months: c.months, extend: true, offers: {}, plans: {}, fixedTerm: undefined, rateTerm: undefined, custom: { rate: c.rate, bankName: c.bankName } })); }
    function customHead() { const c = S.custom; resEl.append(el('p', 're65-cnote', 'نسبة الربح أدخلها العميل بنفسه، وليست من النسب المرجعية المعتمدة لدى FINO99.'), // r83
      el('p', 're42-meta', 'البنك: ' + c.bankName + ' — النسبة المدخلة: ' + c.rate + '% — ' + (c.plan === 'step' ? 'القسط المتغير' : 'القسط الثابت'))); }
    function customStart() { if (J.enabled) { const B=bal85(); if (!B || !B.cl || !customOn()) return journeyUnavailable('custom'); J.path='custom'; journeyDraw(); } clearDock(); if (MG && resEl) { resEl.remove(); resEl = null; } /* r85: no old result behind the new questions */ const P = {};
      const banks = (cfg.banks || []).filter(b => b && b.active !== false && b.included !== false && (trial || opt.mode === 'owner' || b.test !== true));
      bot(tpl(T.r65_custom_cta || 'يا {name}، عندك عرض أو نسبة خاصة عطتك إياها إحدى جهات التمويل؟ احسب عليها بنفسك وقارنها بحسابتك.', S.data));
      const rate = () => textIn('r65_rate', 'money', v => { const n = Number(digits(String(v).replace(/[%٪\s]/g, ''))); if (!(Number.isFinite(n) && n > 0 && n <= 30)) return 'اكتب النسبة مثل 5.25 أو ٥٫٢٥٪'; P.rate = Math.round(n * 10000) / 10000; me(P.rate + '%'); plan(); }, 'مثال: 5.25');
      const plan = () => choice('r65_plan', [{ label: 'القسط الثابت', value: 'fixed' }, { label: 'القسط المتغير', value: 'step' }], v => { P.plan = v; term(); });
      const term = () => textIn('r65_term', 'text', v => { const s0 = String(v); const n = Number(digits(s0.replace(/[^0-9٠-٩۰-۹.,٫]/g, ''))); if (!(Number.isFinite(n) && n > 0)) return 'اكتب المدة مثل 240 شهر أو 20 سنة';
        const yrs = /سن|عام|year|yr/i.test(s0) || (!/شه|month|m\b/i.test(s0) && n <= 40); const m = Math.round(yrs ? n * 12 : n); const mx = Math.min(360, Number((cfg.package || {}).custom_max_term) || 360);
        if (m < 12 || m > mx) return 'المدة من 12 إلى ' + mx + ' شهرًا (' + durTxt(mx) + ')'; P.months = m; me(m + ' شهر (' + durTxt(m) + ')'); customRun(P); }, 'مثال: 240 شهر أو 20 سنة');
      choice('r65_bank', banks.map(b => ({ label: b.name, value: b.id, logo: logoBox(b) })).concat([{ label: 'بنك آخر', value: '__other' }]), v => {
        if (v === '__other') return textIn('r65_bank_name', 'text', s0 => { if (s0.length < 2) return 'اكتب اسم البنك'; P.bank = '__client'; P.bankName = s0.replace(/[<>]/g, '').slice(0, 60); me(P.bankName); rate(); }, 'اسم البنك');
        P.bank = v; P.bankName = (banks.find(b => b.id === v) || {}).name || ''; rate(); }, { grid: true }); }
    function customRun(P) { if (!J.enabled || S.last) S.history.push(snapshot()); if (J.enabled) { S.months=P.months; S.plan=P.plan; S.extend=true; } S.custom = { bank: P.bank, bankName: P.bankName, rate: P.rate, plan: P.plan, months: P.months }; S.cut = null; S.offers = {}; S.plans = {};
      let R = null; try { R = compute(); } catch (e) { R = null; } results(!!(R && R.results.length)); } // r65: a result that cannot be computed is shown without deducting
    function contactBox() { const c = cfg.contact || {}; if (c.enabled !== true) return null; const wa = String(c.whatsapp || '').replace(/\D/g, '');
      const links = (c.links || []).filter(l => l && /^https:\/\//.test(l.url || '')); const snap = /^https:\/\//.test(c.snap_url || '') ? c.snap_url : '';
      if (!wa && !snap && !links.length) return null; const box = el('div', 're65-contact'); box.append(el('b', '', c.text || T.r65_contact_text || 'للاستفسار وبدء الإجراءات'));
      const row = el('div', 're42-actions'); if (wa.length >= 9) btn(row, 'واتساب', () => window.open('https://wa.me/' + wa, '_blank', 'noopener'), 're42-wa');
      if (snap) { const b = btn(row, '', () => window.open(snap, '_blank', 'noopener'), 're42-mini'); if (/^https:\/\//.test(c.snap_logo || '')) { const im = el('img', 're65-snap'); im.src = c.snap_logo; im.alt = ''; b.append(im); } b.append(el('span', '', 'سناب شات')); }
      links.slice(0, 6).forEach(l => btn(row, String(l.label || 'خدمة').slice(0, 40), () => window.open(l.url, '_blank', 'noopener'), 're42-mini')); box.append(row); return box; }
    function discEl() { const t = T.disclaimer || '', k = 'حسبة مبدئية', p = el('p', 're42-disc'); const i = MG ? t.indexOf(k) : -1;
      if (i < 0) { p.textContent = t; return p; } p.append(document.createTextNode(t.slice(0, i)), el('b', '', k), document.createTextNode(t.slice(i + k.length))); return p; }
    function r65After(R) { if (!MG) return;
      if (S.custom) { const w = el('div', 're42-actions re65-cact'); if (!cust87()) btn(w, 'تعديل النسبة', () => need85('custom', customStart), 're42-mini'); /* r87: «احسب بنسبة من عندك» above does the same */
        btn(w, 'الرجوع للحسبة بالنسب المرجعية', () => { if (J.enabled) return journeySelect('ref'); S.history.push(snapshot()); S.custom = null; S.offers = {}; S.plans = {}; S.cut = null; results(true); }, 're42-mini'); resEl.append(w); }
      /* r87: «احسب بنسبة من عندك» is the left button next to «احسب من جديد» — no marketing box */
      const cb = contactBox(); if (cb) resEl.append(cb); }
    // r48: reduce amount / installment (no new usage: results(false) is not metered)
    function cutForm(type, R) {
      const old = resEl.querySelector('.re42-cut'); if (old) old.remove();
      const best = R.results[0]; const cur = type === 'amount' ? best.amount : Math.max.apply(null, best.pays);
      const f = el('form', 're42-input re42-cut'); const i = el('input'); i.type = 'text'; i.inputMode = 'decimal'; i.autocomplete = 'off';
      i.placeholder = type === 'amount' ? 'المبلغ المطلوب (أقل من ' + fmt(cur) + ')' : 'القسط المطلوب (أقل من ' + fmt(cur) + ')';
      const go = btn(null, 'تطبيق', null, 're42-go'); go.type = 'submit'; const err = el('div', 're42-err');
      f.append(el('b', '', type === 'amount' ? 'كم مبلغ التمويل اللي تبيه؟' : 'كم القسط الشهري اللي يناسبك؟'), i, go, err);
      f.onsubmit = ev => { ev.preventDefault(); const v = money(i.value); if (!(v >= 1000 || (type === 'installment' && v >= 100)) || !(v < cur)) { err.textContent = 'اكتب رقمًا أقل من ' + fmt(cur) + ' ريال'; return; }
        S.history.push(snapshot()); S.cut = { type, value: v }; results(false,type==='installment'?'installment':'update'); };
      const act = resEl.querySelector('.re42-actions'); resEl.insertBefore(f, act); setTimeout(() => { try { i.focus({ preventScroll: true }); } catch (e) {} }, 60);
    }
    function stageLine(s, N) { if (MG) return stLbl65(s) + ': ' + fmt2(s.raw != null ? s.raw : s.amount) + ' ريال'; return (s.from === s.to ? 'الشهر ' + s.from : 'من الشهر ' + s.from + (s.to === N ? ' حتى نهاية التمويل' : ' إلى ' + s.to)) + ': ' + s.amount.toLocaleString('en-US') + ' ريال'; }
    const ORD = ['الترشيح الأول', 'الترشيح الثاني', 'الترشيح الثالث'];
    const FF = () => MG && (cfg.follow_fee || {}).enabled === true; // r65: follow-up fee offer inside the mortgage package only
    function followFee(b) { const F = cfg.follow_fee || {}; const sa = b.sup || {}; const up = sa.upfrontCounted && sa.upfront > 0 ? sa.upfront : 0;
      const base = F.base === 'bank_amount' ? b.amount : b.amount + up; // the Etizaz loan is never part of the base; nothing is counted twice
      return F.mode === 'fixed' ? Math.max(0, Number(F.fixed) || 0) : Math.round(base * Math.max(0, Number(F.pct == null || F.pct === '' ? 2.5 : F.pct))) / 100; }
    function sumRows(b) { const sa = b.sup || {}; const up = sa.upfrontCounted && sa.upfront > 0 ? sa.upfront : 0; const ez = b.etz ? b.etz.amount : 0; const blocked = S.data.supported && sa.key === 'upfront' && sa.upfront > 0 && !sa.upfrontCounted;
      if (!up && !ez && !blocked) return null; const w = el('div', 're42-sum');
      if (MG) { w.append(kv('مبلغ التمويل العقاري من جهة التمويل', fmt(b.amount) + ' ريال')); if (ez) w.append(kv('+ قرض اعتزاز الحسن', fmt(ez) + ' ريال')); if (up) w.append(kv('+ الدعم السكني المقدم', fmt(up) + ' ريال')); else if (blocked) w.append(kv('الدعم السكني المقدم', 'غير مجموع مع اعتزاز')); return w; } /* r84 (r88: total shown once, in the card header) */
      if (up || ez) w.append(kv(MG && up ? 'تمويل البنك' : 'مبلغ التمويل العقاري من البنك', fmt(b.amount) + ' ريال'));
      if (up) w.append(kv(MG ? 'الدعم السكني المقدم' : '+ الدعم السكني المقدم', fmt(up) + ' ريال')); else if (blocked) w.append(kv('الدعم السكني المقدم', 'غير مجموع مع اعتزاز'));
      if (ez) w.append(kv('+ قرض اعتزاز الحسن', fmt(ez) + ' ريال'));
      if (MG && up ? ez : (up || ez)) { /* r55: with support only, the big number already is the total */ const t = el('div', 're42-kv re42-tot'); t.append(el('span', '', '= إجمالي القيمة المتاحة لشراء العقار'), el('b', '', fmt(b.propertyValueR) + ' ريال')); w.append(t); }
      return w; }
    function bankCard(b, i) { // r51: debt-transfer results style (white card, navy name, big blue amount, labelled metrics); details folded
      const c = el('div', 're42-bank' + (i === 0 ? ' top1' : '')); c.dataset.bank = b.id; c.tabIndex = 0; c.setAttribute('role', 'button'); // r54: tap → text / image
      if (MG) REVIEW_CARDS107.set(c, {handle: S.reviewHandle107, rank: i + 1});
      c.addEventListener('click', ev => { if (ev.target.closest('button,a,summary,details,input,select')) return; if (MG) togDet(c); else pickBank(b, i); });
      c.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target === c) { ev.preventDefault(); if (MG) togDet(c); else pickBank(b, i); } });
      const rk = el('div', 're42-rk'); rk.append(el('span', 're42-rkl', S.custom ? 'حسبة بنسبة مدخلة من العميل' : (ORD[i] || ('الترشيح ' + (i + 1))))); if (S.data.salary_bank && S.data.salary_bank === b.id) rk.append(el('span', 're42-tag salary', 'بنك نزول راتبك')); c.append(rk);
      const h = el('div', 're42-bh'); h.append(logoBox(b)); const nm = el('div', 're42-bn'); nm.append(el('b', '', b.name));
      const tg = el('div', 're42-tags'); if (!MG && b.rateSource === 'same_margin') tg.append(el('small', 're42-tag est', 'تقديري — المتزايد غير معتمد من البنك')); if (MG && b.rateSource !== 'owner_sim') tg.append(el('small', 're42-tag est', b.rateSource === 'client' ? 'نسبة مدخلة من العميل — ليست نسبة معلنة من FINO99' : 'نسبة مرجعية مبدئية')); /* r65 */ /* r59 */ if (b.rateSource === 'owner_sim') tg.append(el('small', 're42-tag test', 'محاكاة داخلية للمالك')); if (b.test) tg.append(el('small', 're42-tag test', 'بنك اختبار')); if (tg.childNodes.length) nm.append(tg);
      const rt = el('div', 're42-rate'); rt.append(el('b', '', pct(b.rate)), el('small', '', b.method === 'flat' ? 'هامش ربح ثابت' : 'هامش الربح السنوي')); h.append(nm, rt); c.append(h);
      if (MG && W.F99ReviewMortgage107) W.F99ReviewMortgage107.notice(c, b.review107); // HTML only: never canvas, share text, export, or a sibling recommendation
      const tot84 = MG && (upOf(b) > 0 || !!(b.etz && b.etz.amount > 0)); /* r84 */ const amt = el('div', 're42-amt'); amt.append(el('small', '', PROD === 'transfer' ? 'مبلغ التمويل اللازم للتحويل' : (tot84 ? 'إجمالي المبلغ المتاح لشراء العقار' : (MG ? 'مبلغ التمويل العقاري من جهة التمويل' : (upOf(b) ? (T.total_with_support || 'إجمالي التمويل المتاح مع الدعم') : 'مبلغ التمويل العقاري من البنك')))), el('b', '', fmt(tot84 ? b.propertyValueR : b.amount + upOf(b)) + ' ريال')); c.append(amt); // r55
      { const tb = trBox(b); if (tb) c.append(tb); } // r54
      { const sv = sumRows(b); if (sv) c.append(sv); }
      const det = MG ? el('div', 're55-det') : c; if (MG) { det.hidden = true; const s0 = b.stages[0] || {}; const q = el('div', 're55-q'); // r55
        q.append(kv(b.plan === 'fixed' || b.stages.length < 2 ? 'القسط الشهري' : 'القسط المتغير — يبدأ من', fmt2(s0.raw != null ? s0.raw : (s0.amount != null ? s0.amount : b.firstInstallment)) + ' ريال')); c.append(q);
        const ac = el('div', 're55-act'); btn(ac, 'عرض التفاصيل', () => togDet(c), 're42-mini re55-tg'); btn(ac, 'صورة النتيجة', () => bankImage(b, i), 're42-mini'); btn(ac, 'مشاركة', () => bankShareChoice(b, i), 're42-mini re42-wa'); btn(ac, 'حفظ الصورة', () => saveImg(b, i), 're42-mini'); c.append(ac);
        if(typeof readyFollow701==='function'&&readyFollow701()&&nativeMortgageCard()&&PROD==='quote'&&S.data.property==='ready'&&!Array.from(ac.querySelectorAll('button')).some(n=>n.textContent==='عرض البطاقة المختصرة للحسبة')){
          const compact=btn(ac,'عرض البطاقة المختصرة للحسبة',()=>bankCompact701(b,i),'re42-mini');compact.dataset.card701Compact='';
        }
      } /* r87: no WhatsApp line inside the recommendation cards (image footer only) */
      const ins = el('div', 're42-ins'); ins.append(el('small', '', b.stages.length > 1 ? 'الأقساط حسب الفترات' : 'القسط الشهري'));
      const stl = b.stages.length > 7 ? b.stages.slice(0, 6).concat([b.stages[b.stages.length - 1]]) : b.stages;
      stl.forEach((st, k) => { if (b.stages.length > 7 && k === 6) ins.append(el('div', 're42-insr gap', '…')); const r = el('div', 're42-insr' + (st.post ? ' post' : ''));
        r.append(el('span', '', (MG ? stLbl65(st) : (st.from === st.to ? 'الشهر ' + st.from : 'الشهر ' + st.from + ' – ' + st.to) + (st.post ? ' (بعد التقاعد)' : ''))), el('b', '', fmt2(st.raw != null ? st.raw : st.amount) + ' ريال')); ins.append(r); }); det.append(ins);
      const g = el('div', 're42-grid'); const FE = b.fees || {};
      g.append(kv('إجمالي الأرباح', fmt(b.profit) + ' ريال'), kv('المدة', b.months + ' شهرًا (' + durTxt(b.months) + ')'), kv('الرسوم الإدارية', FE.fee > 0 ? fmt2(FE.total) + ' ريال' + (FE.vat > 0 ? ' شاملة الضريبة' : '') : (FE.mode === 'exempt' ? 'معفاة' : 'لا توجد')), kv('إجمالي السداد', fmt(b.totalDue) + ' ريال'));
      if (S.feeOk && FF()) g.append(kv('أتعاب متابعة الإجراءات (بند مستقل)', fmt2(followFee(b)) + ' ريال'));
      det.append(g);
      if (MG && !S.custom) { const bc = (cfg.banks || []).find(x => x && x.id === b.id); if (bc && bc.ref_note) det.append(el('p', 're42-muted re65-ref', bc.ref_note)); } // r65: reference source/date
      if (S.feeOk && FF()) { const fw = el('div', 're42-actions'); btn(fw, S.follow && S.follow.id === b.id ? 'اخترت المتابعة على هذا البنك ✓' : 'أبي المتابعة على هذا البنك', () => followPick(b, i), 're42-mini re65-fbtn'); det.append(fw); }
      const dt = el('details', 're42-more-d'); dt.append(el('summary', '', 'تفاصيل الاستقطاع والأقساط')); if (OWN) dt.append(ptableEl(b)); // r58: deduction table + fee split for the owner only
      if (FE.fee > 0 && OWN) dt.append(kv('الرسوم قبل الضريبة', fmt2(FE.fee) + ' ريال'), kv('ضريبة القيمة المضافة (' + FE.vatPct + '%)', fmt2(FE.vat) + ' ريال'));
      const ch = el('div', 're42-chips'); (PROD === 'transfer' ? chipsT(b) : chipsFor(b, S.data, cfg)).forEach(t => ch.append(el('span', '', t))); if (OWN) { dt.append(ch); det.append(dt); } else det.append(ch);
      const nt = []; if (b.termCut) nt.push('مدة هذا البنك أقصر حسب حدوده'); if (b.amountCapped) nt.push('المبلغ محدود بالحد الأعلى لدى البنك'); if (b.reduced) nt.push(b.reduced === 'amount' ? 'المبلغ مخفّض حسب طلبك بنفس المدة والنسبة' : 'القسط مخفّض حسب طلبك بنفس المدة والنسبة');
      if (nt.length) det.append(el('p', 're42-muted', nt.join(' — ')));
      if (b.offer) c.append(el('div', 're42-applied', 'مطبّق: ' + b.offer.title));
      const offs = el('div', 're42-offers');
      (b.offers || []).forEach(o => {
        if (b.offer && b.offer.id === o.id) return;
        if (o.kind === 'fixed') btn(offs, T.fixed_offer_cta || 'عرض خاص للقسط الثابت', () => tryOffer(b, o, null, 'fixed'), 're42-offer');
        else if (o.kind === 'entity') btn(offs, T.entity_offer_cta || 'عندنا عرض خاص لبعض الجهات — اكتشف إذا يشملك', () => entityPick(b, o), 're42-offer');
        else if (o.eligibleNow) btn(offs, 'عرض خاص: ' + o.title, () => tryOffer(b, o, null, o.plan && o.plan !== 'any' ? o.plan : null), 're42-offer');
      });
      if (offs.childNodes.length) det.append(offs);
      if (MG) c.append(det);
      return c;
    }
    async function followPick(b, i) { // r65: the client picks the bank/result for the follow-up offer; no contract or financial obligation is created
      const fee = followFee(b); S.follow = { id: b.id, name: b.name, rate: b.rate, amount: b.amount, fee, plan: b.plan, months: b.months };
      const s2 = sheet('متابعة إجراءات التمويل — ' + b.name, 're42-pick'); applyTheme(s2.ov, cfg.theme); const g2 = el('div', 're42-grid');
      g2.append(kv('البنك', b.name), kv('هامش الربح', pct(b.rate) + ' — ' + PLN(b.plan)), kv('مبلغ التمويل من البنك', fmt(b.amount) + ' ريال'), kv('أتعاب متابعة الإجراءات (بند مستقل)', fmt2(fee) + ' ريال')); s2.body.append(g2);
      s2.body.append(el('p', 're42-note', 'الأتعاب بند مستقل لا يدخل في أرباح البنك أو مبلغ التمويل، ولا يُنشأ أي عقد أو التزام مالي بمجرد هذا العرض.'));
      const im = el('img', 're65-fimg'); im.alt = 'صورة النتيجة — ' + b.name; s2.body.append(im); const cb = contactBox(); if (cb) s2.body.append(cb);
      btn(s2.body, 'مشاركة عبر واتساب', () => shareTxt(bankText(b, i) + '\nأرغب بالمتابعة على هذا البنك.'), 're42-go wide re42-wa'); btn(s2.body, 'صورة النتيجة', () => imgOf(b, i, { follow: S.follow }).then(r => imgSheet(r, 'صورة النتيجة — ' + b.name), () => toast('تعذر إنشاء الصورة', true)), 're42-go wide alt');
      try { const r = await imgOf(b, i, { follow: S.follow }); im.src = r.url; } catch (e) { im.remove(); } }
    // ---------- r73: follow-up fee discount offer, renewal at the last use, review → rating → exit ----------
    function readyFollow701(){return PROD==='quote'&&opt.mode==='client'&&!trial&&!opt.preview&&!isOwner()&&S.data.property==='ready';}
    function FOc() { return Object.assign({}, FO_DEF, cfg.follow_offer || {}); } function FOon() { return MG && FOc().enabled === true; }
    function p2(n) { return Number(n).toFixed(2); } function r2(n) { return Math.round(n * 100) / 100; }
    function foLeft() { const q = S.q65; if (!q) return null; const rm = Number(q.ref_max) || 0, cm = Number(q.custom_max) || 0; const rl = Math.max(0, rm - (Number(q.ref_used) || 0)), cl = q.custom_enabled !== false && customOn() && cm > 0 ? Math.max(0, cm - (Number(q.custom_used) || 0)) : 0; return rl + cl; }
    function foFee(b, o) { const F = FOc(); const P = Math.max(0, Number(o && o.pct != null ? o.pct : F.pct) || 0), Z0 = Math.min(P, Math.max(0, Number(o && o.disc != null ? o.disc : F.disc) || 0)), G = !o || o.granted !== false, Z = G ? Z0 : 0; const rr = x => (E() ? E().r1(x) : Math.round(x)); const amt = rr(Number(b.amount) || 0), up = rr(upOf(b)), base = amt + up; // base = bank financing + upfront support counted on top, as displayed to the client (never twice; Etizaz and monthly support excluded)
      const oh = Math.round(base * P), dh = Math.round(base * Z); return { P, Z, A: r2(P - Z), G, amt, up, base, orig: oh / 100, disc: dh / 100, after: (oh - dh) / 100 }; } // r75: one rule in halalas — after = original − discount exactly
    // r75: the offer validity (10 days from first issue) is recorded on the server per code; it never restarts on refresh/reopen/review
    function foNow() { return Date.now() + (S.foOfs || 0); } function foOk() { const t = S.foSt; return !!(t && (t.accepted || foNow() < Date.parse(t.expires_at))); }
    function foDt(v) { const d = new Date(v); try { return d.toLocaleString('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' (بتوقيت السعودية)'; } catch (x) { const z = new Date(d.getTime() + 3 * 3600e3); return z.toISOString().slice(0, 16).replace('T', ' ') + ' (بتوقيت السعودية)'; } }
    async function foSync(act, info) { try { if (opt.mode !== 'client') { if (!S.foSt) { const n = Date.now(); S.foSt = { ok: true, issued: true, issued_at: new Date(n).toISOString(), expires_at: new Date(n + 864e6).toISOString(), now: new Date(n).toISOString(), pct: FOc().pct, disc: FOc().disc, accepted: false, local: true }; } S.foSt.granted = foOk(); return S.foSt; }
        const le = await liveEntry(); const e = le.e; if (!e || typeof finoRpc !== 'function') return null; const dev = e.deviceId || (typeof finoCentralDeviceId === 'function' ? finoCentralDeviceId() : '');
        const r = await finoRpc('f99r75_follow_offer', { p_entry_token: e.entryToken, p_device_id: dev, p_action: act, p_info: info || {} }, 12000); const t = r && r.ok && r.data; if (!t || t.ok === false || !t.issued) return null; S.foSt = t; S.foOfs = Date.parse(t.now) - Date.now(); return t; } catch (x) { return null; } }
    function foAfter(R) { r73css(); S.foN = (S.foN || 0) + 1; const left = foLeft(), last = left === 0; // shown after the first and the final counted calculation only
      if (last) rnGate(); } // r84: the offer appears only when the client leaves the complete result (foGate)
    function foInline() { const F = FOc(), slot = S.foSlot; if (!slot || !slot.isConnected) return; foSync('issue').then(t => { if (!slot.isConnected || !t) return; if (!foOk()) { S.foOff = true; return; }
      const c = el('div', 're83-foc'); c.append(el('b', 're83-fot', tpl(F.title, S.data)), el('p', 're83-fos', (readyFollow701()?'عرض الخصم لفترة محدودة':String(F.sub || '').replace(/\{disc\}/g, p2(F.disc)))), el('p', 're73-ex', 'ينتهي العرض: ' + foDt(t.expires_at)), el('p', 're83-foh', 'اضغط «خدمة متابعة إجراءات التمويل» واختر جهة التمويل.')); slot.innerHTML = ''; slot.append(c); }); }
    // r85: balance check BEFORE a new calculation — the client never fills data for a path without balance
    function bal85() { const q = S.q65; if (!MG || opt.mode !== 'client' || !q) return null; const rm = Number(q.ref_max) || 0, cm = Number(q.custom_max) || 0, cOn = q.custom_enabled !== false && customOn() && cm > 0;
      return { rl: Math.max(0, rm - (Number(q.ref_used) || 0)), cl: cOn ? Math.max(0, cm - (Number(q.custom_used) || 0)) : 0 }; }
    const CA85 = n => (typeof W.F99CalcCountAr === 'function' ? W.F99CalcCountAr(n) : n + ' حسبات');
    async function need85(kind, fn, alt) { const go = f => { try { f(); } catch (e) {} };
      if (!MG || opt.mode !== 'client') return go(fn); if (!S.q65 && S.q65P) { try { await Promise.race([S.q65P, new Promise(z => setTimeout(z, 6000))]); } catch (x) {} }
      const B = bal85(); if (J.enabled && B && (kind==='custom' ? !B.cl : !B.rl)) return journeyUnavailable(kind); if (!B) return go(fn); if ((kind === 'custom' ? B.cl : B.rl) > 0) return last87(kind, () => go(fn)); if (!B.rl && !B.cl) return out85(); /* r87 */
      clearDock(); const w = el('div', 're42-choices');
      if (kind === 'custom') { bot(tpl('يا {name}، انتهت حسباتك بإدخال النسبة بنفسك، وباقي لك ' + CA85(B.rl) + ' بالنسب المرجعية.', S.data)); if (alt) btn(w, 'احسب بالنسب المرجعية', () => { clearDock(); last87('ref', () => go(alt)); }, 're42-chip'); }
      else { bot(tpl('يا {name}، انتهت حسباتك بالنسب المرجعية، وباقي لك ' + CA85(B.cl) + ' بإدخال النسبة بنفسك.', S.data)); btn(w, 'احسب بنسبة من عندك', () => { clearDock(); last87('custom', () => go(alt || fn)); }, 're42-chip'); }
      if (w.childNodes.length) dock.append(w); scroll(); }
    function out85() { clearDock(); bot(tpl('يا {name}، انتهت حسبات باقتك.' + (resEl && resEl.isConnected ? ' آخر نتيجة لك ظاهرة فوق، وتقدر تراجعها وتحفظ صورتها وتشاركها بدون خصم.' : ''), S.data));
      const q = S.q65 || {}; if (S.rnAsked || rnSeen85()) { if (/^https:\/\//.test(q.renewal_url || '')) { const w = el('div', 're42-choices'); btn(w, 'جدد باقتك', () => window.open(q.renewal_url, '_blank', 'noopener'), 're42-chip'); dock.append(w); } scroll(); return; } scroll(); renewAsk(); }
    function last87(kind, f) { const B = bal85(), q = S.q65 || {}; const n = B ? (kind === 'custom' ? B.cl : B.rl) : 0; const k = kind + ':' + (kind === 'custom' ? q.custom_used : q.ref_used) + ':' + (q.cycle != null ? q.cycle : ''); /* r87: before the last calculation of a path only */
      if (n !== 1 || S.ok87 === k) return f(); r73css(); const s2 = sheet('آخر حسبة في هذا المسار', 're42-pick re85-c re87-last'); applyTheme(s2.ov, cfg.theme);
      const back = () => { s2.ov.remove(); if (!(resEl && resEl.isConnected)) { clearDock(); const w = el('div', 're42-choices'); btn(w, 'متابعة الحسبة', () => { clearDock(); last87(kind, f); }, 're42-chip'); dock.append(w); scroll(); } };
      const x = s2.head.querySelector('.re42-x'); if (x) x.onclick = back; const c = el('div', 're73-card'); c.append(el('p', 're87-lq', 'هذه آخر حسبة متاحة لك في هذا المسار. هل ترغب بالمتابعة؟'));
      btn(c, 'متابعة', () => { S.ok87 = k; s2.ov.remove(); f(); }, 're42-go wide'); btn(c, 'رجوع', back, 're42-go wide alt'); s2.body.append(c); }
    function rnSeen85() { try { return !!(TKT() && W.sessionStorage.getItem('f99r85rn:' + TKT())); } catch (x) { return false; } }
    function foGate(fn, last) { const go = () => { try { fn(); } catch (e) {} }; /* r85: only on «احسب من جديد» / exit, once per NEW complete result (armed by the counted result); centered card */
      if (!MG || !FOon() || S.foOff || S.foSent || !S.foArm || !(S.last && S.last.results && S.last.results.length)) return go(); S.foArm = false;
      r73css(); const F = FOc(); const s2 = sheet('خصم أتعاب المتابعة', 're42-pick re73-fo re84-fo re85-c'); applyTheme(s2.ov, cfg.theme); let fin = false; const close = f => { if (fin) return; fin = true; s2.ov.remove(); f(); };
      const x = s2.head.querySelector('.re42-x'); if (x) x.onclick = () => close(go); const sp = el('div', 're73-spin'); sp.append(el('i', 're73-ring'), el('p', '', 'نبحث لك عن خصم على أتعاب المتابعة…')); s2.body.append(sp);
      Promise.all([foSync('issue'), new Promise(z => setTimeout(z, 1200))]).then(([t]) => { if (fin) return; if (!t || !foOk()) { if (t) S.foOff = true; return close(go); } sp.remove(); const c = el('div', 're73-card');
        c.append(el('h3', '', tpl('مبروك يا {name} 🎉', S.data)), el('p', 're73-big', (readyFollow701()?'عرض الخصم لفترة محدودة':String(F.sub || '').replace(/\{disc\}/g, p2(F.disc)))), el('p', 're73-ex', 'ينتهي العرض: ' + foDt(t.expires_at)));
        btn(c, 'أرغب بالمتابعة', () => close(() => foStart(!!last)), 're42-go wide'); btn(c, 'ليس الآن', () => close(go), 're42-go wide alt'); s2.body.append(c); }); }
    function rnGate() { const q = S.q65; if (S.rnAsked || rnSeen85() || !q || foLeft() !== 0 || !/^https:\/\//.test(q.renewal_url || '')) return; clearDock(); btn(dock, 'تم، قرأت النتيجة', () => { clearDock(); renewAsk(); }, 're42-go wide'); /* r85 */ } // r79: the renewal offer only after the client has read the last result
    function foOffer(last) { const F = FOc(); const s2 = sheet('خصم أتعاب المتابعة', 're42-pick re73-fo'); applyTheme(s2.ov, cfg.theme); const x = s2.head.querySelector('.re42-x'); if (x) x.onclick = () => { s2.ov.remove(); foNo(last); };
      const sp = el('div', 're73-spin'); sp.append(el('i', 're73-ring'), el('p', '', F.checking)); s2.body.append(sp);
      Promise.all([foSync('issue'), new Promise(z => setTimeout(z, 1100))]).then(([t]) => { if (!t || !foOk()) { s2.ov.remove(); if (t) S.foOff = true; if (last) rnGate(); return; } /* r79: no offer shown → renewal only after «تم، قرأت النتيجة» */ sp.remove(); const c = el('div', 're73-card'); c.append(el('h3', '', tpl(F.title, S.data)), el('p', 're73-big', (readyFollow701()?'عرض الخصم لفترة محدودة':String(F.sub || '').replace(/\{disc\}/g, p2(F.disc)))), el('p', '', F.body), el('p', 're73-slo', F.slogan), el('p', 're73-vl', (readyFollow701()?'':String(F.valid || FO_DEF.valid).replace(/\{after_pct\}/g, p2(r2(Number(t.pct) - Number(t.disc)))))), el('p', 're73-ex', 'ينتهي العرض: ' + foDt(t.expires_at)));
        btn(c, 'أرغب بالمتابعة', () => { s2.ov.remove(); foStart(last); }, 're42-go wide'); btn(c, 'ليس الآن', () => { s2.ov.remove(); foNo(last); }, 're42-go wide alt'); s2.body.append(c); }); }
    function foNo(last) { S.foOff = true; if (last) renewAsk(); }
    function foStart(last) { r73css(); const L = (S.last && S.last.results) || []; if (!L.length) return toast('لا توجد نتيجة محسوبة للمتابعة', true); if (L.length === 1) return foReview(L[0], 0, last, false);
      const s2 = sheet('اختر جهة التمويل للمتابعة', 're42-pick re73-pk'); applyTheme(s2.ov, cfg.theme); const x = s2.head.querySelector('.re42-x'); if (x) x.onclick = () => { s2.ov.remove(); if (last) renewAsk(); };
      s2.body.append(el('p', 're42-note', 'هذه جهات التمويل المحتسبة فعليًا في حسبتك. اختر الجهة التي ترغب بالمتابعة لديها:'));
      L.forEach((b, i) => { const s0 = b.stages[0] || {}; const c = btn(s2.body, '', () => { s2.ov.remove(); foReview(b, i, last, true); }, 're83-bc'); const h = el('span', 're83-bch'); h.append(logoBox(b), el('b', '', b.name)); c.append(h); // r83: one card per bank
        [['نسبة الربح', pct(b.rate) + ' — ' + PLN(b.plan)], [upOf(b) ? 'إجمالي التمويل مع الدعم' : 'مبلغ التمويل', fmt(b.amount + upOf(b)) + ' ريال'], [b.plan === 'fixed' || b.stages.length < 2 ? 'القسط الشهري' : 'القسط المتغير — يبدأ من', fmt2(s0.raw != null ? s0.raw : (s0.amount != null ? s0.amount : b.firstInstallment)) + ' ريال']].forEach(([a, v]) => { const r = el('span', 're83-bcr'); r.append(el('span', '', a), el('b', '', v)); c.append(r); }); c.append(el('span', 're83-bcg', 'اختيار هذه الجهة للمتابعة')); }); }
    function mortgageReview0218(s2,b,t,f,g,ok,x) {
      if(PROD!=='quote'||opt.mode!=='client'||trial||opt.preview||isOwner()||!s2.ov.isConnected)return;
      const yes=s2.body.querySelector('button.re42-wa');
      if(!yes||!x)return;
      const back=s2.body.querySelector('button.alt'),notes=[...s2.body.querySelectorAll(':scope > p.re42-note')];
      const discounted=f.G&&f.disc>0&&f.orig>f.after,name=first(S.data);
      const h=el('section','f49-card f49-completion-request f39-fee f96-fee');
      h.setAttribute('role','dialog');h.setAttribute('aria-modal','true');h.setAttribute('aria-label','طلب المتابعة — '+b.name);h.tabIndex=-1;
      const hero=el('div','f39-hero');h.append(hero);
      const unit701=readyFollow701();
      if(unit701){
        h.style.overflowY='auto';h.style.overscrollBehavior='contain';h.style.maxHeight='calc(100dvh - 20px)';
        const intro=el('p','f39-lead','اختصر مشاويرك، ونتابع نيابة عنك إجراءات التمويل');
        const speed=el('strong','hq701-fast','ننجزك بأسرع وقت بدون تعقيدات');speed.style.cssText='display:table;margin:5px auto 0;border-radius:9px;padding:3px 12px;background:#fff5f2;color:#ae1628;font-size:15px;font-weight:900;line-height:1.6';
        const exp=el('p','hq701-experience','خبرتنا تتجاوز 18 سنة');exp.style.cssText='margin:6px auto 0;color:#ffe19a;font-weight:800;font-size:15px;line-height:1.55';
        hero.append(el('div','f39-congrats',discounted?'مبروك'+(name?' يا '+name:'')+' 🎉':'طلب المتابعة'),intro,speed,exp,el('p','f39-entity','الجهة المرشحة: '+b.name));
      }else{
      hero.append(el('div','f39-congrats',discounted?'مبروك'+(name?' يا '+name:'')+' 🎉':'طلب المتابعة'),el('p','f39-lead','اختصر مشاويرك، ونتابع نيابةً عنك إجراءات التمويل\nسرعة الإنجاز بدون تعقيدات'),el('p','f39-entity','الجهة المرشحة: '+b.name));
      }
      const box=el('div','f39-price');hero.append(box);
      if(unit701)list701(h,FOc());
      if(discounted){const was=el('div','f39-was');was.append(el('small','f96-cap','الأتعاب قبل الخصم'),el('s','f96-old',fmt2(f.orig)+' ريال'));box.append(was);}
      box.append(el('small','f39-label',discounted?'الأتعاب بعد الخصم':'أتعاب المتابعة'),el('div','f39-now',fmt2(f.after)+' ريال'));
      if(discounted){
        const chips=el('div','f96-chips');chips.append(el('span','f39-save','وفّرنا لك: '+fmt2(f.disc)+' ريال'));box.append(chips);
        if(t.expires_at&&Number.isFinite(Date.parse(t.expires_at))){
          const stamp=foDt(t.expires_at).replace(' (بتوقيت السعودية)','').replace(' في ',' ');
          const parts=stamp.match(/^(.+?)[،,\s]+(\d{1,2}:\d{2}.*)$/);
          if(parts){
            const tm=el('div','f39-time');
            if(unit701)expiry804(tm,parts);else tm.append(el('b','','⏳ عرض الخصم لفترة محدودة'),el('small','','ينتهي العرض بتاريخ: '+parts[1].trim()),el('small','','الساعة: '+parts[2].trim()+' بتوقيت السعودية.'));
            h.append(tm);
          }
        }
      }
      const actions=el('div','f39-actions'); /* ready offer actions */h.append(actions);yes.className='f39-yes';yes.textContent='تأكيد طلب المتابعة';actions.append(yes);
      if(back){back.className='f39-alt';if(!unit701)actions.append(back);}
      x.className='f39-later';x.textContent='ليس الآن';x.removeAttribute('aria-label');actions.append(x);
      if(unit701&&back)actions.append(back);
      ok.className='';ok.setAttribute('data-f22-status','');h.append(ok);
      const legal=el('div','f39-legal');if(!unit701)h.append(legal);
      const details=g.querySelector('details'),base=g.querySelector('.re87-bx.base');
      if(!unit701&&details){
        const info=el('p','','مبلغ التمويل شامل الدعم المقدم إن وجد، والذي تُحتسب عليه الأتعاب: '+base.querySelector('b').textContent);
        const caption=details.querySelector('summary');caption.textContent='تفاصيل الأتعاب';
        const discount=details.querySelector('.re87-r.dz b');if(discount)discount.textContent=unit701?fmt2(f.disc)+' ريال':p2(f.Z)+'%';
        caption.after(info);legal.append(details);
      }
      for(const n of notes){if(discounted&&n===notes[0])continue;n.className='';legal.append(n);}
      if(unit701){
        if(legal.childElementCount){legal.style.cssText='border:0;padding:0;margin:8px 16px 0';h.append(legal);}
        const note=el('p','hq701-service','هقوة منصة للحلول التمويلية الذكية وليست جهة تمويلية. الأتعاب مقابل خدمات الدراسة والمتابعة والتنسيق.');
        note.style.cssText='font-size:11.5px;line-height:1.65;color:#626e7a;font-weight:500;margin:10px 16px 12px;padding:0;text-align:center;background:none;border:0';h.append(note);
      }
      if(!D.getElementById('hq218-fee-css')){const style=el('style','',"#hq218FeeFront{position:fixed;top:0;right:0;bottom:0;left:0;z-index:99990;background:rgba(3,8,16,.62);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl}\n#hq218FeeFront>section{width:100%;max-width:460px;max-height:88vh;overflow:auto;-webkit-overflow-scrolling:touch;margin:0;background:#fff;border-radius:20px;box-shadow:0 24px 60px rgba(0,0,0,.45);padding:18px;outline:none}\n#hq218FeeFront .f34-service{font-size:13px;color:#526c7f;margin:8px 0}#hq218FeeFront .f34-others{margin-top:12px;border-top:1px solid #e3edf3;padding-top:10px}\n#hq218FeeFront>section.f39-fee{max-width:480px;padding:0;border-radius:22px;border:1px solid #e9d9a6;font-family:Cairo,Tajawal,system-ui,sans-serif;color:#10263d;text-align:center}\n#hq218FeeFront .f39-hero{background:linear-gradient(150deg,#0d2742 0%,#16466c 60%,#1d5a85 100%);color:#fff;padding:24px 18px 20px;border-radius:21px 21px 0 0;position:relative}\n#hq218FeeFront .f39-congrats{font-size:clamp(22px,6.4vw,28px);font-weight:900;line-height:1.5;color:#f6d77a;letter-spacing:0}\n#hq218FeeFront .f39-lead{margin:8px auto 0;max-width:400px;font-size:clamp(15px,4.2vw,17px);line-height:1.9;font-weight:700;color:#fff;white-space:pre-line}\n#hq218FeeFront .f39-entity{margin:10px auto 0;font-size:14px;color:#d6e6f5;font-weight:700}\n#hq218FeeFront .f39-price{margin:16px auto 0;background:rgba(255,255,255,.08);border:1px solid rgba(246,215,122,.55);border-radius:18px;padding:14px 12px;max-width:360px}\n#hq218FeeFront .f39-was{margin:0 0 4px;color:#c9d9ea;font-size:14px}#hq218FeeFront .f39-was s{color:#ffb4b4;text-decoration-thickness:2px}\n#hq218FeeFront .f39-label{display:block;color:#d6e6f5;font-size:13px;font-weight:700}\n#hq218FeeFront .f39-now{font-size:clamp(32px,9.5vw,42px);font-weight:900;color:#fff;line-height:1.3;direction:rtl}\n#hq218FeeFront .f39-save{display:inline-block;margin-top:8px;background:#e8fff1;color:#06603a;border-radius:999px;padding:6px 14px;font-size:14px;font-weight:900}\n#hq218FeeFront .f39-time{margin:16px 16px 0;background:#fff8e3;border:1px solid #f0d78c;border-radius:14px;padding:11px 12px;display:flex;flex-direction:column;gap:3px}\n#hq218FeeFront .f39-time b{font-size:15px;color:#6b4b00;line-height:1.7}#hq218FeeFront .f39-time small{font-size:13px;color:#7a5d12}\n#hq218FeeFront .f39-actions{display:flex;flex-direction:column;gap:9px;margin:16px 16px 0}\n#hq218FeeFront .f39-actions button{min-height:48px;border-radius:14px;font:800 15px Cairo,Tajawal,system-ui,sans-serif;cursor:pointer;width:100%}\n#hq218FeeFront .f39-yes{background:linear-gradient(135deg,#f3d37a,#d4a72c);color:#1d1400;border:0;font-size:18px!important;min-height:56px!important;box-shadow:0 8px 20px rgba(212,167,44,.35)}\n#hq218FeeFront .f39-yes:disabled{opacity:.55;box-shadow:none}#hq218FeeFront .f39-alt{background:#fff;color:#16466c;border:1.5px solid #16466c}\n#hq218FeeFront .f39-later{background:#f3f6f9;color:#40576b;border:1px solid #dbe4ec}\n#hq218FeeFront .f39-legal{margin:16px 16px 0;padding:12px 2px 16px;border-top:1px solid #e7edf2;text-align:right}\n#hq218FeeFront .f39-legal p,#hq218FeeFront .f39-legal pre{margin:4px 0;font-size:12.5px;line-height:1.85;color:#5b6b7f;white-space:pre-line;font-family:inherit}\n#hq218FeeFront .f39-fee [data-f22-status]{margin:0 16px 16px;font-size:13px;color:#16466c;font-weight:700}#hq218FeeFront .f39-loading{padding:28px 16px 6px;font-weight:800;color:#16466c}\n#hq218FeeFront .f39-fee .f34-others{margin:12px 16px 0}#hq218FeeFront .f39-fee .f49-actions{display:flex;flex-direction:column;gap:8px}\n@media (max-width:440px){#hq218FeeFront{padding:6px}#hq218FeeFront>section.f39-fee{max-height:calc(100vh - 12px);max-height:calc(100dvh - 12px);border-radius:18px}#hq218FeeFront .f39-hero{padding:12px 12px 10px;border-radius:17px 17px 0 0}#hq218FeeFront .f39-congrats{font-size:20px;line-height:1.35}#hq218FeeFront .f39-lead{margin-top:3px;font-size:14px;line-height:1.55}#hq218FeeFront .f39-entity{margin-top:4px;font-size:13px;line-height:1.5}#hq218FeeFront .f39-price{margin-top:8px;padding:7px 10px 8px;border-radius:14px}#hq218FeeFront .f39-was{margin:0;font-size:13px;line-height:1.5}#hq218FeeFront .f39-label{font-size:12.5px;line-height:1.5}#hq218FeeFront .f39-now{font-size:30px;line-height:1.2}#hq218FeeFront .f39-save{margin-top:5px;padding:3px 10px;font-size:13px;line-height:1.5}#hq218FeeFront .f39-time{margin:8px 12px 0;padding:6px 10px;gap:0;border-radius:12px}#hq218FeeFront .f39-time b{font-size:13.5px;line-height:1.5}#hq218FeeFront .f39-time small{font-size:12px;line-height:1.5}#hq218FeeFront .f39-actions{gap:6px;margin:8px 12px 0}#hq218FeeFront .f39-actions button{min-height:44px;font-size:14.5px;border-radius:12px}#hq218FeeFront .f39-yes{font-size:17px!important;min-height:48px!important}#hq218FeeFront .f39-legal{margin:8px 12px 0;padding:6px 2px 8px}#hq218FeeFront .f39-legal p,#hq218FeeFront .f39-legal pre{margin:2px 0;font-size:12px;line-height:1.55}#hq218FeeFront .f39-fee [data-f22-status]{margin:0 12px 10px}#hq218FeeFront .f39-fee .f34-others{margin:8px 12px 0}}\n#hq218FeeFront{z-index:2147483600;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));overflow:hidden;overscroll-behavior:contain}\n#hq218FeeFront>section.f96-fee{box-sizing:border-box;width:100%;max-width:420px;max-height:calc(100vh - 20px);max-height:calc(100dvh - 20px);overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}\n#hq218FeeFront .f96-fee *{box-sizing:border-box;max-width:100%;overflow-wrap:anywhere}\n#hq218FeeFront .f96-fee .f39-hero{padding:18px 16px 16px}\n#hq218FeeFront .f96-fee .f39-congrats{font-size:clamp(20px,5.8vw,26px);line-height:1.4}\n#hq218FeeFront .f96-fee .f39-lead{margin:4px auto 0;font-size:clamp(15px,4.3vw,17px);line-height:1.6;color:#fff;font-weight:800}\n#hq218FeeFront .f96-fee .f39-entity{margin:4px auto 0;font-size:13px;line-height:1.5}\n#hq218FeeFront .f96-fee .f39-price{margin:12px auto 0;padding:12px 10px;max-width:340px}\n#hq218FeeFront .f96-fee .f39-was{display:flex;align-items:baseline;justify-content:center;gap:8px;flex-wrap:wrap;margin:0 0 4px}\n#hq218FeeFront .f96-cap{font-size:13px;color:#c9d9ea;font-weight:700}\n#hq218FeeFront .f96-fee s.f96-old{font-size:clamp(18px,5.2vw,22px);font-weight:800;color:#ffc9c9;text-decoration:line-through;text-decoration-color:#ff5c5c;text-decoration-thickness:3px;white-space:nowrap;overflow-wrap:normal}\n#hq218FeeFront .f96-fee .f39-label{font-size:13px;color:#f6d77a;font-weight:800}\n#hq218FeeFront .f96-fee .f39-now{font-size:clamp(34px,10.5vw,46px);color:#fff;white-space:nowrap;overflow-wrap:normal;line-height:1.2;text-shadow:0 2px 12px rgba(246,215,122,.3)}\n#hq218FeeFront .f96-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:8px}\n#hq218FeeFront .f96-chips .f39-save{margin:0;padding:5px 12px;font-size:14px;line-height:1.5}\n#hq218FeeFront .f96-pct{display:inline-block;background:#f6d77a;color:#3a2a00;border-radius:999px;padding:5px 12px;font-size:14px;font-weight:900;line-height:1.5}\n#hq218FeeFront .f96-fee .f39-time{margin:12px 14px 0;padding:9px 10px;gap:2px}\n#hq218FeeFront .f96-fee .f39-time b{font-size:14px;line-height:1.6}#hq218FeeFront .f96-fee .f39-time small{font-size:12.5px;line-height:1.6}\n#hq218FeeFront .f96-fee .f39-actions{margin:12px 14px 0;gap:8px}\n#hq218FeeFront .f96-fee .f39-yes{min-height:54px!important;font-size:18px!important}\n#hq218FeeFront .f96-fee .f39-later{min-height:44px;background:transparent;border:1px solid #dbe4ec;color:#40576b}\n#hq218FeeFront .f96-fee [data-f22-status]{margin:8px 14px 0;font-size:13px;line-height:1.6;color:#06603a;font-weight:800;text-align:center}\n#hq218FeeFront .f96-fee .f39-legal{margin:10px 14px 0;padding:8px 2px 12px}\n#hq218FeeFront .f96-fee .f39-legal p,#hq218FeeFront .f96-fee .f39-legal pre{font-size:11.5px;line-height:1.6;margin:2px 0}\n@media (max-width:440px){#hq218FeeFront>section.f96-fee{border-radius:18px}#hq218FeeFront .f96-fee .f39-hero{padding:14px 12px 12px}#hq218FeeFront .f96-fee .f39-price{margin-top:10px;padding:10px 8px}#hq218FeeFront .f96-fee .f39-time{margin:10px 12px 0;padding:7px 9px}#hq218FeeFront .f96-fee .f39-actions{margin:10px 12px 0;gap:7px}#hq218FeeFront .f96-fee .f39-yes{min-height:50px!important;font-size:17px!important}#hq218FeeFront .f96-fee .f39-legal{margin:8px 12px 0;padding:6px 2px 10px}#hq218FeeFront .f96-fee [data-f22-status]{margin:8px 12px 0}}\n@media (max-height:620px){#hq218FeeFront .f96-fee .f39-hero{padding:10px 12px 10px}#hq218FeeFront .f96-fee .f39-congrats{font-size:19px}#hq218FeeFront .f96-fee .f39-now{font-size:32px}#hq218FeeFront .f96-fee .f39-price{margin-top:8px;padding:8px}#hq218FeeFront .f96-fee .f39-time{margin-top:8px}#hq218FeeFront .f96-fee .f39-actions{margin-top:8px}#hq218FeeFront .f96-fee .f39-yes{min-height:46px!important}#hq218FeeFront .f96-fee .f39-later{min-height:40px}}\n#hq218FeeFront .f96-fee .f96-chips{flex-direction:column;align-items:center}\n#hq218FeeFront .f96-fee .f96-chips .f39-save{display:block;border-radius:12px;background:#fff5db;color:#674805;padding:9px 12px;font-size:clamp(21px,6.2vw,27px);line-height:1.5;font-weight:900}\n#hq218FeeFront .f96-fee .f96-chips .f96-pct{background:transparent;color:#d6e6f5;padding:2px 4px;font-size:12px;font-weight:600}\n#hq218FeeFront .f96-fee .f39-now{white-space:normal;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}\n#hq218FeeFront .f39-legal details{font-size:13px;line-height:1.6}#hq218FeeFront .f39-legal summary{cursor:pointer;font-weight:700;color:#34506b}#hq218FeeFront .f39-legal .re87-r{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:5px 0}");style.id='hq218-fee-css';D.head.append(style);}
      s2.ov.id='hq218FeeFront';s2.ov.classList.add('f34-front');s2.ov.removeAttribute('role');s2.ov.removeAttribute('aria-modal');s2.ov.replaceChildren(h);h.scrollTop=0;
    }
    function readyReview701(b, i, last, many) { const F = FOc(); const s2 = sheet('طلب المتابعة — ' + b.name, 're42-pick re73-rv'); applyTheme(s2.ov, cfg.theme); const x = s2.head.querySelector('.re42-x'); if (x) x.onclick = () => { s2.ov.remove(); if (last) renewAsk(); };
      const sp = el('div', 're73-spin'); sp.append(el('i', 're73-ring'), el('p', '', 'جارٍ التحقق من صلاحية عرض الخصم…')); s2.body.append(sp);
      foSync('issue').then(t => { sp.remove(); if (!t) { s2.body.append(el('p', 're42-note', 'تعذر التحقق من صلاحية عرض الخصم الآن، ولم يُرسل أي طلب. تأكد من الاتصال وحاول مرة ثانية.')); btn(s2.body, 'إعادة المحاولة', () => { s2.ov.remove(); foReview(b, i, last, many); }, 're42-go wide'); return; }
      const f = foFee(b, Object.assign({}, t, { granted: foOk() })); s2.body.append(el('p', 're42-note', f.G && f.disc > 0 && f.orig > f.after ? 'راجع أرقام حسبتك قبل التأكيد. الخصم على أتعاب المتابعة فقط، ولا يغيّر نسبة أرباح جهة التمويل.' : !f.G ? 'انتهت مدة عرض خصم المتابعة في ' + foDt(t.expires_at) + '، وتُحتسب أتعاب المتابعة بالنسبة الأصلية ' + p2(f.P) + '%.' : 'راجع أرقام حسبتك قبل التأكيد. الأتعاب بند مستقل عن تمويل جهة التمويل.')); const g = el('div', 're87-fo');
      { const bx = (a, v, c) => { const z = el('div', 're87-bx' + (c ? ' ' + c : '')); z.append(el('small', '', a), el('b', '', v)); return z; };
        const hasDiscount120 = f.G && f.disc > 0 && f.orig > f.after;
        g.classList.add('ux0120-fee');
        if (hasDiscount120) { const feeName120 = typeof S.data.name === 'string' ? S.data.name.trim() : ''; g.append(el('p', 'ux0120-title', (feeName120 ? 'يا ' + feeName120 + '، ' : '') + 'لك خصم خاص على أتعاب متابعة تمويلك!')); }
        const bk = el('div', 're87-bk'); bk.append(el('small', '', 'جهة التمويل'), el('b', '', b.name), el('span', '', (b.declining ? 'قسط متناقص' : PLN(b.plan)) + ' — هامش الربح ' + pct(b.rate))); g.append(bk);
        g.append(bx('مبلغ التمويل شامل الدعم المقدم إن وجد', fmt(f.base) + ' ريال', 'base one'));
        if (hasDiscount120) { const was120 = el('div', 'ux0120-before'); was120.append(el('span', '', 'الأتعاب قبل الخصم'), el('s', '', fmt2(f.orig) + ' ريال')); g.append(was120, bx('وفّرنا لك', fmt2(f.disc) + ' ريال', 'ux0120-saving')); }
        g.append(bx(hasDiscount120 ? 'أتعابك بعد الخصم' : 'إجمالي أتعاب المتابعة', fmt2(f.after) + ' ريال', 'tot'));
        const details120 = el('details', 'ux0120-details'); details120.append(el('summary', '', 'النسب وتفاصيل الأتعاب'));
        const rows = el('div', 're87-rows'); const rw = (a, v, c) => { const r = el('div', 're87-r' + (c ? ' ' + c : '')); r.append(el('span', '', a), el('b', '', v)); rows.append(r); };
        rw('نسبة أتعاب المتابعة الأصلية', p2(f.P) + '%'); if (hasDiscount120) { rw('الخصم الممنوح لك', p2(f.Z) + ' نقطة مئوية', 'dz'); rw('نسبة أتعاب المتابعة بعد الخصم', p2(f.A) + '%', 'ap'); } details120.append(rows); g.append(details120);
        if (hasDiscount120 && !t.accepted) g.append(el('p', 're87-exp', 'ينتهي عرض الخصم: ' + foDt(t.expires_at))); }
      s2.body.append(g); if (F.tax_note && String(F.tax_note).replace(/[\u064B-\u065F\u0670]/g, '').trim() !== 'أي رسوم أو ضرائب إضافية مطبقة -إن وجدت- توضح لك قبل التزامك بالأتعاب. فتح واتساب لا يعني توقيع عقد المتابعة.') s2.body.append(el('p', 're42-note', F.tax_note));
      const ok = el('p', 're73-ok'); ok.hidden = true; ok.textContent = 'تم تجهيز رسالتك كاملة في واتساب. أرسلها لإكمال طلب المتابعة.';
      btn(s2.body, 'تأكيد طلب المتابعة عبر واتساب', () => { if (f.G && !foOk()) { s2.ov.remove(); toast('انتهت مدة عرض الخصم، وتُحتسب أتعاب المتابعة بالنسبة الأصلية.', true); return foReview(b, i, last, many); } // re-checked at confirmation (server time)
        S.foSent = true; S.foOff = true; shareGo(foMsg(b, i, f), waNum(F.wa) || waNum((cfg.contact || {}).whatsapp)); ok.hidden = false; if (f.G) foSync('accept', { bank: b.name, base: f.base, orig: f.orig, disc: f.disc, after: f.after }); }, 're42-go wide re42-wa'); s2.body.append(ok);
      if (many) btn(s2.body, 'اختيار جهة تمويل أخرى', () => { s2.ov.remove(); foStart(last); }, 're42-go wide alt');
      mortgageReview0218(s2,b,t,f,g,ok,x); }); }
    function foReview(b, i, last, many) { if(readyFollow701())return readyReview701(b,i,last,many); const F = FOc(); const s2 = sheet('طلب المتابعة — ' + b.name, 're42-pick re73-rv'); applyTheme(s2.ov, cfg.theme); const x = s2.head.querySelector('.re42-x'); if (x) x.onclick = () => { s2.ov.remove(); if (last) renewAsk(); };
      const sp = el('div', 're73-spin'); sp.append(el('i', 're73-ring'), el('p', '', 'جارٍ التحقق من صلاحية عرض الخصم…')); s2.body.append(sp);
      foSync('issue').then(t => { sp.remove(); if (!t) { s2.body.append(el('p', 're42-note', 'تعذر التحقق من صلاحية عرض الخصم الآن، ولم يُرسل أي طلب. تأكد من الاتصال وحاول مرة ثانية.')); btn(s2.body, 'إعادة المحاولة', () => { s2.ov.remove(); foReview(b, i, last, many); }, 're42-go wide'); return; }
      const f = foFee(b, Object.assign({}, t, { granted: foOk() })); s2.body.append(el('p', 're42-note', f.G ? 'راجع أرقام حسبتك قبل التأكيد. الخصم على أتعاب المتابعة فقط، ولا يغيّر نسبة أرباح جهة التمويل.' : 'انتهت مدة عرض خصم المتابعة في ' + foDt(t.expires_at) + '، وتُحتسب أتعاب المتابعة بالنسبة الأصلية ' + p2(f.P) + '%.')); const g = el('div', 're87-fo');
      { const bx = (a, v, c) => { const z = el('div', 're87-bx' + (c ? ' ' + c : '')); z.append(el('small', '', a), el('b', '', v)); return z; }; /* r87: same values, clearer financial layout */
        const bk = el('div', 're87-bk'); bk.append(el('small', '', 'جهة التمويل'), el('b', '', b.name), el('span', '', PLN(b.plan) + ' — هامش الربح ' + pct(b.rate))); g.append(bk);
        g.append(bx('مبلغ التمويل شامل الدعم المقدم إن وجد', fmt(f.base) + ' ريال', 'base one')); /* r88: one line (same base) */
        const rows = el('div', 're87-rows'); const rw = (a, v, c) => { const r = el('div', 're87-r' + (c ? ' ' + c : '')); r.append(el('span', '', a), el('b', '', v)); rows.append(r); };
        rw('نسبة أتعاب المتابعة الأصلية', p2(f.P) + '%'); if (f.G) { rw('الأتعاب قبل الخصم', fmt2(f.orig) + ' ريال'); rw('الخصم الممنوح لك', p2(f.Z) + ' نقطة مئوية', 'dz'); rw('قيمة الخصم', fmt2(f.disc) + ' ريال', 'dv'); rw('نسبة أتعاب المتابعة بعد الخصم', p2(f.A) + '%', 'ap'); } g.append(rows); /* r88: order */
        g.append(bx(f.G ? 'إجمالي أتعاب المتابعة بعد الخصم' : 'إجمالي أتعاب المتابعة', fmt2(f.after) + ' ريال', 'tot'));
        if (f.G && !t.accepted) g.append(el('p', 're87-exp', 'ينتهي عرض الخصم: ' + foDt(t.expires_at))); }
      s2.body.append(g); if (F.tax_note) s2.body.append(el('p', 're42-note', F.tax_note));
      const ok = el('p', 're73-ok'); ok.hidden = true; ok.textContent = 'تم تجهيز رسالتك كاملة في واتساب. أرسلها لإكمال طلب المتابعة.';
      btn(s2.body, 'تأكيد طلب المتابعة عبر واتساب', () => { if (f.G && !foOk()) { s2.ov.remove(); toast('انتهت مدة عرض الخصم، وتُحتسب أتعاب المتابعة بالنسبة الأصلية.', true); return foReview(b, i, last, many); } // re-checked at confirmation (server time)
        S.foSent = true; S.foOff = true; shareGo(foMsg(b, i, f), waNum(F.wa) || waNum((cfg.contact || {}).whatsapp)); ok.hidden = false; if (f.G) foSync('accept', { bank: b.name, base: f.base, orig: f.orig, disc: f.disc, after: f.after }); }, 're42-go wide re42-wa'); s2.body.append(ok);
      if (many) btn(s2.body, 'اختيار جهة تمويل أخرى', () => { s2.ov.remove(); foStart(last); }, 're42-go wide alt'); }); }
    function foMsg(b, i, f) { const F = FOc(), d = S.data, nm = first(d) || (d.name || ''); const L = [String(F.msg_intro || (readyFollow701()?FO_DEF.msg_intro.replace('عبر منصة FINO99،','عبر منصة هقوة،'):FO_DEF.msg_intro)).replace(/\{name\}/g, nm).replace(/\{bank\}/g, b.name), '']; L.push('تفاصيل حسبتي المبدئية كاملة:', ''); const ff = {}; R66_CC.forEach(k => { ff[k] = k !== 'name'; }); r66rows(d, cfg, S.last && S.last.profile, ff).forEach(([a, v]) => L.push(a + ': ' + v));
      const cs = r66closed(d); L.push('الالتزامات:'); ((d.obligations || []).length ? d.obligations.map((o, k) => r66obl(o, cs.has(k))) : ['لا توجد التزامات']).forEach(t => L.push('• ' + t));
      let bt = bankText(b, i); if(readyFollow701())bt=bt.replace('هامش الربح: '+pct(b.rate)+' — '+PLN(b.plan),'هامش الربح: '+pct(b.rate)+' — '+planLabel415(b)); [T.disclaimer || '', 'https://www.fino99.com'].forEach(z => { if (z) bt = bt.split('\n' + z).join(''); }); bt = bt.split('\n').filter(l => !/^أتعاب متابعة الإجراءات \(بند مستقل\)/.test(l)).join('\n'); L.push(bt, '');
      if (b.rateSource === 'client') L.push('• نسبة الربح في هذه الحسبة أدخلتها بنفسي، وليست من النسب المرجعية المعتمدة لدى منصة '+(readyFollow701()?'هقوة':'FINO99')+'.', ''); // r83
      { const EZ = S.last && S.last.etizaz; if (EZ && b.etz) L.push('تفاصيل قرض اعتزاز الحسن (تقديري):', '• مبلغ قرض اعتزاز: ' + fmt(EZ.amount) + ' ريال.', '• قسط اعتزاز الشهري: ' + fmt2(EZ.inst) + ' ريال' + (Math.abs(EZ.last - EZ.inst) >= 0.005 ? ' (القسط الأخير ' + fmt2(EZ.last) + ' ريال)' : '') + '.', '• مدة سداد اعتزاز: ' + EZ.months + ' شهرًا (' + durTxt(EZ.months) + ').', '• بداية ونهاية سداد اعتزاز: الشهر ' + Math.max(1, EZ.firstPay) + ' – ' + EZ.lastPay + '.', '• ' + '*قسط اعتزاز تقديري، ويخضع المبلغ ومدة السداد للاعتماد النهائي وفق شروط المبادرة وجهة التمويل.', ''); } // r83
      const FB = (readyFollow701() ? 'إجمالي مبلغ التمويل المحتسب عليه الأتعاب، شاملًا الدعم المقدم إن وجد: ' : 'إجمالي مبلغ التمويل المحتسب عليه الأتعاب، شاملًا الدعم المقدم إن وجد ولم يكن محتسبًا ضمن التمويل: ') + fmt(f.base) + ' ريال.'; // r75: fee details once only
      L.push('تفاصيل أتعاب المتابعة:', '', ...(f.G ? [FB, 'أتعاب المتابعة قبل الخصم (' + p2(f.P) + '%): ' + fmt2(f.orig) + ' ريال.', (readyFollow701()?'الخصم الممنوح لي: ':'الخصم الممنوح لي (' + p2(f.Z) + ' نقطة مئوية): ') + fmt2(f.disc) + ' ريال.', 'إجمالي أتعاب المتابعة بعد الخصم (' + p2(f.A) + '%): ' + fmt2(f.after) + ' ريال.'].concat(S.foSt && S.foSt.expires_at ? ['تاريخ ووقت انتهاء عرض الخصم: ' + foDt(S.foSt.expires_at) + '.'] : []) : [FB, 'أتعاب المتابعة (' + p2(f.P) + '%): ' + fmt2(f.after) + ' ريال.']).map(t => t ? '• ' + t : t), '');
      L.push(String(F.msg_ack || FO_DEF.msg_ack).replace(/\{pct\}/g, p2(f.P)).replace(/\{disc\}/g, p2(f.Z)).replace(/\{after_pct\}/g, p2(f.A)).replace(/\{amount\}/g, fmt2(f.after))); return L.join('\n'); }
    function renewAsk() { if (S.rnAsked || rnSeen85()) return; const q = S.q65; if (!q || foLeft() !== 0 || !/^https:\/\//.test(q.renewal_url || '')) return; S.rnAsked = true; r73css(); // r85: only at zero balance (owner renewal link); centered; «ليس الآن» = not again in this session
      const s2 = sheet('تجديد الباقة', 're42-pick re73-rn re85-c'); applyTheme(s2.ov, cfg.theme); const no = () => { try { if (TKT()) W.sessionStorage.setItem('f99r85rn:' + TKT(), '1'); } catch (x) {} s2.ov.remove(); }; const x = s2.head.querySelector('.re42-x'); if (x) x.onclick = no;
      const c = el('div', 're73-card re85-rn'); c.append(el('p', 're85-rnt', tpl('يا {name}، خلصت حسبات باقتك! 🎉', S.data)), el('p', '', 'تقدر تجدد باقتك' + (q.renewal_price ? ' بـ' + q.renewal_price + ' ريال' : '') + ' وتكمل على نفس بياناتك، بدون ما تبدأ من الصفر.'));
      btn(c, 'جدد باقتك', () => window.open(q.renewal_url, '_blank', 'noopener'), 're42-go wide'); btn(c, 'ليس الآن', no, 're42-go wide alt'); s2.body.append(c); }
    function exitAsk() {
      /* FINO99-PAID-MORTGAGE-FINAL-EXIT-V1 */
      // Same native exitAsk position: follow offer -> warning -> rating -> exit.
      // J.enabled identifies the paid native journey even after its fresh-start reset.
      if (nativeMortgageCard() || J.enabled) {
        // A stale last-result flag, new questions, hidden output or an unfinished
        // approval is not a visible approved result. Keep the native early close.
        if (!paidExitReady()) { sh.ov.remove(); return; }
        const existing = D.querySelector('.re42-exit-paid');
        if (existing) { existing.querySelector('[data-exit-keep]')?.focus(); return; }
        r73css(); const s2 = sheet('تنبيه مهم قبل الخروج!', 're42-pick re73-ex re42-exit-paid');
        applyTheme(s2.ov, cfg.theme);
        const title = s2.head.querySelector('b'); title.id = 're42-exit-paid-title';
        title.style.cssText = 'color:#991b1b;font-weight:900;font-size:20px;line-height:1.5';
        s2.ov.setAttribute('role', 'alertdialog');
        s2.ov.setAttribute('aria-labelledby', title.id);
        s2.ov.setAttribute('aria-describedby', 're42-exit-paid-copy');
        const note = el('div'); note.id = 're42-exit-paid-copy';
        note.style.cssText = 'color:#991b1b;background:#fff1f2;border:2px solid #b91c1c;border-radius:12px;padding:14px;font-size:16px;font-weight:700;line-height:1.8;overflow-wrap:anywhere';
        note.append(el('p', '', 'يمكنك مراجعة حسبتك والتنقل بين الترشيحات قبل الخروج.'),
          el('p', '', 'في حال خروجك، لن تتمكن من الرجوع إلى هذه الحسبة مرة أخرى، ولن يُعاد الاستخدام المخصوم إلى رصيدك.'));
        s2.body.append(note);
        const keep = () => { s2.ov.remove(); try { if (resEl) resEl.scrollIntoView({ block: 'start' }); sh.head.querySelector('.re42-x')?.focus({preventScroll:true}); } catch (e) {} };
        const stay = btn(s2.body, 'متابعة الحسبة', keep, 're42-go wide'); stay.setAttribute('data-exit-keep', '');
        const leave = btn(s2.body, 'تأكيد الخروج', () => { s2.ov.remove(); rateSheet(); }, 're42-go wide alt');
        stay.style.cssText = 'min-height:44px;background:#ffffff;color:#991b1b;border:2px solid #991b1b;font-weight:800';
        leave.style.cssText = 'min-height:44px;background:#991b1b;color:#ffffff;border:2px solid #991b1b;font-weight:800';
        s2.head.querySelector('.re42-x').onclick = keep;
        s2.ov.addEventListener('keydown', ev => {
          if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); keep(); }
          if (ev.key === 'Tab') {
            const items = [...s2.ov.querySelectorAll('button')].filter(b => !b.disabled);
            const first = items[0], last = items[items.length - 1];
            if (ev.shiftKey && D.activeElement === first) { ev.preventDefault(); last.focus(); }
            else if (!ev.shiftKey && D.activeElement === last) { ev.preventDefault(); first.focus(); }
          }
        });
        stay.focus({preventScroll:true}); return;
      }
      // Owner, trial/preview, transfer and legacy retain their original flow/copy.
      r73css(); const s2 = sheet('قبل الخروج', 're42-pick re73-ex'); applyTheme(s2.ov, cfg.theme); s2.body.append(el('p', '', 'تبي تراجع حسبتك قبل تطلع؟ إذا خرجت، بتبدأ حسبة جديدة عند رجوعك.'));
      btn(s2.body, 'مراجعة الحسبة', () => { s2.ov.remove(); try { if (resEl) resEl.scrollIntoView({ block: 'start' }); } catch (e) {} }, 're42-go wide'); btn(s2.body, 'متابعة الخروج', () => { s2.ov.remove(); rateSheet(); }, 're42-go wide alt'); }
    function paidExitReady() {
      return nativeMortgageCard() && W.F99CalcCommit?.enabled === true &&
        !S.busy && !S.resultsP107 && S.last && S.last.results?.length > 0 &&
        resEl && resEl.isConnected && !resEl.hidden && resEl.getClientRects().length > 0 &&
        getComputedStyle(resEl).visibility === 'visible' &&
        getComputedStyle(resEl).display !== 'none';
    }
    function rateSheet() { r73css(); const s2 = sheet('تقييم التجربة', 're42-pick re73-rt'); applyTheme(s2.ov, cfg.theme); s2.body.append(el('p', '', 'كيف كانت تجربتك مع الحسبة؟ قيّمنا ⭐')); let n = 0; const sr = el('div', 're73-stars'); const ms = el('p', 're73-ok'); ms.hidden = true;
      const bs = [1, 2, 3, 4, 5].map(k => btn(sr, '★', () => { n = k; bs.forEach((x, j) => x.classList.toggle('on', j < k)); sb.disabled = false; }, '')); bs.forEach((x, j) => x.setAttribute('aria-label', (j + 1) + ' من 5'));
      const ta = el('textarea', 're73-ta'); ta.placeholder = 'ملاحظتك (اختياري)'; ta.maxLength = 1000; s2.body.append(sr, ta, ms);
      const sb = btn(s2.body, 'إرسال التقييم', async () => { if (!n || S.rated) return; sb.disabled = true; let okk = false; try { const le = await liveEntry(); const e = le.e; if (e && typeof finoRpc === 'function') { const dev = e.deviceId || (typeof finoCentralDeviceId === 'function' ? finoCentralDeviceId() : ''); let key = ''; try { key = ((W.F99V32MainAccess && W.F99V32MainAccess()) || {}).packageKey || ((W.fino99ActivePackage && W.fino99ActivePackage()) || {}).key || ''; } catch (x) {}
          const m = ta.value.trim(); const r = await finoRpc('f99v74_client_feedback', { p_entry_token: e.entryToken, p_device_id: dev, p_kind: 'review', p_rating: n, p_message: m.length >= 3 ? m : 'تقييم الحسبة العقارية: ' + n + ' من 5', p_public_name: '', p_publication_consent: false, p_package_key: key || 'pkg-c0bbb7e7-55d8-4ad6-ae0a-27045c96639f' }, 12000);
          okk = !!(r && r.ok && r.data && (r.data.received === true || r.data.reason === 'ALREADY_SUBMITTED_FOR_THIS_CODE')); } } catch (x) {} if (okk) { S.rated = true; ms.textContent = 'شكرًا لك، وصل تقييمك ✓'; } else { sb.disabled = false; ms.textContent = 'تعذر إرسال التقييم الآن، ويمكنك الخروج مباشرة.'; } ms.hidden = false; }, 're42-go wide'); sb.disabled = true;
      btn(s2.body, 'خروج', () => { S.exitOk = true; s2.ov.remove(); sh.ov.remove(); }, 're42-go wide alt'); } // the calculation is not kept as a resumable session; the operational archive is unchanged
    // F99-LENDER-VISUAL-ANCHOR-1252: compensate only geometry changed by this toggle.
    function holdLender55(c) {
      const top = c.getBoundingClientRect().top, scrollers = [];
      for (let n = c.parentElement; n && sh.ov.contains(n); n = n.parentElement) {
        if (!/^(auto|scroll|overlay)$/.test(getComputedStyle(n).overflowY) || n.scrollHeight <= n.clientHeight) continue;
        scrollers.push({n, anchor:n.style.getPropertyValue('overflow-anchor'), priority:n.style.getPropertyPriority('overflow-anchor')});
        n.style.setProperty('overflow-anchor', 'none');
      }
      return () => {
        try {
          for (const {n} of scrollers) {
            // Re-read the visual anchor after hiding an open lender ABOVE this one.
            // Clamp to the real new range: no blank spacer, view padding or scroll trap.
            const delta = c.getBoundingClientRect().top - top;
            if (Math.abs(delta) > .5) n.scrollTop = Math.max(0, Math.min(n.scrollHeight - n.clientHeight, n.scrollTop + delta));
          }
        } finally {
          for (const {n, anchor, priority} of scrollers) {
            if (anchor) n.style.setProperty('overflow-anchor', anchor, priority); else n.style.removeProperty('overflow-anchor');
          }
        }
      };
    }
    function togDet(c) { const d0 = c.querySelector('.re55-det'); if (!d0) return; const anchor55 = nativeMortgageCard() ? holdLender55(c) : null; const open = d0.hidden,waitOp=W.F99WaitCards.start('lender',c); // r55: one bank's details at a time
      (resEl || c.parentNode).querySelectorAll('.re42-bank').forEach(x => { const y = x.querySelector('.re55-det'); if (y) y.hidden = true; x.classList.remove('open'); const t = x.querySelector('.re55-tg'); if (t) t.textContent = 'عرض التفاصيل'; });
      if (open) { d0.hidden = false; c.classList.add('open'); const t = c.querySelector('.re55-tg'); if (t) t.textContent = 'إخفاء التفاصيل'; const h = REVIEW_CARDS107.get(c); if (h && h.handle && W.F99ReviewMortgage107) Promise.resolve(W.F99ReviewMortgage107.open(h.handle, h.rank)).catch(() => auditError107(c, h.handle, h.rank)); if (!anchor55) { try { c.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {} } W.F99WaitCards.frames(waitOp,()=>W.F99WaitCards.visible(d0)); }else waitOp.cancel(); if (anchor55) anchor55(); }
    // r54: transfer details inside the bank card (amount = transfer need only; extra capacity and personal financing shown separately, never added)
    function chipsT(b) { return ['تحويل مديونية عقارية', S.data.tr_keep ? 'مع استمرار الدعم (مشروط)' : (S.data.tr_supported ? 'بدون الدعم' : null), b.months + ' شهرًا (' + durTxt(b.months) + ')', b.plan === 'fixed' ? 'قسط ثابت' : 'قسط متزايد', S.trScn === 'buy' ? 'مع شراء الشخصي' : null].filter(Boolean); }
    function trBox(b) { const X = b.transfer; if (!X) return null; const w = el('div', 're42-sum re54-trb');
      if (X.oldInst > 0) w.append(kv('قسطك الحالي', fmt2(X.oldInst) + ' ريال'), kv('القسط الجديد (أول شهر)', fmt2(b.firstInstallment) + ' ريال'));
      if (X.saving != null && X.saving > 0.5) w.append(kv('الفرق الشهري التقديري', fmt2(X.saving) + ' ريال'));
      if (X.extra > 0.5 && TRC.show_extra !== false) w.append(kv('كاش إضافي متاح فعليًا (غير مضاف للتحويل)', 'حتى ' + fmt(X.extra) + ' ريال'));
      if (X.shortest && X.shortest < b.months) { w.append(kv('أقصر مدة متاحة لتغطية التحويل', X.shortest + ' شهرًا (' + durTxt(X.shortest) + ')')); if (termOn()) btn(w, 'احسب بأقصر مدة', () => { S.history.push(snapshot()); S.months = X.shortest; results(false,'term'); }, 're42-mini'); }
      if (X.support && X.support.monthly > 0) w.append(kv('الدعم الشهري المتوقع (تقديري)', fmt2(X.support.monthly) + ' ريال لمدة ' + monthsTxt(X.support.months)));
      if (OWN && X.supportInternal) { const s0 = X.supportInternal; w.append(el('p', 're42-trialnote', 'للمالك فقط — محاكاة: إجمالي تقديري ' + fmt(s0.total) + '، مصروف ' + fmt(s0.paid) + '، متبقٍ ' + fmt(s0.remaining) + ' ريال على ' + s0.months + ' شهرًا')); }
      if (X.personalBuy) { const p = X.personalBuy; w.append(el('b', '', 'شراء التمويل الشخصي (تمويل مستقل عن العقاري)'), kv('مبلغ الشراء', fmt(p.amount) + ' ريال'), kv('القسط الشخصي الجديد', fmt2(p.inst) + ' ريال لمدة ' + monthsTxt(p.months)), kv('النسبة', pct(p.rate) + (p.source === 'personal_transfer' ? ' (نسبة تحويل الشخصي المعتمدة)' : ''))); }
      if (X.personalNew) { const p = X.personalNew; const o = el('div', 're42-applied re54-pn'); o.append(el('b', '', 'خيار مستقل: تمويل شخصي جديد'), el('div', '', 'حتى ' + fmt(p.amount) + ' ريال — قسط ' + fmt2(p.inst) + ' ريال لمدة ' + monthsTxt(p.months) + ' — نسبة ' + pct(p.rate) + (p.source === 'assumed' ? ' (افتراضية: نسبة تحويل الشخصي + ' + (TRC.personal_new_add == null ? 1 : TRC.personal_new_add) + ' نقطة)' : '')), el('small', 're42-muted', 'غير مضاف للتمويل العقاري، ويخضع لموافقة البنك.')); w.append(o); }
      return w; }
    // r54: per-bank text / image (same values as the card)
    const stLine = s => (MG ? stLbl65(s) : (s.from === s.to ? 'الشهر ' + s.from : 'الأشهر ' + s.from + '–' + s.to) + (s.post ? ' (بعد التقاعد)' : '')) + ': ' + fmt2(s.raw != null ? s.raw : s.amount) + ' ريال';
    function bankText(b, i, shared=false) {
      const L = [(S.custom ? 'حسبة بنسبة مدخلة من العميل' : (ORD[i] || 'الترشيح ' + (i + 1))) + ': ' + b.name, 'الاسم: ' + (S.data.name || ''), (MG && S.data.sector === 'military' && S.data.mil_entity ? 'القطاع والجهة: عسكري — ' + S.data.mil_entity : ''), (upOf(b) ? 'إجمالي التمويل المتاح مع الدعم: ' + fmt(b.amount + upOf(b)) + ' ريال\nتمويل البنك: ' + fmt(b.amount) + ' ريال' : (PROD === 'transfer' ? 'مبلغ التمويل اللازم للتحويل: ' : 'مبلغ التمويل العقاري من البنك: ') + fmt(b.amount) + ' ريال'), 'هامش الربح: ' + pct(b.rate) + ' — ' + PLN(b.plan) + (b.rateSource === 'client' ? ' (' + (T.r65_custom_note || 'النسبة مدخلة من العميل وليست عرضًا موثقًا أو ترشيحًا من FINO99') + ')' : ''), 'المدة: ' + b.months + ' شهرًا (' + durTxt(b.months) + ')'];
      const sa = b.sup || {}; if (S.data.supported && sa.upfrontCounted && sa.upfront > 0) L.push('الدعم السكني المقدم: ' + fmt(sa.upfront) + ' ريال'); if (b.etz) L.push('قرض اعتزاز الحسن: ' + fmt(b.etz.amount) + ' ريال'); if (b.propertyValueR > b.amountR && (!MG || b.etz)) L.push('إجمالي القيمة المتاحة للشراء: ' + fmt(b.propertyValueR) + ' ريال');
      L.push('الأقساط حسب الفترات:'); b.stages.slice(0, 8).forEach(s => L.push('• ' + stLine(s)));
      const FE = b.fees || {}; L.push('إجمالي الأرباح: ' + fmt(b.profit) + ' ريال', 'الرسوم الإدارية: ' + (FE.fee > 0 ? fmt2(FE.total) + ' ريال' : (FE.mode === 'exempt' ? 'معفاة' : 'لا توجد')), 'إجمالي السداد: ' + fmt(b.totalDue) + ' ريال');
      const X = b.transfer; if (X) { if (X.oldInst > 0) L.push('قسطك الحالي: ' + fmt2(X.oldInst) + ' ريال'); if (X.extra > 0.5 && TRC.show_extra !== false) L.push('كاش إضافي متاح فعليًا (منفصل): حتى ' + fmt(X.extra) + ' ريال'); if (X.shortest && X.shortest < b.months) L.push('أقصر مدة متاحة: ' + X.shortest + ' شهرًا');
        if (X.support && X.support.monthly > 0) L.push('الدعم الشهري المتوقع (تقديري ومشروط): ' + fmt2(X.support.monthly) + ' ريال لمدة ' + monthsTxt(X.support.months));
        if (X.personalBuy) L.push('شراء الشخصي (مستقل): ' + fmt(X.personalBuy.amount) + ' ريال — قسط ' + fmt2(X.personalBuy.inst) + ' ريال لمدة ' + monthsTxt(X.personalBuy.months));
        if (X.personalNew) L.push('خيار تمويل شخصي جديد (مستقل): حتى ' + fmt(X.personalNew.amount) + ' ريال — قسط ' + fmt2(X.personalNew.inst) + ' ريال' + (X.personalNew.source === 'assumed' ? ' (نسبة افتراضية)' : '')); }
      if (S.feeOk && FF()) L.push('أتعاب متابعة الإجراءات (بند مستقل): ' + fmt2(followFee(b)) + ' ريال');
      if (shared && MG && !trial && !S.custom) L.push(W.F99ReviewMortgage107?.outputNotice(b) || '');
      if (trial) L.push('(تجربة داخلية — نسب اختبار غير معتمدة)'); L.push(T.disclaimer || '', 'https://www.fino99.com'); return L.filter(Boolean).join('\n'); }
    function shareGo(txt, num) {
try { if (PROD === 'transfer' && opt.mode === 'client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('share_request',{service:'transfer',step:'whatsapp_launch'}); } catch (_) {} const w = W.open('https://wa.me/' + (num || '') + '?text=' + encodeURIComponent(txt), '_blank', 'noopener'); if (!w && navigator.share) navigator.share({ text: txt }).catch(() => {}); }
    function waNum(v) { let n = digits(v).replace(/\D/g, ''); if (/^05\d{8}$/.test(n)) n = '966' + n.slice(1); else if (/^5\d{8}$/.test(n)) n = '966' + n; else if (/^00966/.test(n)) n = n.slice(2); return /^9665\d{8}$/.test(n) ? n : ''; }
    function shareTxt(txt, cardHost=null) { if (!MG) return shareGo(txt); // r65: the client chooses: send to his own (saved or typed) mobile, or pick the recipient himself; nothing is sent automatically
      if (nativeMortgageCard()) txt = paidMortgageShareText(txt, S.data);
      const s2 = sheet('مشاركة النتيجة عبر واتساب', 're42-pick'); if (readyVisible) s2.ov.classList.add('f99-ready-visual'); applyTheme(s2.ov, cfg.theme);
      if (cardHost) s2.ov.style.zIndex = String((Number(getComputedStyle(cardHost).zIndex) || 2147483100) + 1);
      s2.body.append(el('p', 're42-note', 'اكتب رقم جوالك لإرسال النتيجة لنفسك على واتساب، أو اختر جهة الإرسال بنفسك. لا نرسل بياناتك لأي جهة.'));
      const i = el('input', 're65-ph'); i.type = 'tel'; i.inputMode = 'tel'; i.autocomplete = 'tel'; i.placeholder = '05xxxxxxxx'; i.value = S.data.phone || ''; const er = el('div', 're42-err'); s2.body.append(i, er);
      btn(s2.body, 'إرسال لرقمي على واتساب', () => { const n = waNum(i.value); if (!n) { er.textContent = 'اكتب رقم جوال سعودي صحيح مثل 05xxxxxxxx'; return; } S.data.phone = i.value.trim(); s2.ov.remove(); shareGo(txt, n);
      try{if(PROD==='quote' && opt.mode==='client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('share_request',{service:'mortgage',step:'text_own_phone'});}catch(_f99u103){} }, 're42-go wide re42-wa');
      btn(s2.body, 'اختيار جهة الإرسال بنفسي', () => { s2.ov.remove(); shareGo(txt);
      try{if(PROD==='quote' && opt.mode==='client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('share_request',{service:'mortgage',step:'text_choose_recipient'});}catch(_f99u103){} }, 're42-go wide alt'); }
    // Same authenticated R65 status already fetched by the native bot; no new requests. Excludes owner/trial/legacy/transfer.
    function nativeMortgageCard() { return MG && opt.mode === 'client' && !trial && !opt.preview && S.reviewPaid107 === true && !isOwner(); }
    function cardImageSheet(r, title, waitOp, b, i) {
      // F99U103 transfer-only observational wrapper around the unchanged legacy sheet.
      if (PROD === 'transfer' && opt.mode === 'client' && !trial && !opt.preview && !isOwner()) {
        const f99uSheet = imgSheet(r, title, waitOp);
        const f99uDownload = f99uSheet.body.querySelector('a[download]');
        if (f99uDownload) f99uDownload.addEventListener('click', () => { try { window.F99Usage103?.note?.('download_request',{service:'transfer',bank:b?.id,step:'image_link'}); } catch (_) {} });
        const f99uShare = f99uSheet.body.querySelector('.re42-actions button');
        if (f99uShare) f99uShare.addEventListener('click', () => { try { window.F99Usage103?.note?.('share_request',{service:'transfer',bank:b?.id,step:'image_share'}); } catch (_) {} });
        return f99uSheet;
      }

      if (!nativeMortgageCard()) { const legacy = imgSheet(r, title, waitOp); if (readyVisible) legacy.ov.classList.add('f99-ready-visual'); return legacy; }
      return nativeCardScreen(r, title, waitOp, {parent:sh,cfg,share:shareTxt,text:b ? bankText(b, i, true) : summary()});
    }
    function planLabel415(b){
      const target=b.reduced==='installment'?{type:'installment'}:null;
      return 'نوع القسط: '+(target?.type==='installment'?'معدّل حسب طلبك':b.plan==='fixed'?'ثابت':'متغير');
    }
    const imgOf = async (b, i, ex, manualPreview=false) => {
      const X = Object.assign({ R: S.last, only: [b], rank: i, product: PROD, data: S.data, months: b.months, extend: S.extend, plan: b.plan, cfg, T, trial, scn: S.scn, trScn: S.trScn, custom: S.custom }, ex || {});
      if(typeof readyFollow701==='function'&&readyFollow701()&&nativeMortgageCard()&&PROD==='quote'&&S.data.property==='ready'){X.ready701=true;X.planLabel415=planLabel415(b);}
      if (opt.mode !== 'client' || W.F99CalcCommit?.enabled !== true) return drawResult(X, nativeMortgageCard()); // Original OFF outcome unchanged.
      if ((S.last?.results || [])[i] !== b) throw Error('F99CALC_CHOICE_SELECTION_CHANGED');
      const context = JSON.stringify(X), selection = {bank_key:String(b.id || ''),rank:i+1,scenario:PROD==='transfer'?S.trScn:S.scn,context};
      const saved = await W.F99CalcCommit.saveChoice(selection, async () => {
        if (context !== JSON.stringify(X) || (S.last?.results || [])[i] !== b || X.scn !== S.scn || X.trScn !== S.trScn) throw Error('F99CALC_CHOICE_SELECTION_CHANGED');
        return W.F99MaintenancePrint.captureMortgage(X, () => drawResult(X, nativeMortgageCard()));
      }, manualPreview===true?()=>context===JSON.stringify(X) && (S.last?.results || [])[i]===b && X.scn===S.scn && X.trScn===S.trScn:null);
      if (context !== JSON.stringify(X) || (S.last?.results || [])[i] !== b || X.scn !== S.scn || X.trScn !== S.trScn) throw Error('F99CALC_CHOICE_SELECTION_CHANGED');
      const a = saved.artifact.artifacts[0];
      return {url:'data:image/png;base64,'+a.base64,H:a.height,savedBlob:W.F99CalcCommit.selectionBlob(saved.artifact,a.kind)};
    }; // Saved artifact bytes remain original; only newly rendered paid mortgage cards add owner-approved contact.
    async function bankCompact701(b,i){
      const current=()=>typeof readyFollow701==='function'&&readyFollow701()&&nativeMortgageCard()&&PROD==='quote'&&S.data.property==='ready'&&sh.ov.isConnected&&(S.last?.results||[])[i]===b;
      if(!current())return;
    const original=S.last,live=()=>current()&&S.last===original;
    const op=W.F99WaitCards.start('card',sh.ov,live);
    try{
      const r=await W.F99WaitCards.track(()=>imgOf(b,i,{compact415:true},true));
      if(!op.current()||!live()){op.cancel();return;}
      const s=cardImageSheet(r,'البطاقة المختصرة للحسبة — '+b.name,op,b,i);
      s.ov.classList.add('hq330-compact');
      const im=s.body.querySelector('.re42-card-original');im.classList.add('hq330-compact-card');
      im.alt=[b.name,planLabel415(b),fmt(b.propertyValueR)+' ريال',...b.stages.map(t=>stageLine(t,b.months)),CARD_UI_PHONE,'www.haqwah.com'].join('، ');
      btn(s.body,'الرجوع إلى نفس الحسبة',s.close,'re42-go wide alt');
    }catch(e){W.F99WaitCards.error(e,op,()=>toast('تعذر إنشاء الصورة',true));}
    }
    function bankShareChoice(b, i) {
      if (!nativeMortgageCard()) return shareTxt(bankText(b, i, true));
      const existing = D.querySelector('.re42-mortgage-share-choice');
      if (existing) { existing.querySelector('button[data-share-image]')?.focus(); return; }
      const s2 = sheet('مشاركة النتيجة', 're42-pick re42-mortgage-share-choice'); if (readyVisible) s2.ov.classList.add('f99-ready-visual'); applyTheme(s2.ov, cfg.theme);
      s2.body.append(el('p', 're42-note', 'اختر مشاركة الصورة أو النص. للصورة اختر واتساب من نافذة المشاركة في جهازك؛ لا يتم الإرسال تلقائيًا.'));
      const image = btn(s2.body, 'مشاركة عبر واتساب صورة', () => { s2.ov.remove(); bankImage(b, i, true); }, 're42-go wide re42-wa'); image.setAttribute('data-share-image', '');
      btn(s2.body, 'مشاركة نصًا', () => { s2.ov.remove(); shareTxt(bankText(b, i, true)); }, 're42-go wide alt');
      const close = () => s2.ov.remove(); s2.head.querySelector('.re42-x').onclick = close;
      btn(s2.body, 'إلغاء', close, 're42-go wide alt');
      s2.ov.addEventListener('keydown', ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } });
      image.focus({preventScroll:true});
    }
    async function bankImage(b, i, shareIntent=false) { const original=S.last,scenario=JSON.stringify([S.scn,S.trScn,S.plan,S.cut,S.custom]),waitOp=W.F99WaitCards.start('card',sh.ov,()=>S.last===original&&scenario===JSON.stringify([S.scn,S.trScn,S.plan,S.cut,S.custom]));try { const r=await W.F99WaitCards.track(()=>imgOf(b,i,null,true));if(!waitOp.current() || (nativeMortgageCard() && !sh.ov.isConnected)){waitOp.cancel();return;}const card=cardImageSheet(r,'البطاقة العقارية — '+b.name,waitOp,b,i);
try { if (PROD === 'transfer' && opt.mode === 'client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('open',{service:'transfer',bank:b.id,step:'bank_image_sheet'}); } catch (_) {}
        if (shareIntent && nativeMortgageCard()) {
          // Async saved-artifact acquisition may consume iOS transient activation.
          // Never synthesize activation or silently download instead of delivery.
          if (navigator.userActivation && navigator.userActivation.isActive) card.shareImage();
          else card.prepareShare();
        }
      } catch(e){W.F99WaitCards.error(e,waitOp,()=>toast('تعذر إنشاء الصورة',true));} }
    async function saveImg(b, i) {
      try{if(PROD==='quote' && opt.mode==='client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('download_request',{service:'mortgage',bank:String(b.id||''),step:'bank_image'});}catch(_f99u103){} const waitOp=W.F99WaitCards.start('card',sh.ov);let r;try { r = await imgOf(b, i, null, true); } catch (e) { waitOp.fail();toast('تعذر إنشاء الصورة', true); return; } // r55: direct download of this bank's image only
      try { const a = el('a'); a.href = r.url; a.download = 'FINO99-' + String(b.id || 'bank').replace(/[^A-Za-z0-9_-]/g, '') + '.png'; a.rel = 'noopener'; D.body.append(a); a.click(); a.remove(); toast('تم حفظ صورة ' + b.name);W.F99WaitCards.frames(waitOp); } catch (e) { cardImageSheet(r, 'البطاقة العقارية — ' + b.name,waitOp,b,i); } }
    function compareTxt() { const R = S.last || { results: [] }; const L = [T.share_intro || 'ملخص حسبتي العقارية المبدئية من FINO99', 'الاسم: ' + (S.data.name || ''), 'المدة: ' + S.months + ' شهرًا', 'مقارنة جهات التمويل المؤهلة (' + PLN(S.plan) + '):']; // r55 (owner flag, off by default)
      R.results.forEach((b, i) => L.push((i + 1) + ') ' + b.name + ' — ' + pct(b.rate) + ' — ' + (upOf(b) ? 'الإجمالي مع الدعم ' : 'التمويل ') + fmt(b.amount + upOf(b)) + ' ريال — القسط ' + fmt2(b.firstInstallment) + ' ريال'));
      L.push(T.disclaimer || '', 'https://www.fino99.com'); return L.filter(Boolean).join('\n'); }
    function pickBank(b, i) { const s2 = sheet(b.name + ' — ' + (ORD[i] || 'الترشيح ' + (i + 1)), 're42-pick re54-pick'); if (readyVisible) s2.ov.classList.add('f99-ready-visual'); applyTheme(s2.ov, cfg.theme);
try { if (PROD === 'transfer' && opt.mode === 'client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('select',{service:'transfer',bank:b.id,step:'bank_card'}); } catch (_) {}
      btn(s2.body, 'عرض التفاصيل نصيًا', () => { s2.ov.remove(); const t = bankText(b, i); const m = bot(t); m.classList.add('re54-txt');
try { if (PROD === 'transfer' && opt.mode === 'client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('open',{service:'transfer',bank:b.id,step:'bank_text'}); } catch (_) {} const w = el('div', 're42-actions');
        btn(w, 'مشاركة عبر واتساب', () => shareTxt(t), 're42-wa'); btn(w, 'نسخ النص', () => { try { navigator.clipboard.writeText(t).then(() => toast('تم النسخ'), () => {}); } catch (e) {} }); btn(w, 'عرض صورة النتيجة', () => bankImage(b, i)); m.append(w); scroll(); }, 're42-go wide');
      btn(s2.body, 'عرض صورة النتيجة', () => { s2.ov.remove(); bankImage(b, i); }, 're42-go wide alt'); }
    function ptableEl(b) { // r50: period | mortgage instalment | other obligations | Etizaz | total deduction | income (before/after retirement)
      const t = b.table || []; const ez = t.some(r => r.ez > 0), post = t.some(r => r.post); const w = el('div', 're42-tw'); w.append(el('small', '', 'تفاصيل الأقساط'));
      if (ez) w.append(el('small', 're83-etzn', '*قسط اعتزاز تقديري، ويخضع المبلغ ومدة السداد للاعتماد النهائي وفق شروط المبادرة وجهة التمويل.')); const tb = el('table', 're42-pt'); const hr = el('tr'); ['الفترة (شهر)', 'القسط العقاري', 'التزامات أخرى'].concat(ez ? ['اعتزاز'] : []).concat(['إجمالي الاستقطاع', post ? 'الدخل (قبل/بعد التقاعد)' : 'الدخل']).forEach(x => hr.append(el('th', '', x))); tb.append(hr);
      const rows = t.length > 8 ? t.slice(0, 7).concat([t[t.length - 1]]) : t;
      rows.forEach((r, k) => { if (t.length > 8 && k === 7) { const sk = el('tr', 'gap'); const td = el('td', '', '…'); td.colSpan = ez ? 6 : 5; sk.append(td); tb.append(sk); }
        const tr = el('tr', r.post ? 'post' : ''); const per = el('td', '', r.from === r.to ? String(r.from) : r.from + '–' + r.to); if (r.post) per.append(el('em', '', 'بعد التقاعد'));
        tr.append(per, el('td', '', fmt(r.pay)), el('td', '', r.ob > 0 ? fmt(r.ob) : '—')); if (ez) tr.append(el('td', '', r.ez > 0 ? fmt(r.ez) : '—')); tr.append(el('td', '', fmt(r.total)), el('td', '', fmt(r.income))); tb.append(tr); });
      w.append(tb); return w;
    }
    function etzBox(R) { // r50: Etizaz qard hasan — its own line, never mixed with housing support or the bank principal
      const ep = R.etizaz, b0 = R.results[0], ez = b0 && b0.etz; const w = el('div', 're42-etz' + (MG ? ' re88-g' : '')); w.append(el('b', '', 'قرض اعتزاز الحسن ' + fmt(ep.amount) + ' ريال'));
      w.append(kv('القسط الشهري', fmt2(ep.inst) + ' ريال' + (Math.abs(ep.last - ep.inst) >= 0.005 ? ' (الأخير ' + fmt2(ep.last) + ')' : '')), el('small', 're83-etzn', '*قسط اعتزاز تقديري، ويخضع المبلغ ومدة السداد للاعتماد النهائي وفق شروط المبادرة وجهة التمويل.'), kv('فترة السماح', monthsTxt(ep.grace)), kv('مدة السداد', ep.months + ' شهرًا (' + durTxt(ep.months) + ')'),
        kv('بداية ونهاية السداد', 'الشهر ' + Math.max(1, ep.firstPay) + ' – ' + ep.lastPay + (ez && ez.beyond ? ' (يمتد بعد نهاية التمويل)' : '')));
      if (ez && OWN) { if (ez.capBefore != null) w.append(kv('قدرتك الشهرية قبل بدء قسط اعتزاز', fmt2(ez.capBefore) + ' ريال')); if (ez.capDuring != null) w.append(kv('قدرتك أثناء سداد اعتزاز', fmt2(ez.capDuring) + ' ريال')); if (ez.capAfter != null) w.append(kv('قدرتك بعد انتهاء اعتزاز', fmt2(ez.capAfter) + ' ريال')); }
      if (OWN && R.support && R.support.combineBlocked && R.support.combineBlocked.length) w.append(el('p', 're42-muted', 'لم نجمع اعتزاز مع ' + R.support.combineBlocked.map(x => x === 'upfront' ? 'الدعم المقدم' : 'الدعم الشهري').join(' و') + ' لعدم اعتماد سياسة الجمع.'));
      w.append(el('p', 're42-note', T.etizaz_note || 'احتساب اعتزاز تقديري، وتخضع أهلية المبادرة وقسطها ومدة سدادها لشروط الجهة المختصة'));
      return w;
    }
    function kv(a, b) { const r = el('div', 're42-kv'); r.append(el('span', '', a), el('b', '', b)); return r; }
    function tryOffer(b, o, entity, plan) {
      const snap = snapshot(); S.history.push(snap); S.offers[b.id] = o.id; if (plan) S.plans[b.id] = plan; if (entity) S.entity = entity;
      let R; try { R = compute(); } catch (e) { R = null; }
      if (!R || !R.results.some(x => x.id === b.id && x.offer && x.offer.id === o.id)) { S.history.pop(); Object.assign(S, snap); toast('هذا العرض لا يشمل حالتك حاليًا، وبقيت نتيجتك كما هي.'); return; }
      toast('تم تطبيق العرض على ' + b.name + ' فقط'); results(false);
    }
    function entityPick(b, o) {
      const s2 = sheet('الجهات المشمولة بالعرض', 're42-pick'); s2.body.append(el('p', 're42-note', o.title));
      (o.entities || []).forEach(n => btn(s2.body, n, () => { s2.ov.remove(); tryOffer(b, o, n, o.plan && o.plan !== 'any' ? o.plan : null); }, 're42-chip'));
      btn(s2.body, 'جهتي ليست ضمن القائمة', () => { s2.ov.remove(); toast('العرض لا يشمل جهتك، وبقيت نتيجتك كما هي.'); }, 're42-link');
    }
    function editMenu(compact, open) {
      if (compact) { const w = el('div', 're42-choices'); btn(w, 'تعديل البيانات', () => editMenu(false, true), 're42-chip end'); dock.append(w); return; }
      if (!open) { clearDock(); const w = el('div', 're42-choices'); btn(w, 'تعديل البيانات', () => editMenu(false, true), 're42-chip end'); dock.append(w); return; }
      clearDock(); bot('وش تبي تعدّل؟ بياناتك الباقية محفوظة.'); const w = el('div', 're42-choices');
      const LBL = { name: 'الاسم', sector: 'القطاع', rank: 'الرتبة', pilot: 'طيار', mil_entity: 'الجهة العسكرية', appoint: 'تاريخ التعيين', employer: 'جهة العمل', birth: 'تاريخ الميلاد', net: 'الراتب الصافي', basic: 'الراتب الأساسي', grade: 'الدرجة', etizaz: 'مبادرة اعتزاز', salary_bank: 'بنك الراتب', support: 'الدعم السكني', property: 'نوع العقار', obligations: 'الالتزامات', closing: 'إقفال العقود', tr_bank: 'البنك الحالي', tr_payoff: 'مبلغ السداد المبكر', tr_inst: 'القسط الحالي', tr_left: 'المدة المتبقية', tr_sup: 'الدعم واستمراره', phone: 'رقم الجوال' };
      order.filter(visible).forEach(k => btn(w, LBL[k] || k, () => {
        if (k === 'obligations' || k === 'closing') { if (k === 'obligations') { S.data.obligations = []; S.data.obl_done = false; } S.data.close = null; S.data.close_done = false; S.scn = 'now'; } else if (k === 'support') { S.data.supported = null; S.data.supportType = null; S.data.etizaz = null; S.data.support_choice_done = false; } else if (k === 'tr_sup') { S.data.tr_sup_done = false; S.data.tr_keep = false; } else if (k === 'phone') { S.data.phone_done = false; } else S.data[k] = null;
        if (k === 'sector' || k === 'mil_entity') S.data.etizaz = null; // r51: Etizaz is re-asked only if still eligible
        if (k === 'appoint') S.data.excl_months = null; if (k === 'sector') { S.extend = null; } S.months = null; S.offers = {}; S.plans = {}; S.history = []; S.cut = null; if (MG && resEl) { resEl.remove(); resEl = null; } /* r84 */ ask(k);
      }, 're42-chip'));
      dock.append(w); scroll();
    }
    // ---------- share / image ----------
    function summary() {
      const R = S.last; const b = R && R.top[0]; if (PROD === 'transfer') return [T.share_intro, b ? bankText(b, 0) : (T.disclaimer || ''), b ? '' : 'https://www.fino99.com'].filter(Boolean).join('\n'); const lines = [T.share_intro || 'ملخص حسبتي العقارية المبدئية من FINO99', 'الاسم: ' + (S.data.name || ''), 'مدة التمويل: ' + S.months + ' شهر (' + durTxt(S.months) + ')'];
      if (b) { lines.push('أفضل نتيجة: ' + b.name + ' — مبلغ تمويل تقديري ' + fmt(b.amount) + ' ريال', 'هامش الربح: ' + pct(b.rate) + ' — ' + PLN(S.plan));
        b.stages.slice(0, 4).forEach(s => lines.push('• ' + stageLine(s, b.months))); lines.push('إجمالي الأرباح التقديرية: ' + fmt(b.profit) + ' ريال'); if (b.propertyValueR > b.amountR) lines.push('إجمالي القيمة المتاحة للشراء: ' + fmt(b.propertyValueR) + ' ريال'); if (S.scn === 'closed') lines.push('(حسبة مشروطة بإقفال العقود المحددة)'); }
      if (R && R.etizaz) lines.push('قرض اعتزاز الحسن (تقديري): ' + fmt(R.etizaz.amount) + ' ريال — قسط ' + fmt2(R.etizaz.inst) + ' ريال من الشهر ' + Math.max(1, R.etizaz.firstPay) + ' إلى ' + R.etizaz.lastPay);
      if (trial) lines.push('(تجربة داخلية — نسب اختبار غير معتمدة)');
      lines.push(T.disclaimer || '', 'https://www.fino99.com'); return lines.join('\n');
    }
    function share() {
      shareTxt(summary()); // r65: same mobile choice as the bank share
    }
    async function image() { // r50: shared renderer (same R as the screen)
      const R = S.last,scenario=JSON.stringify([S.scn,S.trScn,S.plan,S.cut,S.custom]),waitOp=W.F99WaitCards.start('card',sh.ov,()=>S.last===R&&scenario===JSON.stringify([S.scn,S.trScn,S.plan,S.cut,S.custom]));try {
        if (opt.mode === 'client' && W.F99CalcCommit?.enabled===true) {
          const X = { R, data:S.data, months:S.months, extend:S.extend, plan:S.plan, cfg, T, trial, why:R&&!R.results.length?whyNone(R):'',scn:S.scn,product:PROD,trScn:S.trScn,custom:S.custom };
          const context = JSON.stringify(X), selection = {bank_key:'__comparison__',rank:1,scenario:PROD==='transfer'?S.trScn:S.scn,context};
          const saved = await W.F99CalcCommit.saveChoice(selection, async () => {
            if (S.last !== R || context !== JSON.stringify(X) || X.scn !== S.scn || X.trScn !== S.trScn || X.plan !== S.plan) throw Error('F99CALC_CHOICE_SELECTION_CHANGED');
            return W.F99MaintenancePrint.captureMortgage(X, () => drawResult(X, nativeMortgageCard()));
          });
          if (S.last !== R || context !== JSON.stringify(X) || X.scn !== S.scn || X.trScn !== S.trScn || X.plan !== S.plan) throw Error('F99CALC_CHOICE_SELECTION_CHANGED');
          const a = saved.artifact.artifacts[0];if(!waitOp.current()){waitOp.cancel();return;}cardImageSheet({url:'data:image/png;base64,'+a.base64,H:a.height,savedBlob:W.F99CalcCommit.selectionBlob(saved.artifact,a.kind)},null,waitOp);return;
        }
        const generated=await drawResult({ R, data: S.data, months: S.months, extend: S.extend, plan: S.plan, cfg, T, trial, why: R && !R.results.length ? whyNone(R) : '', scn: S.scn, product: PROD, trScn: S.trScn, custom: S.custom }, nativeMortgageCard());if(!waitOp.current()){waitOp.cancel();return;}cardImageSheet(generated,null,waitOp);
try { if (PROD === 'transfer' && opt.mode === 'client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('open',{service:'transfer',step:'summary_image_sheet'}); } catch (_) {}
      } catch (e) { if(!waitOp.current()){waitOp.cancel();return;}waitOp.fail();toast(W.F99CalcCommit?.enabled===true?'تعذر استرداد الصورة الأصلية المعتمدة؛ لم نعد الحساب أو الخصم.':'تعذر إنشاء الصورة', true); }
    }
    // start
    // r59: the introduction is a separate card shown before any chat message (like «اختصر مشاويرك»); the full compound name is kept as typed
    journeyBoot(); /* r85 */
    function nameCard() {
      const NK = (() => { try { const e = ENT0 || (typeof finoCentralRestoreEntry === 'function' ? finoCentralRestoreEntry() : null); return e && e.entryToken ? 'f99re59n:' + PROD + ':' + String(e.entryToken).slice(-16) : ''; } catch (x) { return ''; } })();
      { let sv0 = ''; try { sv0 = (NK && ((MG && W.localStorage.getItem(NK)) || W.sessionStorage.getItem(NK))) || (MG && W.sessionStorage.getItem('f99re59n:last:' + PROD)) || ''; /* r88 */ } catch (x) {} if (MG && sv0.length >= 2) { S.data.name = sv0; bot(greetWord() + ' يا ' + first(S.data) + '، حياك الله.'); return need85(J.enabled ? J.path : 'ref', () => whoFor(true)); } } /* r85 */ // r83: a saved name is never asked again
      const cd = el('section', 're59-name'); cd.append(el('div', 're59-eye', 'FINO99 • البداية'), el('h2', '', 'نتعرف عليك، وش اسمك الكريم؟'));
      const inn = el('input'); inn.type = 'text'; inn.placeholder = 'اسمك الكريم'; inn.maxLength = 40; inn.autocomplete = 'given-name'; inn.setAttribute('aria-label', 'اسم العميل'); inn.dir = 'rtl';
      try { const sv = NK && W.sessionStorage.getItem(NK); if (sv) inn.value = sv; } catch (x) {}
      const er = el('div', 're59-err'); er.setAttribute('role', 'status'); let done = false;
      const go = () => { if (done) return; const v = String(inn.value || '').replace(/[<>`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); if (v.length < 2) { er.textContent = 'اكتب اسمك الكريم للمتابعة.'; inn.focus(); return; }
        done = true; S.data.name = v; try { if (opt.mode === 'client' && !trial && !opt.preview && !isOwner()) W.F99Usage103?.identity?.({service:PROD === 'transfer' ? 'transfer' : 'mortgage',name:inn.value,role:'entered_name',source:'re42_initial',archiveAllowed:()=>(cfg.archive||{}).enabled!==false}); } catch (_) {}
try { if (PROD === 'transfer' && opt.mode === 'client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('form_started',{service:'transfer',step:'name_accepted'}); } catch (_) {} try { if (NK) W.sessionStorage.setItem(NK, v); } catch (x) {} try { if (NK && MG) W.localStorage.setItem(NK, v); } catch (x) {} try { if (MG) W.sessionStorage.setItem('f99re59n:last:' + PROD, v); } catch (x) {} /* r84, r88 */ cd.remove(); log.hidden = false; bot(greetWord() + ' يا ' + first(S.data) + '، حياك الله.'); need85(J.enabled ? J.path : 'ref', next); }; /* r85 */
      inn.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); go(); } });
      cd.append(inn, er); btn(cd, 'متابعة', go, 're42-go wide'); log.hidden = true; sh.body.prepend(cd); setTimeout(() => { try { inn.focus(); } catch (x) {} }, 60);
    }
    // r83: «احسب من جديد» — for yourself (saved data, editable) or for someone else (only their name, then the same questions); nothing is metered here
    function whoFor(open) {
      if (MG && !open && resEl) { resEl.remove(); resEl = null; } /* r85: no old result behind the new question */
      choice('#تحسب لنفسك أو لشخص آخر؟', [{ label: 'لنفسي', value: 'me' }, { label: 'لشخص آخر', value: 'other' }], v => { if (resEl) { resEl.remove(); resEl = null; } /* r84 */ S.custom = null; S.cut = null; S.offers = {}; S.plans = {}; S.entity = null; S.history = []; S.showRest = false;
        if (v === 'other') return textIn('#وش اسم الشخص اللي تبي تحسب له؟', 'text', s0 => { const n = String(s0 || '').replace(/[<>`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); if (n.length < 2) return 'اكتب اسمه للمتابعة.';
          if (S.who !== 'other') S.selfData = JSON.parse(JSON.stringify(S.data)); S.who = 'other'; S.data = { obligations: [], name: n }; S.months = null; S.extend = null; S.scn = 'now'; if (resEl) { resEl.remove(); resEl = null; } me(n); bot('حياك الله، بنحسب الحين لـ ' + n + '.'); next(); }, 'اسمه الكريم');
        if (S.who === 'other' && S.selfData) { S.data = JSON.parse(JSON.stringify(S.selfData)); S.months = null; S.extend = null; S.scn = 'now'; } S.who = 'me'; try { if (opt.mode === 'client' && !trial && !opt.preview && !isOwner()) W.F99Usage103?.identity?.({service:PROD === 'transfer' ? 'transfer' : 'mortgage',name:S.data.name,role:'self',source:'re42_self',archiveAllowed:()=>(cfg.archive||{}).enabled!==false}); } catch (_) {}
        if (open || !order.some(k => k !== 'name' && visible(k) && answered(k))) return next();
        clearDock(); bot(tpl('بياناتك محفوظة يا {name}، تقدر تحسب عليها مباشرة أو تعدّل أي بيان.', S.data)); const w = el('div', 're42-choices'); btn(w, 'احسب ببياناتي المحفوظة', () => { clearDock(); next(); }, 're42-chip'); btn(w, 'تعديل البيانات', () => editMenu(false, true), 're42-chip'); dock.append(w); scroll(); }); }
    W.F99RE42._bot = { S, cfg, results, durationCard, compute, PROD, pickBank, bankText, whoFor, foMsg, foStart };
try { if (PROD === 'transfer' && opt.mode === 'client' && !trial && !opt.preview && !isOwner()) window.F99Usage103?.note?.('open',{service:'transfer',step:'service_sheet'}); } catch (_) {}
    return sh;
  }

  // =====================================================================
  //                      OWNER CONTROL CENTER
  // =====================================================================
  // HQ701-OWNER-BENEFITS-BEGIN
  function renderOwnerBenefits701(P, fo, list) {
    const section = el('section', 're42-row hq701-editor'); section.dir = 'rtl';section.style.cssText='display:block;width:100%;box-sizing:border-box;overflow-wrap:anywhere';
    section.append(el('h4', '', 'مميزات متابعة التمويل العقاري'));
    const rows = benefits701(fo);
    fo.readyBenefits701 = rows;
    const editor = el('div'), preview = el('div', 're42-capbox');
    list(editor, rows, [
      { k: 'title', label: 'عنوان الميزة', type: 'text' },
      { k: 'text', label: 'وصف الميزة', type: 'textarea', rows: 2 },
      { k: 'visible', label: 'إظهار الميزة للعميل', type: 'bool', def: true }
    ], { add: () => ({ title: '', text: '', visible: true }), addLabel: 'إضافة ميزة جديدة' });
    const drawPreview = () => {
      preview.replaceChildren(el('h4', '', 'مميزات متابعة تمويلك معنا'));
      const items = el('ul'); items.style.cssText = 'list-style:none;padding:0;margin:0;line-height:1.8;text-align:right';
      rows.forEach(item => {
        if (!item.visible || !item.text.trim()) return;
        const row = el('li'), check = el('span', '', '✓');
        row.style.cssText = 'display:flex;align-items:flex-start;gap:8px;margin:8px 0;white-space:pre-wrap;overflow-wrap:anywhere';
        check.style.cssText = 'color:#047857;font-weight:800;flex:none'; check.setAttribute('aria-hidden', 'true');
        const body=el('div');if(item.title.trim())body.append(el('strong','',item.title));const desc=el('span','',item.text);desc.style.cssText='display:block;color:#455f76';body.append(desc);row.append(check,body);items.append(row);
      });
      preview.append(items);
      if (!items.children.length) preview.append(el('p', 're42-muted', 'لا توجد مميزات ظاهرة في المعاينة.'));
    };
    editor.addEventListener('input', drawPreview);
    editor.addEventListener('change', drawPreview);
    editor.addEventListener('click', drawPreview);
    section.append(editor, el('h4', '', 'معاينة النصوص قبل الحفظ'));
    btn(section, 'تحديث معاينة النصوص', drawPreview, 're42-link');
    section.append(preview); P.append(section); drawPreview();
    return section;
  }
  // HQ701-OWNER-BENEFITS-END
  async function openCenter() {
    if (!isOwner()) { toast('مركز التحكم متاح للمالك فقط', true); return; }
    const sh = sheet('مركز التحكم بالتمويل العقاري', 're42-center'); const st = el('p', 're42-note', 'جاري التحميل من المركزية…'); sh.body.append(st);
    let S; try { S = await ownerCall('get'); } catch (e) { st.textContent = 'تعذر التحميل: ' + e.message; return; }
    let Wc = clone(S.config), dirty = false; st.remove();
    const tabs = el('div', 're42-tabs'); const pane = el('div', 're42-pane'); const bar = el('div', 're42-savebar'); sh.body.append(tabs, pane); sh.box.append(bar);
    const note = el('input'); note.placeholder = 'ملاحظة التعديل (اختياري)'; note.maxLength = 200; const saveB = btn(null, 'حفظ التغييرات', save, 're42-go'); const dirtyL = el('span', 're42-muted', 'لا توجد تغييرات');
    bar.append(dirtyL, note, saveB);
    const mark = () => { dirty = true; dirtyL.textContent = 'تغييرات غير محفوظة'; dirtyL.classList.add('dirty'); };
    function validate(c) { // r49: checked before every save
      const ok = v => v == null || v === '' || (Number(v) > 0 && Number(v) <= 100); const DP = c.dti_policy;
      if (DP) { if (!(Number(DP.t1_max == null ? 15000 : DP.t1_max) < Number(DP.t2_max == null ? 25000 : DP.t2_max))) return 'حد الفئة الأولى يجب أن يكون أقل من بداية الفئة الثالثة';
        for (const sct of ['pre', 'post']) { const Xp = DP[sct] || {}; for (const kk of ['t1_pct', 't1_supported_pct', 't2_pct', 't3_fallback_pct']) if (!ok(Xp[kk])) return 'نسبة استقطاع غير صالحة (1–100%)';
          if (Xp.t1_supported_enabled && !String(DP.t1_supported_source || '').trim()) return 'أدخل مصدر قاعدة الدعم قبل تفعيل حد المدعوم'; }
        if (!ok(DP.t3_test_pct) || !ok(DP.consumer_pct)) return 'نسبة غير صالحة (1–100%)'; }
      const Z = c.etizaz; if (Z) { if (!(Number(Z.amount) > 0)) return 'مبلغ اعتزاز غير صالح'; if (!(Number(Z.months) >= 1 && Number(Z.months) <= 360)) return 'مدة سداد اعتزاز بين 1 و360 شهرًا'; if (!(Number(Z.grace_months) >= 0 && Number(Z.grace_months) <= 120)) return 'فترة سماح اعتزاز بين 0 و120 شهرًا'; if (Z.start_offset != null && !(Number(Z.start_offset) >= 0)) return 'إزاحة بداية اعتزاز غير صالحة'; } // r50
      const MF = c.mortgage_fees; if (MF && MF.enabled !== false) { if (!(Number(MF.pct) > 0 && Number(MF.pct) <= 1)) return 'نسبة الرسوم العقارية بين 0 و1%'; if (!(Number(MF.cap) > 0 && Number(MF.cap) <= 5000)) return 'سقف الرسوم العقارية حتى 5,000 ريال قبل الضريبة'; }
      for (const b of c.banks || []) { const F = b.fees || {}; if (F.mode === 'lower' && MF && ((F.lower_pct != null && Number(F.lower_pct) > Number(MF.pct)) || (F.lower_cap != null && Number(F.lower_cap) > Number(MF.cap)))) return 'الرسم الأقل لـ' + b.name + ' يتجاوز السقف'; if (F.valuation != null && !(Number(F.valuation) >= 0)) return 'رسوم التقييم غير صالحة'; }
      for (const r of c.product_matrix || []) { if (!r.bank) return 'اختر البنك لكل صف في المصفوفة'; if (r.rate != null && r.rate !== '' && !(Number(r.rate) > 0 && Number(r.rate) <= 30)) return 'نسبة في المصفوفة خارج النطاق (0–30%)'; }
      const ready = c.ready_quote_support;
      if (ready) {
        if (ready.monthly_enabled === true && !(Number.isInteger(Number(ready.monthly_months)) && Number(ready.monthly_months) > 0)) return 'أدخل عدد أشهر الدعم الشهري للوحدة الجاهزة';
        for (const [id, row] of Object.entries(ready.banks || {})) {
          if (!(c.banks || []).some(b => b.id === id)) return 'بنك سياسة الوحدة الجاهزة غير موجود';
          for (const key of ['upfront_min_salary', 'monthly_salary_lt']) if (row[key] != null && row[key] !== '' && !(Number.isFinite(Number(row[key])) && Number(row[key]) >= 0)) return 'حد راتب سياسة الوحدة الجاهزة غير صالح';
        }
      }
      const INs = c.installments || {}; if (INs.sim_rate != null && INs.sim_rate !== '' && !(Number(INs.sim_rate) >= 0 && Number(INs.sim_rate) <= 30)) return 'نسبة المحاكاة بين 0 و30%';
      for (const b of c.banks || []) { if (!ok(b.dti_t3)) return 'نسبة استقطاع ' + b.name + ' غير صالحة'; if (b.dti_t3_approved && !(Number(b.dti_t3) > 0 && String(b.dti_t3_source || '').trim())) return 'أدخل نسبة ومصدر سياسة ' + b.name + ' قبل اعتمادها'; }
      // HQ701-OWNER-BENEFITS-VALIDATION
      const benefits = c.follow_offer && c.follow_offer.readyBenefits701;
      if (benefits !== undefined && (!Array.isArray(benefits) || benefits.some(item => !item || typeof item.text !== 'string' || !item.text.trim() || typeof item.visible !== 'boolean'))) return 'أدخل نصًا غير فارغ لكل ميزة وحدد حالة ظهورها، أو احذف الميزة الفارغة';
      return null;
    }
    async function save() {
      if (!dirty) { toast('لا توجد تغييرات'); return; } { const bad = validate(Wc); if (bad) { toast(bad, true); return; } } saveB.disabled = true;
      try { const r = await ownerCall('save', { config: Wc, note: note.value.trim(), expected_revision: S.revision }); toast('تم الحفظ (نسخة ' + r.revision + ')'); await reload(); }
      catch (e) { toast('لم يتم الحفظ: ' + reason(e.message), true); } finally { saveB.disabled = false; }
    }
    async function reload(keepTab) { S = await ownerCall('get'); Wc = clone(S.config); if (W.F99ReviewMortgage107) W.F99ReviewMortgage107.registerRe42(S.config); dirty = false; dirtyL.textContent = 'لا توجد تغييرات'; dirtyL.classList.remove('dirty'); note.value = ''; show(cur); }
    async function setFlag(d, msg) { try { const r = await ownerCall('set', Object.assign({ expected_revision: S.revision, note: msg }, d)); toast(msg); pubCache = null; if (dirty) { S.revision = r.revision; S.enabled = r.enabled; S.visible = r.visible; S.mode = r.mode; show(cur); } else await reload(); } catch (e) { toast(reason(e.message), true); } }
    const reason = c => ({ REVISION_CONFLICT: 'تم تعديل الإعدادات من جهاز آخر؛ أعد فتح المركز', ADMIN_UNAUTHORIZED: 'انتهت جلسة المالك', MAX_TERM_RANGE: 'المدة القصوى بين 12 و420 شهرًا', MAX_AGE_RANGE: 'عمر نهاية التمويل بين 50 و85',
      DTI_RANGE: 'نسبة الاستقطاع بين 1 و100', PENSION_DIVISOR_RANGE: 'قاسم المعاش غير منطقي', BANK_ID_INVALID: 'معرّف بنك مكرر أو فارغ' }[c] || (String(c).startsWith('REAL_RATE_NEEDS_DOCS') ? 'لا يمكن اعتماد نسبة بنك حقيقي دون المنتج والمصدر وتاريخ السريان' : String(c).startsWith('RATE_RANGE') || String(c).startsWith('OFFER_RATE_RANGE') ? 'نسبة خارج النطاق (0–30%)' : c));
    // field helpers
    function field(p, label, obj, key, type, opts) {
      opts = opts || {}; const row = el('label', 're42-f' + (type === 'bool' ? ' bool' : '')); const cap = el('span', '', label); let i;
      if (type === 'bool') { i = el('input'); i.type = 'checkbox'; i.checked = obj[key] === undefined ? !!opts.def : !!obj[key]; i.onchange = () => { obj[key] = i.checked; mark(); if (opts.re) show(cur); }; row.append(i, cap); }
      else if (type === 'select') { i = el('select'); (opts.options || []).forEach(([v, l]) => { const o = el('option', '', l); o.value = v; i.append(o); }); i.value = obj[key] == null ? (opts.def || '') : String(obj[key]); i.onchange = () => { obj[key] = opts.num ? Number(i.value) : i.value; mark(); if (opts.re) show(cur); }; row.append(cap, i); }
      else if (type === 'textarea') { i = el('textarea'); i.rows = opts.rows || 3; i.value = obj[key] == null ? '' : obj[key]; i.oninput = () => { obj[key] = i.value; mark(); }; row.append(cap, i); }
      else { i = el('input'); i.type = 'text'; if (type === 'num') i.inputMode = 'decimal'; i.value = obj[key] == null ? '' : String(obj[key]);
        i.oninput = () => { if (type === 'num') { const v = i.value.trim() === '' ? null : Number(digits(i.value)); if (i.value.trim() !== '' && !Number.isFinite(v)) { row.classList.add('bad'); return; } row.classList.remove('bad'); if (v == null) delete obj[key]; else obj[key] = v; } else obj[key] = i.value; mark(); }; row.append(cap, i); }
      p.append(row); W.F99ReviewNative107?.re42Field(i, Wc, obj, key, () => dirty); return i;
    }
    function list(p, arr, cols, opts) {
      opts = opts || {}; const box = el('div', 're42-list');
      const draw = () => { box.innerHTML = ''; arr.forEach((it, idx) => {
        const r = el('div', 're42-row'); cols.forEach(c => {
          if (c.type === 'multi') { const g = el('div', 're42-multi'); g.append(el('span', '', c.label)); (c.options || []).forEach(([v, l]) => { const lb = el('label'); const cb = el('input'); cb.type = 'checkbox'; it[c.k] = it[c.k] || []; cb.checked = it[c.k].includes(v); cb.onchange = () => { it[c.k] = cb.checked ? it[c.k].concat([v]) : it[c.k].filter(x => x !== v); mark(); }; lb.append(cb, el('span', '', l)); g.append(lb); }); r.append(g); }
          else if (c.type === 'csv') { const lb = el('label', 're42-f'); lb.append(el('span', '', c.label)); const i = el('input'); i.value = (it[c.k] || []).join('، '); i.oninput = () => { it[c.k] = i.value.split(/[،,\n]/).map(s => s.trim()).filter(Boolean); mark(); }; lb.append(i); r.append(lb); }
          else field(r, c.label, it, c.k, c.type, c);
        });
        const tools = el('div', 're42-tools');
        if (opts.reorder !== false) { btn(tools, '▲', () => { if (idx > 0) { [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]]; mark(); draw(); } }, 're42-mini'); btn(tools, '▼', () => { if (idx < arr.length - 1) { [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]]; mark(); draw(); } }, 're42-mini'); }
        if (opts.extra) opts.extra(tools, it, idx);
        if (opts.remove !== false) btn(tools, 'حذف', () => { if (confirm('حذف هذا العنصر؟')) { arr.splice(idx, 1); mark(); draw(); } }, 're42-mini danger');
        r.append(tools); box.append(r);
      }); };
      draw(); p.append(box); if (opts.add) btn(p, opts.addLabel || 'إضافة', () => { arr.push(opts.add()); mark(); draw(); }, 're42-link'); return box;
    }
    const SECT = () => (Wc.sectors || []).map(s => [s.key, s.label]);
    const PLANS = [['any', 'أي نظام'], ['step', 'متزايد'], ['fixed', 'ثابت']], SUP = [['any', 'أي حالة'], ['none', 'غير مدعوم'], ['upfront', 'دعم مقدم'], ['monthly', 'دعم شهري'], ['etizaz', 'اعتزاز']];
    const TABS = [['general', 'عام'], ['dti', 'سياسة الاستقطاع العقاري'], ['plans', 'طريقة الأقساط'], ['banks', 'إعدادات البنوك'], ['limits', 'المدد والترشيح'], ['sectors', 'القطاعات والجهات'], ['ranks', 'الرتب والتقاعد'], ['scale', 'سلم الرواتب العسكرية'], ['support', 'الدعم والعقارات'], ['matrix', 'مصفوفة المنتجات والدعم'], ['etizaz', 'اعتزاز'], ['fees', 'الرسوم العقارية'], ['design', 'تصميم بطاقة النتيجة'], ['theme', 'ألوان وخلفية الباقة'], ['follow', 'أتعاب المتابعة'], ['pkg65', 'الباقة والحصص والتواصل'], ['r66', 'السيارة والبطاقة وتفاصيل العميل'], ['launch', 'الإطلاق المحدود'], ['questions', 'الأسئلة والنصوص'], ['transfer', 'تحويل المديونية العقارية'], ['archive', 'أرشيف الحسبات'], ['preview', 'معاينة الحسبة'], ['log', 'السجل والتراجع'], ['json', 'متقدم']];
    function pkg65Tab(P) { // r65: package quotas, renewal, E33 note, client-rate texts, sector notes, contact, Rajhi reference table — saved with «حفظ» like the other tabs
      const K = Wc.package = Wc.package || {}; K.renewal = K.renewal || {}; K.coupon = K.coupon || {}; const TX = Wc.texts = Wc.texts || {};
      P.append(el('p', 're42-muted', 'الاسم والسعر والسعر المشطوب والصورة ورابط الشراء وسعر/رابط التجديد: من إعدادات الباقة الحالية في المتجر («البيع والتجديد»). هنا حصص الحسبات والنصوص والتواصل.'));
      P.append(el('h4', '', 'حصص الباقة الأساسية'));
      field(P, 'حسبات بالنسب المرجعية', K, 'quota_ref', 'num'); field(P, 'حسبات بنسبة العميل الخاصة', K, 'quota_custom', 'num'); field(P, 'الصلاحية بالساعات من أول تفعيل', K, 'hours', 'num');
      field(P, 'إظهار عرض التجديد بعد عدد الحسبات المستخدمة', K, 'renew_after', 'num'); field(P, 'تفعيل الحسبة بنسبة العميل', K, 'custom_enabled', 'bool', { def: true }); field(P, 'أقصى مدة لنسبة العميل (شهر، حد أعلى 360)', K, 'custom_max_term', 'num');
      field(P, 'الالتزامات الاستهلاكية فوق الحد = تحذير فقط (لا استبعاد)', K, 'consumer_warn_only', 'bool', { def: true });
      P.append(el('h4', '', 'حصص التجديد (الافتراضي = نفس الباقة)'));
      field(P, 'حسبات مرجعية للتجديد', K.renewal, 'quota_ref', 'num'); field(P, 'حسبات بنسبة العميل للتجديد', K.renewal, 'quota_custom', 'num'); field(P, 'صلاحية التجديد بالساعات', K.renewal, 'hours', 'num');
      { const st = el('div', 're42-actions'); const out = el('div', 're42-muted'); P.append(st, out);
        btn(st, 'عرض مخزون أكواد الباقة', async () => { out.textContent = '...'; try { const r = await call65('stock'); out.textContent = (r.stock || []).map(z => (z.stock === 'renewal' ? 'التجديد' : 'الأساسي') + ': ' + z.total + ' كود — غير مفعّل ' + (z.unused != null ? z.unused : '-') + (z.max != null ? ' — الحسبات ' + z.max : '')).join(' | ') + ' — حسبات مسجلة: ' + (r.metered || 0); } catch (e) { out.textContent = e.message; } }, 're42-mini');
        ['base', 'renewal'].forEach(sk => btn(st, 'تطبيق الحصص المحفوظة على أكواد ' + (sk === 'base' ? 'الأساسي' : 'التجديد') + ' غير المفعلة', async () => { if (dirty) { out.textContent = 'احفظ الإعدادات أولًا ثم طبّق الحصص.'; return; } out.textContent = '...'; try { const r = await call65('apply_quota', { stock: sk }); out.textContent = 'تم: ' + r.updated + ' كود — ' + r.max_calculations + ' حسبات — ' + r.minutes + ' دقيقة'; } catch (e) { out.textContent = e.message; } }, 're42-mini')); }
      P.append(el('h4', '', 'رمز الخصم التسويقي'));
      field(P, 'الرمز', K.coupon, 'code', 'text'); field(P, 'قيمة الخصم (يحددها المالك)', K.coupon, 'value', 'text'); field(P, 'مفعّل', K.coupon, 'enabled', 'bool');
      P.append(el('p', 're42-muted', 'الرمز مستقل عن أكواد التفعيل. لا يُطبَّق أي خصم حتى تحدد قيمته وتنشئه من «إدارة كوبونات الخصم» في منصة الدفع.'));
      P.append(el('h4', '', 'النصوص'));
      [['r65_custom_cta', 'دعوة الحسبة بنسبة العميل'], ['r65_custom_note', 'تنويه نسبة العميل'], ['r65_note_military', 'تنبيه القطاع العسكري'], ['r65_note_private', 'تنبيه القطاع الخاص'], ['r65_note_semi', 'تنبيه شبه الحكومي'], ['r65_note_gov', 'تنبيه الحكومي (فارغ = بدون)'], ['r65_note_retired', 'تنبيه المتقاعد (فارغ = بدون)'],
        ['r65_not_saudi', 'اعتذار غير السعودي'], ['r65_renew_text', 'نص عرض التجديد'], ['r65_landing_sub', 'وصف صفحة الباقة'], ['disclaimer', 'التنويه الإرشادي (تُبرز «حسبة مبدئية»)']].forEach(([k, l]) => field(P, l, TX, k, 'textarea'));
      { // r68: pre-purchase eligibility questions of this mortgage package only (texts, show/hide, allowed sectors) — saved with «حفظ»
        P.append(el('h4', '', 'أسئلة الأهلية قبل الشراء (هذه الباقة فقط)'));
        const EG = K.elig = K.elig || {}; ['ready', 'sakani', 'saudi', 'sector', 'term'].forEach(k => { EG[k] = EG[k] || {}; });
        const DF = { r65_q_ready: 'هل تمويلك العقاري لشراء وحدة سكنية جاهزة من السوق؟', r65_no_ready: 'نعتذر منك، هذه الباقة مخصصة لحساب تمويل شراء الوحدات السكنية الجاهزة من السوق فقط، ولا تشمل الرهن العقاري أو البناء الذاتي أو البيع على الخارطة.', r65_q_sakani: 'هل أنت مدعوم من سكني؟', r65_no_sakani: 'نعتذر منك، هذه الباقة متاحة حاليًا للمستفيدين المدعومين من سكني فقط.', r65_q_saudi: 'هل أنت سعودي؟', r65_q_sector: 'ما قطاع عملك؟', r65_sector_na: 'نعتذر منك، هذا القطاع غير متاح حاليًا في هذه الباقة.', r65_q_term: 'هل تعلم أن هذه الباقة تحسب التمويل العقاري لمدة 20 سنة (240 شهرًا) فقط؟', r65_no_term: 'نعتذر منك، هذه الباقة مخصصة لحساب التمويل العقاري لمدة 20 سنة (240 شهرًا) فقط، ولا تدعم حاليًا حساب مدد تمويل أخرى.' };
        Object.keys(DF).forEach(k => { if (TX[k] == null || TX[k] === '') TX[k] = DF[k]; });
        field(P, '1) إظهار سؤال «وحدة جاهزة من السوق» (لا = اعتذار وإيقاف)', EG.ready, 'show', 'bool', { def: true }); field(P, 'نص السؤال', TX, 'r65_q_ready', 'textarea', { rows: 2 }); field(P, 'نص الاعتذار', TX, 'r65_no_ready', 'textarea', { rows: 3 });
        field(P, '2) إظهار سؤال «مدعوم من سكني» (لا = اعتذار وإيقاف)', EG.sakani, 'show', 'bool', { def: true }); field(P, 'نص السؤال', TX, 'r65_q_sakani', 'textarea', { rows: 2 }); field(P, 'نص الاعتذار', TX, 'r65_no_sakani', 'textarea', { rows: 2 });
        field(P, '3) إظهار سؤال «سعودي» (لا = اعتذار وإيقاف — نص الاعتذار في «اعتذار غير السعودي»)', EG.saudi, 'show', 'bool', { def: true }); field(P, 'نص السؤال', TX, 'r65_q_saudi', 'textarea', { rows: 2 });
        field(P, '4) إظهار سؤال القطاع', EG.sector, 'show', 'bool', { def: true }); field(P, 'نص السؤال', TX, 'r65_q_sector', 'textarea', { rows: 2 });
        if (!Array.isArray(EG.sector.allowed)) EG.sector.allowed = ['gov', 'semi', 'military', 'retired'];
        const g = el('div', 're42-multi'); g.append(el('span', '', 'القطاعات المتاحة للشراء')); SECT().forEach(([v, l]) => { const lb = el('label'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = EG.sector.allowed.includes(v); cb.onchange = () => { EG.sector.allowed = cb.checked ? EG.sector.allowed.concat([v]) : EG.sector.allowed.filter(x => x !== v); mark(); }; lb.append(cb, el('span', '', l)); g.append(lb); }); P.append(g);
        field(P, 'إظهار القطاعات غير المتاحة مع اعتذار (إلغاء = إخفاؤها)', EG.sector, 'show_na', 'bool', { def: true }); field(P, 'اعتذار القطاع غير المتاح', TX, 'r65_sector_na', 'textarea', { rows: 2 });
        field(P, '5) إظهار سؤال «مدة 240 شهرًا» قبل الدفع (لا = اعتذار وإيقاف)', EG.term, 'show', 'bool', { def: true }); field(P, 'نص السؤال', TX, 'r65_q_term', 'textarea', { rows: 2 }); field(P, 'نص الاعتذار', TX, 'r65_no_term', 'textarea', { rows: 3 });
      }
      P.append(el('h4', '', 'التواصل (اختياري — لا يُنشر حتى تفعّله)'));
      const C = Wc.contact = Wc.contact || {}; C.links = C.links || [];
      field(P, 'إظهار التواصل في النتائج والصورة', C, 'enabled', 'bool'); field(P, 'رقم واتساب الأعمال (مثل 9665xxxxxxxx)', C, 'whatsapp', 'text'); field(P, 'نص التواصل', C, 'text', 'text');
      field(P, 'رابط سناب شات (https)', C, 'snap_url', 'text'); field(P, 'رابط شعار سناب شات (https)', C, 'snap_logo', 'text');
      list(P, C.links, [{ k: 'label', label: 'اسم الخدمة', type: 'text' }, { k: 'url', label: 'الرابط (https)', type: 'text' }], { add: () => ({ label: '', url: '' }), addLabel: 'إضافة رابط خدمة' });
      const raj = (Wc.banks || []).find(b => b && b.id === 'RAJHI');
      if (raj) { P.append(el('h4', '', 'جدول مصرف الراجحي المرجعي'));
        field(P, 'مرجع النسبة الظاهر للعميل', raj, 'ref_note', 'textarea'); field(P, 'تاريخ التحديث', raj, 'effective_date', 'text'); field(P, 'ساري حتى', raj, 'valid_until', 'text');
        P.append(el('p', 're42-muted', 'الجدول محفوظ للمرجع. النسبتان المستخدمتان فعليًا في الحسبة (240 شهرًا): صفا mx_RAJHI (ثابت) و mx_RAJHI_step (متغير) في «مصفوفة المنتجات».'));
        raj.rate_table = raj.rate_table || []; list(P, raj.rate_table, [{ k: 'months', label: 'الأشهر', type: 'num' }, { k: 'fixed', label: 'بدون المتزايد %', type: 'num' }, { k: 'step', label: 'مع المتزايد %', type: 'num' }, { k: 'active', label: 'مفعّل', type: 'bool' }], { add: () => ({ months: 0, fixed: 0, step: 0, active: false }), addLabel: 'إضافة مدة' }); }
    }
    function r66Tab(P) { /* r66: car financing (hidden by default), credit card, warning texts/colours, scenario, client details card — saved with «حفظ» */
      const R6 = Wc.r66 = Wc.r66 || {}; const C = R6.car = R6.car || {}, K = R6.card = R6.card || {}, CC = R6.client = R6.client || {}; CC.fields = CC.fields || {};
      if (C.warn == null) C.warn = R66_CAR_WARN; if (K.warn == null) K.warn = R66_CARD_WARN;
      P.append(el('h4', '', 'تمويل سيارة'));
      field(P, 'إظهار «تمويل سيارة» للعملاء (يظهر افتراضيًا في الحاسبة العقارية باسم «تمويل تأجيري (سيارة)»، ومخفي افتراضيًا في التحويل)', C, 'enabled', 'bool', { def: true }); /* r85 */
      field(P, 'توزيع الدفعة الأخيرة على عدد أشهر (افتراض مبدئي — الافتراضي 24)', C, 'final_months', 'num');
      field(P, 'نص تنبيه الدفعة الأخيرة ({name} = اسم العميل)', C, 'warn', 'textarea'); field(P, 'لون التنبيه (مثل #b42318)', C, 'color', 'text');
      P.append(el('h4', '', 'بطاقة ائتمانية'));
      field(P, 'إظهار «بطاقة ائتمانية» للعملاء', K, 'enabled', 'bool', { def: true });
      field(P, 'الالتزام الشهري التقديري % من الحد الائتماني (حسب سياسة البنك — الافتراضي 5)', K, 'pct', 'num');
      field(P, 'نص تنبيه البطاقة ({name} = اسم العميل)', K, 'warn', 'textarea'); field(P, 'لون التنبيه (فارغ = الافتراضي)', K, 'color', 'text');
      P.append(el('h4', '', 'سيناريو العرض'));
      field(P, 'عند اختيار العميل السداد/الإغلاق قبل التمويل، يُعرض أولًا', R6, 'default_scn', 'select', { options: [['now', 'سيناريو الالتزامات الحالية'], ['closed', 'سيناريو السداد قبل التمويل (مشروط)']], def: 'now' });
      P.append(el('p', 're42-muted', 'السيناريوان متاحان للعميل للتبديل بينهما، ولا يُعتبر أي التزام مقفلًا حتى يثبت إغلاقه فعليًا.'));
      P.append(el('h4', '', 'بطاقة تفاصيل العميل'));
      field(P, 'إظهار في شاشة النتيجة (قابلة للطي)', CC, 'screen', 'bool', { def: true }); field(P, 'إظهار في صورة النتيجة (كاملة)', CC, 'image', 'bool', { def: true });
      [['name', 'الاسم'], ['sector', 'القطاع'], ['employer', 'جهة العمل'], ['rank', 'الرتبة العسكرية'], ['birth', 'تاريخ الميلاد (هجري)'], ['appoint', 'تاريخ التعيين (هجري)'], ['basic', 'الراتب الأساسي'], ['net', 'الراتب الصافي'], ['pension', 'المعاش المتوقع'], ['obligations', 'الالتزامات'], ['stages', 'مراحل القسط العقاري']].forEach(([k, l]) => field(P, 'إظهار ' + l, CC.fields, k, 'bool', { def: true }));
      P.append(el('p', 're42-muted', 'عند تفعيلها في الصورة تحل محل حقول البيانات الشخصية في «تصميم بطاقة النتيجة».'));
    }
    function readyPolicyTab(P) {
      const policy = Wc.ready_quote_support = Wc.ready_quote_support || { enabled: false, monthly_enabled: false, banks: {} };
      policy.banks = policy.banks || {};
      P.append(el('h4', '', 'دعم الوحدة الجاهزة — الحسبة العقارية'));
      field(P, 'تفعيل السياسة', policy, 'enabled', 'bool');
      const monthly = field(P, 'السماح بالدعم الشهري للوحدة الجاهزة', policy, 'monthly_enabled', 'bool');
      const update = monthly.onchange;
      monthly.onchange = () => { update(); if (monthly.checked) policy.inherited_controls = E().readyMonthlyControls(Wc); };
      field(P, 'أشهر الدعم الشهري', policy, 'monthly_months', 'num');
      (Wc.banks || []).filter(b => !b.test).forEach(b => {
        const row = el('div', 're42-row'); row.append(el('b', '', b.name)); P.append(row);
        const data = policy.banks[b.id] || {};
        const saveData = () => { policy.banks[b.id] = data; mark(); };
        const tri = (label, key) => {
          const box = el('label', 're42-f'), select = el('select');
          [['inherit', 'يرث الإعدادات'], ['allow', 'مسموح'], ['deny', 'غير مشمول']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; select.append(o); });
          select.value = data[key] === true ? 'allow' : data[key] === false ? 'deny' : 'inherit';
          select.onchange = () => { if (select.value === 'inherit') delete data[key]; else data[key] = select.value === 'allow'; saveData(); };
          box.append(el('span', '', label), select); row.append(box);
        };
        tri('الترشيح للوحدة الجاهزة', 'recommend'); tri('الدعم المقدم', 'upfront'); tri('الدعم الشهري', 'monthly'); tri('اعتزاز', 'etizaz');
        for (const [label, key] of [['أقل راتب للدعم المقدم (شامل)', 'upfront_min_salary'], ['الدعم الشهري: راتب أقل من (غير شامل)', 'monthly_salary_lt']]) {
          const input = field(row, label, data, key, 'num'), original = input.oninput;
          input.oninput = () => { original(); saveData(); };
        }
      });
    }
    let cur = 'general'; TABS.forEach(([k, l]) => { const b = btn(tabs, l, () => show(k), 're42-tab'); b.dataset.tab = k; });
    function show(k) {
      cur = k; tabs.querySelectorAll('.re42-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === k)); pane.innerHTML = ''; const P = pane;
      if (k === 'pkg65') pkg65Tab(P); // r65
      if (k === 'r66') r66Tab(P); /* r66 */
      if (k === 'general') {
        const sts = el('div', 're42-status'); const chip = (t, ok) => sts.append(el('span', 're42-pill ' + (ok ? 'ok' : 'off'), t));
        chip(S.enabled ? 'الباقة مفعّلة' : 'الباقة معطّلة', S.enabled); chip(S.visible ? 'ظاهرة للعملاء' : 'مخفية عن العملاء (تجربة المالك فقط)', S.visible); chip('طريقة العرض: ' + (S.mode === 'bot' ? 'بوت ذكي' : 'حاسبة تقليدية'), true); P.append(sts);
        const row = el('div', 're42-actions');
        btn(row, S.enabled ? 'تعطيل الباقة' : 'تشغيل الباقة', () => setFlag({ enabled: !S.enabled }, S.enabled ? 'تم تعطيل الباقة' : 'تم تشغيل الباقة'), S.enabled ? 'danger' : 're42-go');
        btn(row, S.visible ? 'إخفاء عن العملاء' : 'إظهار للعملاء', () => {
          if (!S.visible) { const real = (Wc.banks || []).filter(b => !b.test && b.approved && b.active !== false && b.included !== false).length;
            if (!confirm(real ? 'سيظهر البوت للعملاء أصحاب أكواد التمويل العقاري مع ' + real + ' بنك معتمد فقط. متأكد؟' : 'لا يوجد أي بنك حقيقي معتمد بعد؛ لن يرى العملاء أي نتائج. متأكد من الإظهار؟')) return; }
          setFlag({ visible: !S.visible }, S.visible ? 'تم الإخفاء عن العملاء' : 'تم الإظهار للعملاء');
        }, S.visible ? 'danger' : '');
        btn(row, S.mode === 'bot' ? 'التحويل إلى الحاسبة التقليدية' : 'التحويل إلى البوت الذكي', () => setFlag({ mode: S.mode === 'bot' ? 'classic' : 'bot' }, 'تم تغيير طريقة العرض'));
        btn(row, 'إيقاف فوري (تعطيل وإخفاء)', () => { if (confirm('تعطيل الباقة وإخفاؤها عن العملاء الآن؟')) setFlag({ enabled: false, visible: false }, 'تم الإيقاف الفوري'); }, 'danger');
        P.append(row, el('p', 're42-note', 'حالة بيع الباقة في المتجر تُدار من «باقات المتجر» ولم يغيّرها هذا المركز. الإعدادات هنا مستقلة عن التمويل الشخصي وتحويل المديونية.'));
        P.append(el('h4', '', 'افتراضات تحتاج اعتمادك قبل الإظهار للعملاء')); const ul = el('ul', 're42-ul'); (Wc.assumptions || []).forEach(a => ul.append(el('li', '', a))); P.append(ul);
        P.append(el('p', 're42-muted', 'النسخة الحالية: ' + S.revision + ' — آخر تحديث: ' + new Date(S.updated_at).toLocaleString('ar-SA-u-nu-latn')));
      }
      if (k === 'banks') {
        P.append(el('p', 're42-note', 'نسب البنوك الحقيقية فارغة. لا تُعتمد نسبة حقيقية إلا مع المنتج والمصدر وتاريخ السريان وتفعيل «معتمد». بنوك الاختبار لا تظهر للعملاء أبدًا.'));
        Wc.banks = Wc.banks || [];
        const box = el('div', 're42-list'); P.append(box);
        const draw = () => { box.innerHTML = ''; Wc.banks.forEach((b, idx) => {
          const r = el('div', 're42-row bank'); const h = el('div', 're42-bh'); h.append(logoBox(b)); const nm = el('div', 're42-bn'); nm.append(el('b', '', b.name));
          const rates = b.rates && b.rates.step ? Object.values(b.rates.step).filter(x => x > 0) : [];
          nm.append(el('small', 're42-tag' + (b.test ? ' test' : ''), b.test ? 'بنك اختبار' : (b.approved ? 'معتمد' : (rates.length ? 'نسب غير معتمدة' : 'بدون نسب')))); h.append(nm); r.append(h);
          const flags = el('div', 're42-flags'); field(flags, 'مفعّل', b, 'active', 'bool', { def: true }); field(flags, 'مشمول بالترشيح', b, 'included', 'bool', { def: true }); field(flags, 'موصى به', b, 'recommended', 'bool'); if (!b.test) field(flags, 'يظهر في بنك الراتب', b, 'salary', 'bool', { def: true }); r.append(flags);
          const tools = el('div', 're42-tools'); btn(tools, 'تعديل البنك والعروض', () => editBank(b), 're42-mini'); btn(tools, '▲', () => { if (idx > 0) { [Wc.banks[idx - 1], Wc.banks[idx]] = [Wc.banks[idx], Wc.banks[idx - 1]]; mark(); draw(); } }, 're42-mini');
          btn(tools, 'حذف', () => { if (confirm('حذف ' + b.name + ' من الإعدادات العقارية فقط؟')) { Wc.banks.splice(idx, 1); mark(); draw(); } }, 're42-mini danger'); r.append(tools); box.append(r);
        }); };
        draw();
        const add = el('div', 're42-actions'); btn(add, 'إضافة بنك أو جهة تمويل', () => { const id = prompt('معرّف قصير بالإنجليزية (مثل SNB أو NEWBANK):'); if (!id) return; const nm = prompt('اسم الجهة:'); if (!nm) return;
          Wc.banks.push({ id: id.trim().toUpperCase().slice(0, 40), name: nm.trim().slice(0, 80), test: false, active: true, included: true, salary: true, approved: false, method: 'flat', product: '', source: '', effective_date: '', rates: {}, fees: {}, offers: [], sectors: [], properties: [] }); mark(); draw(); });
        btn(add, 'إضافة بنك اختبار', () => { const n = Wc.banks.filter(b => b.test).length + 1; Wc.banks.push({ id: 'TEST' + n + '_' + Date.now().toString(36).slice(-3).toUpperCase(), name: 'بنك اختبار (' + n + ')', test: true, active: true, included: true, salary: false, approved: false, method: 'flat', rates: { step: { none: 4, upfront: 4 }, fixed: { none: 4.25, upfront: 4.25 } }, fees: {}, offers: [] }); mark(); draw(); });
        P.append(add);
        function editBank(b) {
          const s2 = sheet('إعدادات ' + b.name, 're42-center re42-sub'); const Pb = s2.body; b.rates = b.rates || {}; b.fees = b.fees || {}; b.offers = b.offers || [];
          field(Pb, 'اسم الجهة', b, 'name', 'text'); if (!b.test) { field(Pb, 'المنتج العقاري', b, 'product', 'text'); field(Pb, 'مصدر النسبة (رابط أو مستند)', b, 'source', 'text'); field(Pb, 'تاريخ السريان', b, 'effective_date', 'text'); field(Pb, 'معتمد من المالك للظهور للعملاء', b, 'approved', 'bool'); }
          field(Pb, 'طريقة التسعير', b, 'method', 'select', { options: [['flat', 'هامش ربح ثابت سنوي — معادلة المالك المعتمدة (إلزامي)']] });
          Pb.append(el('h4', '', 'النسب حسب نوع القسط والدعم (%)')); const g = el('table', 're42-rates'); const hr = el('tr'); hr.append(el('th', '', '')); [['none', 'غير مدعوم'], ['upfront', 'دعم مقدم'], ['monthly', 'دعم شهري'], ['etizaz', 'اعتزاز']].forEach(([, l]) => hr.append(el('th', '', l))); g.append(hr);
          [['step', 'القسط المتزايد'], ['fixed', 'القسط الثابت']].forEach(([pk, pl]) => { const tr = el('tr'); tr.append(el('th', '', pl)); b.rates[pk] = b.rates[pk] || {};
            ['none', 'upfront', 'monthly', 'etizaz'].forEach(sk => { const td = el('td'); const i = el('input'); i.inputMode = 'decimal'; i.value = b.rates[pk][sk] == null ? '' : b.rates[pk][sk]; i.oninput = () => { const v = Number(digits(i.value)); if (i.value.trim() === '') delete b.rates[pk][sk]; else if (Number.isFinite(v)) b.rates[pk][sk] = v; mark(); }; td.append(i); W.F99ReviewNative107?.re42Field(i, Wc, b.rates[pk], sk, () => dirty); tr.append(td); }); g.append(tr); });
          Pb.append(g); Pb.append(el('p', 're42-muted', 'خانة المتزايد فارغة = نفس هامش الثابت المعتمد (حسب «طريقة الأقساط»).'));
          field(Pb, 'تسعير القسط المتزايد', b, 'plan_pricing', 'select', { options: [['same', 'نفس الهامش المعتمد (الافتراضي)'], ['separate', 'تسعير مستقل — يلزم إدخال نسبة المتزايد']], def: 'same' });
          Pb.append(el('h4', '', 'سياسة الاستقطاع لهذا البنك (الفئة الثالثة: دخل 25,000 فأكثر)')); field(Pb, 'نسبة الاستقطاع %', b, 'dti_t3', 'num'); field(Pb, 'مصدر سياسة البنك', b, 'dti_t3_source', 'text'); field(Pb, 'معتمدة للتطبيق على العملاء', b, 'dti_t3_approved', 'bool');
          Pb.append(el('h4', '', 'الحدود والرسوم')); field(Pb, 'مدة التمويل القصوى لهذا البنك (شهر)', b, 'max_term', 'num'); field(Pb, 'عمر نهاية التمويل لهذا البنك', b, 'max_age_end', 'num'); field(Pb, 'أقل راتب', b, 'min_salary', 'num'); field(Pb, 'أعلى مبلغ تمويل', b, 'max_amount', 'num');
          field(Pb, 'الرسوم الإدارية %', b.fees, 'admin_pct', 'num'); field(Pb, 'حد الرسوم الإدارية (ريال)', b.fees, 'admin_cap', 'num'); field(Pb, 'ضريبة القيمة المضافة على الرسوم %', b.fees, 'vat_pct', 'num');
          const ms = el('div'); Pb.append(ms); list(ms, [b], [{ k: 'sectors', label: 'القطاعات المشمولة (فارغ = الكل)', type: 'multi', options: SECT() }, { k: 'properties', label: 'أنواع العقار المشمولة (فارغ = الكل)', type: 'multi', options: (Wc.properties || []).map(p => [p.key, p.label]) }], { reorder: false, remove: false });
          Pb.append(el('h4', '', 'العروض والخصائص الخاصة'));
          list(Pb, b.offers, [{ k: 'title', label: 'عنوان العرض', type: 'text' }, { k: 'rate', label: 'النسبة %', type: 'num' }, { k: 'plan', label: 'نوع القسط', type: 'select', options: PLANS }, { k: 'support', label: 'الدعم', type: 'select', options: SUP },
            { k: 'personal', label: 'التمويل الشخصي', type: 'select', options: [['any', 'لا يهم'], ['yes', 'لديه تمويل شخصي'], ['no', 'بدون تمويل شخصي']] }, { k: 'property', label: 'نوع العقار', type: 'select', options: [['any', 'أي نوع']].concat((Wc.properties || []).map(p => [p.key, p.label])) },
            { k: 'min_term', label: 'أقل مدة (شهر)', type: 'num' }, { k: 'max_term', label: 'أعلى مدة (شهر)', type: 'num' }, { k: 'sectors', label: 'القطاعات (فارغ = الكل)', type: 'multi', options: SECT() },
            { k: 'entities', label: 'الجهات المشمولة (افصل بفاصلة)', type: 'csv' }, { k: 'active', label: 'مفعّل', type: 'bool', def: true }],
          { add: () => ({ id: 'o' + Date.now().toString(36), title: 'عرض خاص', rate: null, plan: 'any', support: 'any', personal: 'any', property: 'any', sectors: [], entities: [], active: true }), addLabel: 'إضافة عرض خاص' });
          btn(Pb, 'تم', () => { s2.ov.remove(); draw(); }, 're42-go wide');
        }
      }
      if (k === 'limits') {
        const L = Wc.limits = Wc.limits || {}; P.append(el('h4', '', 'حدود المدة والعمر'));
        field(P, 'مدة التمويل القصوى (شهر)', L, 'max_term', 'num'); field(P, 'أقل مدة (شهر)', L, 'min_term', 'num'); field(P, 'المدة الافتراضية في بطاقة المدة (شهر)', L, 'default_term', 'num'); field(P, 'عمر نهاية التمويل', L, 'max_age_end', 'num');
        field(P, 'تقويم عمر نهاية التمويل', L, 'age_calendar_end', 'select', { options: [['hijri', 'هجري (إلزامي)']] });
        P.append(el('h4', '', 'الترشيح')); field(P, 'معيار الترتيب', Wc, 'ranking', 'select', { options: [['amount', 'أعلى مبلغ تمويل'], ['installment', 'أقل قسط'], ['profit', 'أقل أرباح']] }); field(P, 'عدد البنوك المرشحة', Wc, 'top_n', 'num');
        const Rd = Wc.reduce = Wc.reduce || {}; P.append(el('h4', '', 'خيارات التقليل للعميل'));
        field(P, 'تقليل مبلغ التمويل', Rd, 'amount', 'bool', { def: true }); field(P, 'تقليل القسط (بتخفيض المبلغ بنفس المدة والنسبة)', Rd, 'installment', 'bool', { def: true }); field(P, 'تقليل المدة (فعّله عند اعتماد نسب المدد الأخرى)', Rd, 'term', 'bool', { def: false });
        const TPc = Wc.term_policy = Wc.term_policy || { fixed: 240, client_change: false }; P.append(el('h4', '', 'مدة الباقة (العقاري)')); // r55
        field(P, 'مدة الباقة الثابتة للعميل (شهر)', TPc, 'fixed', 'num'); field(P, 'السماح للعميل بتغيير المدة (يتطلب نسبة معتمدة لكل بنك ومدة في مصفوفة المنتجات)', TPc, 'client_change', 'bool', { def: false });
      }
      if (k === 'dti') { // r49: «سياسة الاستقطاع العقاري» — SAMA Responsible Lending Principles, ch.4 arts 13–17 (mortgage calculator only)
        const DP = Wc.dti_policy = Wc.dti_policy || { enabled: true, t1_max: 15000, t2_max: 25000, pre: {}, post: {} }; DP.pre = DP.pre || {}; DP.post = DP.post || {};
        { const DPx = Wc.dti_policy = Wc.dti_policy || {}; field(P, 'استبعاد البنوك عند تجاوز الالتزامات غير العقارية حد م15/ب (للدخل الأقل من الفئة الثالثة) — مع مسار الإقفال المشروط', DPx, 'consumer_over_exclude', 'bool', { def: true }); } // r51
        P.append(el('p', 're42-muted', 'المرجع: البنك المركزي السعودي — مبادئ التمويل المسؤول للأفراد، الفصل الرابع (المواد 13–17). الدخل المعتمد قبل التقاعد: الراتب الصافي (الأساسي بعد حسم التقاعد + البدلات الثابتة)، وبعد التقاعد: المعاش التقديري. الفئة الأولى حتى حدها شاملًا، والثانية أكثر منه وأقل من بداية الثالثة.'));
        field(P, 'تفعيل السياسة (عند الإيقاف تُستخدم القاعدة الاحتياطية أسفل الصفحة)', DP, 'enabled', 'bool', { def: true }); field(P, 'المصدر', DP, 'source', 'text');
        field(P, 'حد الفئة الأولى (شامل)', DP, 't1_max', 'num'); field(P, 'بداية الفئة الثالثة', DP, 't2_max', 'num');
        [['pre', 'قبل التقاعد (الراتب)'], ['post', 'بعد التقاعد (المعاش)']].forEach(([key, lab]) => { const Xp = DP[key]; P.append(el('h4', '', lab));
          field(P, 'الفئة الأولى — الحد الإجمالي %', Xp, 't1_pct', 'num'); field(P, 'الفئة الأولى — حد العقاري المدعوم المستوفي للشروط %', Xp, 't1_supported_pct', 'num'); field(P, 'تفعيل حد المدعوم (يتطلب مصدر قاعدة دعم موثقة)', Xp, 't1_supported_enabled', 'bool');
          field(P, 'الفئة الثانية — الحد الإجمالي %', Xp, 't2_pct', 'num'); field(P, 'الفئة الثالثة — الحد المحافظ عند عدم وجود سياسة معتمدة للجهة %', Xp, 't3_fallback_pct', 'num'); });
        field(P, 'مصدر قاعدة الدعم الموثقة (إلزامي لتفعيل حد المدعوم)', DP, 't1_supported_source', 'text');
        P.append(el('h4', '', 'الفئة الثالثة — افتراض اختباري')); field(P, 'نسبة اختبارية % (لا تطبق على العملاء)', DP, 't3_test_pct', 'num'); field(P, 'استخدامها في معاينة وتجربة المالك فقط', DP, 't3_test_in_preview', 'bool');
        P.append(el('p', 're42-muted', 'نسبة كل بنك للفئة الثالثة تُدخل من «إعدادات البنوك» مع مصدر سياسته، ولا تطبق على العميل إلا بعد اعتمادها.'));
        P.append(el('h4', '', 'قيود أخرى (م15)')); field(P, 'حد الالتزامات غير العقارية % (تنبيه للعميل)', DP, 'consumer_pct', 'num');
        P.append(el('h4', '', 'القاعدة الاحتياطية (عند إيقاف السياسة)'));
        const Dt = Wc.dti = Wc.dti || {}; Dt.salary = Dt.salary || {}; Dt.retired = Dt.retired || {};
        P.append(el('h4', '', 'قاعدة الاستقطاع (قبل التقاعد)')); field(P, 'حد الراتب', Dt.salary, 'threshold', 'num'); field(P, 'النسبة تحت الحد %', Dt.salary, 'low', 'num'); field(P, 'النسبة من الحد فأعلى %', Dt.salary, 'high', 'num');
        P.append(el('h4', '', 'قاعدة الاستقطاع (بعد التقاعد / المتقاعد)')); field(P, 'حد الدخل', Dt.retired, 'threshold', 'num'); field(P, 'النسبة تحت الحد %', Dt.retired, 'low', 'num'); field(P, 'النسبة من الحد فأعلى %', Dt.retired, 'high', 'num');
      }
      if (k === 'plans') { // r49: «طريقة الأقساط»
        const INs = Wc.installments = Wc.installments || {};
        field(P, 'نوع القسط الافتراضي في النتائج', Wc, 'default_plan', 'select', { options: [['step', 'متغير'], ['fixed', 'ثابت']], def: 'step' });
        field(P, 'إتاحة القسط المتغير', Wc, 'plan_step_enabled', 'bool', { def: true }); field(P, 'إتاحة القسط الثابت', Wc, 'plan_fixed_enabled', 'bool', { def: true });
        field(P, 'تقييم الأقساط غير المتساوية', INs, 'avg_rule', 'select', { options: [['origination', 'م13/هـ: متوسط الأقساط لا يتجاوز القدرة عند المنح (محافظ)'], ['stage', 'حدود كل مرحلة فقط (يتطلب سياسة جهة موثقة)']], def: 'origination' });
        field(P, 'المتزايد بنفس هامش البنك المعتمد ما لم تُدخل له نسبة مستقلة (فصل التسعير عن التوزيع)', INs, 'same_margin', 'bool', { def: true });
        field(P, 'نسبة محاكاة % للمالك فقط عند غياب أي نسبة (لا تظهر للعميل)', INs, 'sim_rate', 'num');
        P.append(el('p', 're42-muted', 'المتزايد: القسط يتبع القدرة بعد خصم الالتزامات القائمة ويرتفع عند انتهاء كل التزام ويُعاد عند التقاعد. الثابت: قسط واحد طوال المدة = أقل قدرة بين جميع المراحل.'));
      }
      if (k === 'sectors') {
        P.append(el('h4', '', 'القطاعات')); list(P, Wc.sectors = Wc.sectors || [], [{ k: 'label', label: 'الاسم الظاهر', type: 'text' }, { k: 'enabled', label: 'مفعّل', type: 'bool', def: true }, { k: 'retire_age', label: 'سن التقاعد (مدني)', type: 'num' },
          { k: 'calendar', label: 'تقويم التقاعد', type: 'select', options: [['hijri', 'هجري (إلزامي)']] }, { k: 'extend', label: 'يسمح بالتمويل بعد التقاعد', type: 'bool' }], { remove: false });
        P.append(el('p', 're42-muted', 'العسكري يحسب تقاعده من الرتبة (تبويب الرتب). المتقاعد يحسب على المعاش حتى عمر نهاية التمويل.'));
        P.append(el('h4', '', 'الجهات (وزارات وجهات عمل)')); list(P, Wc.entities = Wc.entities || [], [{ k: 'name', label: 'اسم الجهة', type: 'text' }, { k: 'sector', label: 'القطاع', type: 'select', options: SECT() }], { add: () => ({ name: '', sector: 'gov' }), addLabel: 'إضافة جهة' });
      }
      if (k === 'ranks') {
        const M = Wc.military = Wc.military || {}; field(P, 'تقويم سن التقاعد العسكري', M, 'calendar', 'select', { options: [['hijri', 'هجري (إلزامي)']] }); field(P, 'قاسم المعاش بالأشهر (35 سنة = 420)', M, 'pension_divisor_months', 'num'); field(P, 'تقويم عدّ أشهر الخدمة', M, 'service_calendar', 'select', { options: [['hijri', 'هجري (إلزامي)']] });
        field(P, 'المعاش لا يتجاوز الراتب الأساسي', M, 'cap_at_basic', 'bool', { def: true }); field(P, 'التمويل بعد التقاعد مفعّل افتراضيًا للعسكري', M, 'extend_default', 'bool', { def: true });
        field(P, 'المعاش على الأساسي المتوقع عند التقاعد (علاوة سنوية كل 1 محرم حتى آخر درجة، دون ترقيات) — يعمل فقط للرتبة التي أُدخل سلمها ومصدره', M, 'expected_basic', 'bool', { def: true });
        P.append(el('p', 're42-muted', 'المصدر: نظام التقاعد العسكري — المادة 8 (جزء من 35) والمادة 11 (سن الإحالة حسب الرتبة).'));
        list(P, M.ranks = M.ranks || [], [{ k: 'name', label: 'الرتبة', type: 'text' }, { k: 'group', label: 'الفئة', type: 'select', options: [['nco', 'أفراد'], ['officer', 'ضباط']] }, { k: 'age', label: 'سن التقاعد', type: 'num' }, { k: 'pilot_age', label: 'سن الطيارين', type: 'num' },
          { k: 'scale_first', label: 'أساسي الدرجة الأولى (السلم الرسمي)', type: 'num' }, { k: 'scale_step', label: 'العلاوة السنوية', type: 'num' }, { k: 'scale_grades', label: 'عدد الدرجات', type: 'num' },
          { k: 'scale_source', label: 'مصدر السلم الرسمي (إلزامي لتفعيله)', type: 'text' }, { k: 'scale_effective', label: 'تاريخ سريان السلم', type: 'text' }],
          { add: () => ({ key: 'r' + Date.now().toString(36), name: '', group: 'nco', age: null }), addLabel: 'إضافة رتبة' });
      }
      if (k === 'scale') { // r48b: «سلم الرواتب العسكرية» — mortgage calculator only
        const M = Wc.military = Wc.military || {}; const SS = M.salary_scale = M.salary_scale || { enabled: true, status: 'pending', ranks: [] }; SS.ranks = SS.ranks || [];
        P.append(el('h4', '', 'سلم الرواتب العسكرية — لتقدير الراتب الأساسي عند التقاعد في الحاسبة العقارية فقط'));
        field(P, 'استخدام السلم في الحساب', SS, 'enabled', 'bool', { def: true }); field(P, 'اسم السلم', SS, 'name', 'text'); field(P, 'تاريخ الإصدار', SS, 'issued', 'text');
        field(P, 'المصدر (إلزامي لتفعيله)', SS, 'source', 'textarea', { rows: 2 });
        field(P, 'حالة التوثيق', SS, 'status', 'select', { options: [['owner_approved', 'معتمد من المالك'], ['pending', 'قيد التحقق الرسمي'], ['verified', 'موثق رسميًا وساري']], def: 'pending' });
        field(P, 'ملاحظات', SS, 'note', 'textarea', { rows: 3 });
        P.append(el('p', 're42-muted', 'لكل رتبة: الراتب الأساسي لكل درجة بالترتيب من الدرجة 1، مفصولة بفواصل. آخر قيمة هي سقف الرتبة ولا تُضاف بعدها علاوات. الحاسبة تضيف علاوة دورية واحدة (الانتقال للدرجة التالية) كل 1 محرم حتى تاريخ الإحالة، دون افتراض ترقية. التعديل والاستبدال يُحفظان كنسخة جديدة قابلة للتراجع.'));
        list(P, SS.ranks, [{ k: 'key', label: 'الرتبة', type: 'select', options: (M.ranks || []).map(r => [r.key, r.name]) }, { k: 'values', label: 'قيم الدرجات (1 ← الأخيرة)', type: 'csv' }, { k: 'increment', label: 'العلاوة الدورية', type: 'text' }],
          { extra: (tools, it) => { const v = (it.values || []).map(x => Number(digits(String(x)))); const ok = v.length && v.every((x, i) => x > 0 && (i === 0 || x > v[i - 1]));
              tools.append(el('small', ok ? 're42-muted' : 're42-err', ok ? v.length + ' درجة — السقف ' + v[v.length - 1].toLocaleString('en-US') : 'قيم غير صالحة (يجب أن تتزايد)')); },
            add: () => ({ key: ((M.ranks || [])[0] || {}).key || '', values: [], increment: '' }), addLabel: 'إضافة رتبة للسلم' });
      }
      if (k === 'support') {
        const Sp = Wc.support = Wc.support || {}; P.append(el('h4', '', 'الدعم السكني')); P.append(el('p', 're42-muted', 'الدعم المقدم هو الافتراضي عند اختيار «مدعوم».'));
        field(P, 'مبلغ الدعم المقدم (يضاف لقيمة العقار التقديرية)', Sp, 'upfront_amount', 'num'); field(P, 'تفعيل الدعم الشهري', Sp, 'monthly_enabled', 'bool'); field(P, 'مبلغ الدعم الشهري', Sp, 'monthly_amount', 'num'); field(P, 'عدد أشهر الدعم الشهري (0 = كامل المدة)', Sp, 'monthly_months', 'num');
        P.append(el('p', 're42-muted', 'اعتزاز طبقة مستقلة تُدار من تبويب «اعتزاز». مصفوفة الدعم وخياراته في تبويب «مصفوفة المنتجات والدعم».'));
        P.append(el('h4', '', 'المنتجات العقارية')); P.append(el('p', 're42-muted', 'المفعّل يظهر للعميل بالأخضر ويكمل الحسبة. غير المفعّل يظهر باهتًا وعند الضغط عليه: «هذه الخدمة غير مشمولة باشتراكك الحالي». المخفي لا يظهر.'));
        list(P, Wc.properties = Wc.properties || [], [{ k: 'label', label: 'الاسم', type: 'text' }, { k: 'enabled', label: 'مفعّل', type: 'bool' }, { k: 'hidden', label: 'مخفي عن العميل', type: 'bool' }], { remove: false, add: () => ({ key: 'p' + Date.now().toString(36), label: 'منتج جديد', enabled: false }), addLabel: 'إضافة منتج' });
        P.append(el('h4', '', 'بنك الراتب')); Wc.salary_other = Wc.salary_other || {}; field(P, 'إظهار «بنك آخر»', Wc.salary_other, 'enabled', 'bool'); field(P, 'نسبة مخصصة لـ«بنك آخر» (اختياري)', Wc.salary_other, 'rate', 'num');
      }
      if (k === 'matrix') { // r50
        readyPolicyTab(P);
        P.append(el('p', 're42-note', 'كل صف يسعّر بنكًا لمنتج ودعم ونوع قسط ومدة محددة (مع القطاع/الجهة وفئة الراتب والعمر والحدود). الصف المطابق يُستخدم أولًا، وإن لم يوجد صف مطابق تُستخدم نسب البنك الأساسية كما هي. لا تُستخدم نسبة منتج أو بنك آخر تلقائيًا. نسب الصفوف الحالية هي نسب المالك المرجعية (240 شهرًا، ثابت، دعم مقدم) للمحاكاة وليست عروضًا مصرفية مؤكدة لكل نوع.'));
        const BK = (Wc.banks || []).map(b => [b.id, b.name]); const PRP = [['any', 'أي منتج']].concat((Wc.properties || []).map(p => [p.key, p.label])); const SC = [['any', 'أي قطاع']].concat(SECT());
        list(P, Wc.product_matrix = Wc.product_matrix || [], [{ k: 'bank', label: 'البنك', type: 'select', options: BK }, { k: 'sector', label: 'القطاع', type: 'select', options: SC, def: 'any' }, { k: 'entity', label: 'الجهة (فارغ = الكل)', type: 'text' }, { k: 'property', label: 'المنتج', type: 'select', options: PRP, def: 'any' },
          { k: 'support', label: 'الدعم', type: 'select', options: SUP, def: 'any' }, { k: 'plan', label: 'القسط', type: 'select', options: PLANS, def: 'any' }, { k: 'term_min', label: 'أقل مدة', type: 'num' }, { k: 'term_max', label: 'أعلى مدة', type: 'num' }, { k: 'rate', label: 'النسبة %', type: 'num' },
          { k: 'min_salary', label: 'راتب من', type: 'num' }, { k: 'max_salary', label: 'راتب إلى', type: 'num' }, { k: 'max_age_end', label: 'أقصى عمر عند النهاية', type: 'num' }, { k: 'min_amount', label: 'أقل تمويل', type: 'num' }, { k: 'max_amount', label: 'أعلى تمويل', type: 'num' }, { k: 'conditions', label: 'الشروط/المصدر', type: 'text' }, { k: 'active', label: 'مفعّل', type: 'bool', def: true }],
          { add: () => ({ id: 'mx' + Date.now().toString(36), bank: (BK[0] || [''])[0], sector: 'any', entity: '', property: 'ready', support: 'upfront', plan: 'fixed', term_min: 240, term_max: 240, active: false }), addLabel: 'إضافة صف للمصفوفة' });
        P.append(el('h4', '', 'نطاق كل مصرف')); P.append(el('p', 're42-muted', 'فارغ = بدون قيد. القيود تستبعد البنك من الحالات غير المشمولة ولا تغيّر نسبه.'));
        (Wc.banks || []).filter(b => !b.test).forEach(b => { const bx = el('div', 're42-row'); bx.append(el('b', '', b.name)); P.append(bx);
          list(bx, [b], [{ k: 'properties', label: 'المنتجات المفعّلة', type: 'multi', options: (Wc.properties || []).map(p => [p.key, p.label]) }, { k: 'supports', label: 'الدعم', type: 'multi', options: SUP.filter(x => x[0] !== 'any' && x[0] !== 'etizaz') }, { k: 'sup_etizaz', label: 'يدعم اعتزاز', type: 'bool', def: true }, { k: 'sup_upfront', label: 'يدعم الدعم السكني المقدم', type: 'bool', def: true }, { k: 'sup_monthly', label: 'يدعم الدعم السكني الشهري', type: 'bool', def: true }, { k: 'entities', label: 'جهات العمل (فارغ = الكل)', type: 'csv' }, { k: 'min_salary', label: 'أقل راتب', type: 'num' }], { remove: false, reorder: false }); });
        P.append(el('h4', '', 'خيارات الدعم السكني')); P.append(el('p', 're42-muted', 'الدعم المقدم مفعّل. الدعم الشهري موجود ومعطّل للعملاء (يتطلب أيضًا تفعيله في «الدعم والعقارات»). الدعم العيني والبرامج الأخرى خيارات مستقبلية لا تظهر للعميل حتى تُعتمد نسبها وشروطها.'));
        list(P, Wc.support_options = Wc.support_options || [], [{ k: 'label', label: 'الخيار', type: 'text' }, { k: 'enabled', label: 'مفعّل للعملاء', type: 'bool' }, { k: 'note', label: 'ملاحظة', type: 'text' }], { remove: false, reorder: false });
        const MX = Wc.support_matrix = Wc.support_matrix || {}; P.append(el('h4', '', 'مرجع مصفوفة الدعم (غير مفعّل افتراضيًا)')); P.append(el('p', 're42-muted', MX.source || ''));
        field(P, 'استخدام باقات الدعم المقدم حسب الدخل (غير مفعّل = مبلغ الدعم المقدم في «الدعم والعقارات»)', MX, 'use_packages', 'bool');
        list(P, MX.packages = MX.packages || [], [{ k: 'from', label: 'الدخل من', type: 'num' }, { k: 'to', label: 'إلى (فارغ = فأعلى)', type: 'num' }, { k: 'amount', label: 'مبلغ الباقة', type: 'num' }], { add: () => ({ from: 0, to: null, amount: 0 }), addLabel: 'إضافة فئة' });
        field(P, 'استخدام الدعم الشهري حسب الدخل (يتطلب تفعيل الدعم الشهري)', MX, 'use_monthly', 'bool');
        list(P, MX.monthly = MX.monthly || [], [{ k: 'from', label: 'الدخل من', type: 'num' }, { k: 'to', label: 'إلى (فارغ = فأعلى)', type: 'num' }, { k: 'amount', label: 'الدعم الشهري', type: 'num' }, { k: 'months', label: 'الأشهر', type: 'num' }], { add: () => ({ from: 0, to: null, amount: 0, months: 240 }), addLabel: 'إضافة فئة' });
      }
      if (k === 'etizaz') { // r50
        const Z = Wc.etizaz = Wc.etizaz || {}; Z.combine = Z.combine || {};
        P.append(el('p', 're42-note', 'اعتزاز قرض حسن مستقل للدفعة المقدمة، لا يُخلط بالدعم السكني ولا بأصل التمويل البنكي. يظهر سؤاله فقط عند اجتماع: القطاع المسموح + «مدعوم سكنيًا» + الجهة المسموحة (الافتراضي: عسكري / وزارة الدفاع). اختيار «نعم» لا يُعد إثبات أهلية. القيم محاكاة قابلة للتعديل وليست قسطًا مصرفيًا موحدًا مؤكدًا.'));
        field(P, 'تفعيل حساب اعتزاز', Z, 'enabled', 'bool'); field(P, 'مبلغ القرض الحسن (ريال)', Z, 'amount', 'num'); field(P, 'فترة السماح (شهر)', Z, 'grace_months', 'num'); field(P, 'مدة السداد (شهر)', Z, 'months', 'num');
        field(P, 'الأشهر المنقضية من قرض اعتزاز عند بدء العقاري (0 = يبدآن معًا)', Z, 'start_offset', 'num'); field(P, 'يتطلب أن يكون مدعومًا سكنيًا', Z, 'require_supported', 'bool', { def: true });
        list(P, [Z], [{ k: 'sectors', label: 'القطاعات المسموحة', type: 'multi', options: SECT() }, { k: 'entities', label: 'الجهات المسموحة', type: 'csv' }, { k: 'banks', label: 'البنوك التي تسمح به (فارغ = الكل)', type: 'multi', options: (Wc.banks || []).filter(b => !b.test).map(b => [b.id, b.name]) }, { k: 'properties', label: 'المنتجات (فارغ = الكل)', type: 'multi', options: (Wc.properties || []).map(p => [p.key, p.label]) }], { remove: false, reorder: false });
        P.append(el('h4', '', 'مصفوفة توافق الجمع')); field(P, 'يُجمع مع الدعم المقدم', Z.combine, 'upfront', 'bool'); field(P, 'يُجمع مع الدعم الشهري', Z.combine, 'monthly', 'bool');
        P.append(el('p', 're42-muted', 'لا تفعّل الجمع إلا بعد التحقق من سياسة الجهة المختصة. عند عدم الجمع يظهر كل مبلغ في خانته مع توضيح أنه غير مجموع.'));
        field(P, 'المصدر/الملاحظة', Z, 'source', 'textarea', { rows: 2 }); const Tx = Wc.texts = Wc.texts || {}; field(P, 'تنويه اعتزاز للعميل', Tx, 'etizaz_note', 'textarea', { rows: 2 });
        const e0 = (Z.entities || [])[0] || 'وزارة الدفاع'; const ex = E().etizazPlan({ etizaz: true, sector: (Z.sectors || [])[0] || 'military', supported: true, mil_entity: e0, entity: e0 }, Object.assign({}, Wc, { etizaz: Object.assign({}, Z, { enabled: true }) }));
        if (ex) P.append(el('p', 're42-capline', 'مثال: القسط ' + fmt2(ex.inst) + ' ريال (الأخير ' + fmt2(ex.last) + ') — السداد من الشهر ' + Math.max(1, ex.firstPay) + ' إلى ' + ex.lastPay));
      }
      if (k === 'fees') { // r50
        const G = Wc.mortgage_fees = Wc.mortgage_fees || {}; P.append(el('p', 're42-note', 'الرسوم الإدارية عند منح التمويل العقاري: الأقل من النسبة أو السقف، قبل ضريبة القيمة المضافة عند انطباقها. لا تُحسب رسوم على قرض اعتزاز، ولا تتكرر التكاليف: رسوم التقييم تُحسب ضمن السقف نفسه.'));
        field(P, 'تطبيق قاعدة الرسوم العقارية', G, 'enabled', 'bool', { def: true }); field(P, 'النسبة القصوى %', G, 'pct', 'num'); field(P, 'السقف قبل الضريبة (ريال)', G, 'cap', 'num'); field(P, 'ضريبة القيمة المضافة %', G, 'vat_pct', 'num'); field(P, 'المصدر', G, 'source', 'textarea', { rows: 2 });
        const exb = el('div', 're42-capbox'); [200000, 500000].forEach(a => { const f = E().feeCalc(a, {}, Wc); exb.append(el('div', 're42-st', fmt(a) + ' ريال ← رسوم ' + fmt2(f.fee) + ' + ضريبة ' + fmt2(f.vat) + ' = ' + fmt2(f.total) + ' ريال')); }); P.append(exb);
        P.append(el('h4', '', 'رسوم كل بنك')); (Wc.banks || []).filter(b => !b.test).forEach(b => { b.fees = b.fees || {}; const r = el('div', 're42-row'); r.append(el('b', '', b.name));
          field(r, 'النوع', b.fees, 'mode', 'select', { options: [['standard', 'وفق القاعدة'], ['lower', 'رسم أقل'], ['exempt', 'إعفاء']], def: 'standard' }); field(r, 'نسبة أقل %', b.fees, 'lower_pct', 'num'); field(r, 'سقف أقل (ريال)', b.fees, 'lower_cap', 'num'); field(r, 'منها رسوم تقييم (ضمن السقف)', b.fees, 'valuation', 'num'); P.append(r); });
      }
      if (k === 'design') { // r50
        const DZ = Wc.card_design = Object.assign({}, DESIGN_DEF, Wc.card_design || {}); P.append(el('p', 're42-note', 'ما يظهر في صورة النتيجة المشتركة. البيانات الشخصية مخفية افتراضيًا. المعاينة تستخدم الإعدادات الحالية (حتى غير المحفوظة) وحالة تجريبية دون استهلاك أي كود.'));
        [['name', 'الاسم'], ['rank', 'الرتبة'], ['employer', 'جهة العمل'], ['birth', 'تاريخ الميلاد'], ['appoint', 'تاريخ التعيين'], ['salary', 'الراتب'], ['retirement', 'التقاعد والمعاش'], ['salary_bank', 'بنك الراتب'], ['bank_name', 'اسم البنك'], ['rates', 'النسب'], ['contact', 'التواصل (الموقع)'], ['qr', 'رمز QR للموقع']].forEach(([kk, l]) => field(P, 'إظهار ' + l, DZ, kk, 'bool'));
        const row = el('div', 're42-actions'); btn(row, 'معاينة حقيقية للصورة', async () => { try { const c = clone(Wc); c.banks = (c.banks || []).filter(b => !b.test && b.approved && b.active !== false && b.included !== false); imgSheet(await drawResult(sampleCase(c)), 'معاينة صورة النتيجة'); } catch (e) { toast('تعذر المعاينة: ' + e.message, true); } }, 're42-go'); P.append(row);
      }
      if (k === 'theme') { // r51: mortgage package colours only, live preview before saving
        const TH = Wc.theme = Object.assign({}, THEME_DEF, Wc.theme || {}); P.append(el('p', 're42-note', 'ألوان وخلفية الباقة العقارية فقط (المحادثة والنتائج). القيم الافتراضية مأخوذة من نتائج تحويل المديونية الحالية دون تعديلها. المعاينة تتحدث فورًا قبل الحفظ.'));
        const pv = el('div', 're42-thbox'); const draw = () => { applyTheme(pv, TH); pv.innerHTML = '';
          const ch = el('div', 're42-choices'); btn(ch, 'رقيب', null, 're42-chip'); btn(ch, 'عريف', null, 're42-chip'); btn(ch, 'وحدة جاهزة من السوق', null, 're42-chip ok'); const fr = el('div', 're42-actions'); btn(fr, 'التالي', null, 're42-go'); btn(fr, 'لا يوجد', null, 're42-skip'); btn(fr, 'ما أعرف', null, 're42-skip');
          const cd = el('div', 're42-bank top1'); const rk = el('div', 're42-rk'); rk.append(el('span', 're42-rkl', 'الترشيح الأول')); cd.append(rk); const h = el('div', 're42-bh'); const nm = el('div', 're42-bn'); nm.append(el('b', '', 'اسم البنك')); const rt = el('div', 're42-rate'); rt.append(el('b', '', '4.25%'), el('small', '', 'هامش الربح السنوي')); h.append(el('span', 're42-logo'), nm, rt); cd.append(h);
          const a = el('div', 're42-amt'); a.append(el('small', '', 'مبلغ التمويل العقاري من البنك'), el('b', '', '850,000 ريال')); cd.append(a); pv.append(el('div', 're42-msg bot', 'وش رتبتك العسكرية يا نايف؟'), ch, fr, cd); };
        [['navy', 'اللون الأساسي (العناوين والأزرار الرئيسية)'], ['blue', 'لون المبالغ'], ['green', 'لون التأكيد والمنتج المتاح'], ['bg', 'خلفية المحادثة'], ['card', 'خلفية البطاقات'], ['text', 'لون النص'], ['chip_bg', 'خلفية الاختيارات'], ['chip_text', 'نص الاختيارات']].forEach(([kk, l]) => { const row = el('label', 're42-f'); const i = el('input'); i.type = 'color'; i.value = okCol(TH[kk]) ? TH[kk] : THEME_DEF[kk]; i.oninput = () => { TH[kk] = i.value; mark(); draw(); }; row.append(el('span', '', l), i); P.append(row); });
        btn(P, 'استعادة الألوان الافتراضية', () => { Object.assign(TH, THEME_DEF); mark(); show('theme'); }, 're42-link'); P.append(el('h4', '', 'معاينة قبل الحفظ'), pv); draw();
        btn(P, 'معاينة المحادثة بهذه الألوان', () => { const c = clone(Wc); c.banks = (c.banks || []).filter(b => !b.test && b.approved && b.active !== false && b.included !== false); openBot({ mode: 'owner', trial: false, cfg: c, preview: 'معاينة الألوان' }); }, 're42-go');
      }
      if (k === 'follow') { // r51: future service — disabled by default; never deducted from the financing or the support; independent of other packages' contracts/fees
        const F = Wc.follow_fee = Object.assign({ enabled: false, mode: 'pct', pct: 2.5, fixed: 0, base: 'amount_plus_support', terms: '' }, Wc.follow_fee || {});
        P.append(el('p', 're42-note', 'أتعاب متابعة إجراءات التمويل العقاري — معطّلة افتراضيًا. عند التفعيل تظهر للعميل كبند مستقل فقط بعد موافقته على الشروط، ولا تُخصم تلقائيًا من التمويل أو الدعم. قرض اعتزاز لا يدخل في أساس الاحتساب، ولا يُحتسب أي مبلغ مرتين. لا علاقة لها بعقود وأتعاب الباقات الأخرى.'));
        field(P, 'تفعيل أتعاب المتابعة للعملاء', F, 'enabled', 'bool'); field(P, 'طريقة الاحتساب', F, 'mode', 'select', { options: [['pct', 'نسبة مئوية'], ['fixed', 'مبلغ مقطوع']], def: 'pct', re: true });
        field(P, 'النسبة % (مثل 2.5 أو 1.5 أو 1)', F, 'pct', 'num'); field(P, 'المبلغ المقطوع (ريال)', F, 'fixed', 'num');
        field(P, 'أساس النسبة', F, 'base', 'select', { options: [['amount_plus_support', 'التمويل البنكي + الدعم السكني المقدم (دون اعتزاز)'], ['bank_amount', 'مبلغ التمويل البنكي فقط']], def: 'amount_plus_support', re: true });
        field(P, 'شروط الخدمة (تظهر للعميل قبل الموافقة)', F, 'terms', 'textarea', { rows: 4 });
        const b0 = 800000, s0 = 150000, z0 = 160000; const base = F.base === 'bank_amount' ? b0 : b0 + s0; const ex = el('div', 're42-capbox');
        ex.append(el('div', 're42-st', 'مثال: تمويل ' + fmt(b0) + ' + دعم ' + fmt(s0) + ' + اعتزاز ' + fmt(z0) + ' (مستثنى) ← الأتعاب ' + fmt2(F.mode === 'fixed' ? Number(F.fixed) || 0 : Math.round(base * Number(F.pct == null || F.pct === '' ? 2.5 : F.pct)) / 100) + ' ريال')); P.append(ex);
        const O = Wc.follow_offer = Object.assign({}, FO_DEF, Wc.follow_offer || {}); // r73: independent discount offer shown after the result (does not change any previous request or contract)
        P.append(el('b', 're66-h', 'عرض خصم أتعاب المتابعة بعد النتيجة'), el('p', 're42-note', 'يظهر بعد نتيجة الحسبة الأولى والحسبة الأخيرة فقط، ولا يتكرر تلقائيًا بعد «ليس الآن»، ويبقى زر «أرغب بالمتابعة» في خيارات النتيجة. الخصم على أتعاب المتابعة فقط ولا يغيّر نسبة أرباح جهة التمويل، ولا يطبق بأثر رجعي. الأساس = مبلغ التمويل + الدعم المقدم (إن وجد وغير مضمن في التمويل)، دون الدعم الشهري أو اعتزاز.'));
        field(P, 'تفعيل عرض خصم المتابعة', O, 'enabled', 'bool'); field(P, 'نسبة أتعاب المتابعة الأصلية %', O, 'pct', 'num'); field(P, 'الخصم (نقطة مئوية)', O, 'disc', 'num'); field(P, 'رقم واتساب استقبال طلبات المتابعة', O, 'wa', 'text');
        field(P, 'نص مؤشر التحقق', O, 'checking', 'text'); field(P, 'عنوان البطاقة ({name} = اسم العميل)', O, 'title', 'text'); field(P, 'سطر الخصم ({disc} = الخصم)', O, 'sub', 'text'); field(P, 'نص البطاقة', O, 'body', 'textarea', { rows: 3 }); field(P, 'العبارة الختامية', O, 'slogan', 'text');
        field(P, 'توضيح الرسوم والضرائب الإضافية (يظهر قبل التأكيد)', O, 'tax_note', 'textarea', { rows: 3 }); field(P, 'بداية رسالة واتساب ({name} {bank})', O, 'msg_intro', 'textarea', { rows: 3 }); field(P, 'الفقرة الختامية في نهاية الرسالة', O, 'msg_ack', 'textarea', { rows: 7 });
        { const ob = 500000, os = 100000, P0 = Number(O.pct) || 0, Z0 = Math.min(P0, Number(O.disc) || 0), base0 = ob + os, o0 = Math.round(base0 * P0) / 100, d0 = Math.round(base0 * Z0) / 100; const ex2 = el('div', 're42-capbox'); ex2.append(el('div', 're42-st', 'مثال: تمويل ' + fmt(ob) + ' + دعم مقدم ' + fmt(os) + ' = أساس ' + fmt(base0) + ' ← الأصلية ' + fmt2(o0) + ' − الخصم ' + fmt2(d0) + ' = ' + fmt2(o0 - d0) + ' ريال')); P.append(ex2); }
        renderOwnerBenefits701(P, O, list); // HQ701-OWNER-BENEFITS-CALL
      }
      if (k === 'launch') { // r50: limited launch — server-side counter (successful calculations only), no sale opened, no codes generated
        P.append(el('p', 're42-note', 'الإطلاق المحدود يفتح البوت العقاري لأصحاب أكواد الباقة العقارية الأساسية والتجديد فقط، حتى الحد المحدد. يُحتسب المستخدم عند أول حسبة ناجحة فقط (المحاولات الفاشلة لا تُحتسب). البيع العام وحالة المتجر والأكواد والمخزون لا تتغير.'));
        const box = el('div'); P.append(box);
        const act = async (a, dd) => { try { await launchCall(a, dd); toast('تم الحفظ'); pubCache = null; await load(); } catch (e) { toast('لم يتم: ' + e.message, true); } };
        const load = async () => { box.innerHTML = ''; let L; try { L = await launchCall('get'); } catch (e) { box.append(el('p', 're42-err', 'تعذر التحميل: ' + e.message)); return; }
          const sts = el('div', 're42-status'); const pill = (t, ok) => sts.append(el('span', 're42-pill ' + (ok ? 'ok' : 'off'), t));
          pill(L.enabled ? 'الإطلاق المحدود مفعّل' : 'الإطلاق المحدود متوقف', L.enabled); pill(!L.accept_new ? 'لا يقبل مستخدمين جددًا' : L.count >= L.limit ? 'اكتمل العدد' : 'يقبل مستخدمين جددًا', L.enabled && L.accept_new && L.count < L.limit); pill('المستخدمون: ' + L.count + ' من ' + L.limit, true); box.append(sts);
          const row = el('div', 're42-actions');
          btn(row, L.enabled ? 'إيقاف الإطلاق المحدود' : 'تفعيل الإطلاق المحدود', () => { if (!L.enabled && !confirm('سيُفتح البوت العقاري لأصحاب أكواد الباقة العقارية فقط حتى ' + L.limit + ' مستخدمًا. البيع العام والمتجر لا يتغيران. متأكد؟')) return; act('set', { enabled: !L.enabled }); }, L.enabled ? 'danger' : 're42-go');
          btn(row, L.accept_new ? 'إيقاف قبول مستخدمين جدد' : 'استئناف قبول مستخدمين جدد', () => act('set', { accept_new: !L.accept_new })); box.append(row);
          const lf = el('form', 're42-input'); const li = el('input'); li.inputMode = 'numeric'; li.value = String(L.limit); const lb = btn(null, 'حفظ الحد', null, 're42-go'); lb.type = 'submit'; lf.append(el('span', '', 'الحد الأقصى للمستخدمين'), li, lb);
          lf.onsubmit = ev => { ev.preventDefault(); const n = Number(digits(li.value)); if (!(Number.isInteger(n) && n >= 1 && n <= 1000)) { toast('الحد بين 1 و1000', true); return; } act('set', { limit: n }); }; box.append(lf);
          box.append(el('h4', '', 'المستخدمون المقبولون')); if (!(L.users || []).length) box.append(el('p', 're42-muted', 'لا يوجد بعد.'));
          (L.users || []).forEach((u, i) => box.append(kv((i + 1) + '. ' + u.code + (u.stock === 'renewal' ? ' (تجديد)' : ''), new Date(u.first_at).toLocaleString('ar-SA-u-nu-latn'))));
          if ((L.log || []).length) { box.append(el('h4', '', 'سجل التغييرات')); L.log.slice(0, 10).forEach(g => box.append(el('div', 're42-muted', new Date(g.at).toLocaleString('ar-SA-u-nu-latn') + ' — ' + JSON.stringify(g.change)))); } };
        load();
      }
      if (k === 'questions') {
        P.append(el('h4', '', 'ترتيب الأسئلة ونصوصها')); P.append(el('p', 're42-muted', 'استخدم {name} لاسم العميل. أسئلة الرتبة والجهة العسكرية والتعيين والراتب الأساسي تظهر للعسكري فقط.'));
        list(P, Wc.questions = Wc.questions || [], [{ k: 'text', label: 'السؤال', type: 'text' }, { k: 'enabled', label: 'مفعّل', type: 'bool', def: true }], { remove: false });
        P.append(el('h4', '', 'النصوص والنتائج')); const Tx = Wc.texts = Wc.texts || {};
        [['greeting', 'الترحيب'], ['duration_title', 'عنوان بطاقة المدة'], ['extend_label', 'خيار التمويل بعد التقاعد'], ['reduce_label', 'شريط تقليل المدة'], ['approve_label', 'زر اعتماد المدة'], ['results_title', 'عنوان النتائج'],
          ['rank_amount', 'وصف الترتيب (أعلى مبلغ)'], ['entity_offer_cta', 'زر عروض الجهات'], ['fixed_offer_cta', 'زر عرض القسط الثابت'], ['back_prev', 'زر الرجوع للحسبة السابقة'], ['no_banks', 'رسالة عدم وجود بنك مؤهل'], ['step_unavailable', 'رسالة عدم إتاحة القسط المتغير'], ['term_reduce_unavailable', 'رسالة عدم إتاحة تقليل المدة'], ['term_fixed_msg', 'رسالة تثبيت مدة الباقة'], ['close_warn', 'تحذير الالتزامات المرتفعة (إقفال العقود)'], ['total_with_support', 'عنوان الإجمالي مع الدعم'],
          ['pension_note', 'تنويه المعاش'], ['disclaimer', 'التنويه المبدئي'], ['share_intro', 'مقدمة المشاركة'], ['trial_note', 'تنويه وضع التجربة'], ['product_unavailable', 'تنويه المنتج غير المتاح'], ['consumer_over_warn', 'تحذير تجاوز الالتزامات'], ['follow_cta', 'زر خدمة المتابعة']].forEach(([key, l]) => field(P, l, Tx, key, key.length > 12 || ['disclaimer', 'pension_note'].includes(key) ? 'textarea' : 'text', { rows: 2 }));
      }
      if (k === 'transfer') { // r54
        const TR = Wc.transfer = Object.assign({ enabled: true, ranking: 'amount', default_plan: 'fixed', exclude_current: true, rate_fallback: 'mortgage', show_extra: true, personal_new: true, personal_new_add: 1, personal_max_months: 60, personal_new_min: 10000, banks: {} }, Wc.transfer || {});
        TR.banks = TR.banks || {}; const SR = TR.support_remain = Object.assign({ client_enabled: false, total_mode: 'fixed', total_est: 200000, base_cap: 500000, allow_extend: false, source: '' }, TR.support_remain || {});
        P.append(el('p', 're42-note', 'منتج مستقل يستخدم نفس محرك العقاري (الاستقطاع حسب الدخل والدعم والالتزامات، والمراحل والتقاعد). مبلغ التمويل = مبلغ السداد المبكر فقط، وأي قدرة إضافية تظهر منفصلة. يُرشَّح فقط البنك المفعّل له «يستقبل تحويل العقاري».'));
        field(P, 'تفعيل المنتج', TR, 'enabled', 'bool', { def: true });
        field(P, 'ترتيب الترشيحات', TR, 'ranking', 'select', { options: [['amount', 'أعلى مبلغ تمويل متاح'], ['installment', 'أقل قسط'], ['profit', 'أقل أرباح'], ['rate', 'أقل نسبة']], def: 'amount' });
        field(P, 'نوع القسط الافتراضي', TR, 'default_plan', 'select', { options: [['fixed', 'ثابت'], ['step', 'متزايد']], def: 'fixed' });
        field(P, 'استبعاد البنك الحالي للعميل', TR, 'exclude_current', 'bool', { def: true });
        field(P, 'عند عدم وجود نسبة تحويل خاصة', TR, 'rate_fallback', 'select', { options: [['mortgage', 'استخدم نسبة العقاري المعتمدة للبنك (مع تنويه)'], ['none', 'لا ترشح البنك']], def: 'mortgage' });
        field(P, 'إظهار الكاش الإضافي المتاح (منفصلًا)', TR, 'show_extra', 'bool', { def: true });
        P.append(el('h4', '', 'التمويل الشخصي (مستقل عن العقاري)'));
        field(P, 'عرض خيار تمويل شخصي جديد', TR, 'personal_new', 'bool', { def: true }); field(P, 'إضافة على نسبة تحويل الشخصي للشخصي الجديد (نقطة مئوية)', TR, 'personal_new_add', 'num');
        field(P, 'أقصى مدة للشخصي بالأشهر (حتى 60)', TR, 'personal_max_months', 'num'); field(P, 'أدنى مبلغ لخيار الشخصي الجديد', TR, 'personal_new_min', 'num'); field(P, 'حد الاستقطاع الشخصي % (فارغ = حد الالتزامات الاستهلاكية)', TR, 'personal_dti_pct', 'num');
        P.append(el('h4', '', 'البنوك'));
        (Wc.banks || []).filter(b => !b.test).forEach(b => { const TB = TR.banks[b.id] = Object.assign({}, TR.banks[b.id] || {}); const box = el('div', 're42-row'); box.append(el('b', '', b.name + (TB.assumed ? ' (مفعّل مبدئيًا — راجعه)' : '')));
          field(box, 'يستقبل تحويل العقاري', TB, 'enabled', 'bool'); field(box, 'نسبة التحويل % (فارغ = نسبة العقاري)', TB, 'rate', 'num'); field(box, 'شراء الشخصي متاح', TB, 'personal', 'bool', { def: true });
          field(box, 'نسبة شراء الشخصي % (فارغ = نسبة تحويل الشخصي المعتمدة)', TB, 'personal_rate', 'num'); field(box, 'نسبة الشخصي الجديد % (فارغ = افتراضية)', TB, 'personal_new_rate', 'num'); P.append(box); });
        P.append(el('h4', '', 'محرك الدعم الشهري المتبقي (محاكاة داخلية)'));
        P.append(el('p', 're42-warn', 'محاكاة غير معتمدة من صندوق التنمية العقارية وليست ضمانًا لاستمرار الدعم. تبقى معطلة للعملاء حتى تعتمد المصدر والمعادلة.'));
        field(P, 'إتاحة احتساب استمرار الدعم للعملاء', SR, 'client_enabled', 'bool');
        field(P, 'طريقة الإجمالي التقديري', SR, 'total_mode', 'select', { options: [['fixed', 'مبلغ يحدده المالك'], ['schedule', 'الدعم الشهري × (المصروف + المتبقي)']], def: 'fixed' });
        field(P, 'إجمالي الدعم التقديري (ريال)', SR, 'total_est', 'num'); field(P, 'سقف مبلغ التمويل لأساس الدعم (ريال)', SR, 'base_cap', 'num');
        field(P, 'السماح بتجاوز مدة العقد السابق', SR, 'allow_extend', 'bool'); field(P, 'مرجع اعتماد التجاوز (إلزامي ليعمل التجاوز)', SR, 'source', 'text');
        P.append(el('p', 're42-muted', 'المعادلة: المتبقي = الإجمالي التقديري − (الدعم الشهري × الأشهر المصروفة)، يوزع على الأشهر المؤهلة الجديدة (لا تتجاوز المدة المتبقية)، وبحد أقصى أرباح أول ' + fmt(Number(SR.base_cap) || 500000) + ' ريال من التمويل. مثال: 200,000 − (2,000 × 24) = 152,000 ريال.'));
        P.append(el('h4', '', 'رقم الجوال (مستقبلي — معطل)')); const PH = Wc.phone = Object.assign({ enabled: false, show: false, archive: false }, Wc.phone || {});
        field(P, 'طلب رقم الجوال (اختياري للعميل)', PH, 'enabled', 'bool'); field(P, 'إظهاره في صورة النتيجة', PH, 'show', 'bool'); field(P, 'حفظه في الأرشيف', PH, 'archive', 'bool');
        P.append(el('h4', '', 'عام')); field(P, 'عرض جميع البنوك المؤهلة كبطاقات (العقاري والتحويل)', Wc, 'results_show_all', 'bool', { def: true }); field(P, 'مشاركة مقارنة جميع البنوك للعميل (العقاري — معطلة حاليًا)', Wc, 'share_compare', 'bool', { def: false }); // r55
        const AR = Wc.archive = Object.assign({ enabled: true }, Wc.archive || {}); field(P, 'حفظ حسبات العملاء في أرشيف المالك', AR, 'enabled', 'bool', { def: true });
        const row = el('div', 're42-actions'); btn(row, 'تجربة المالك — تحويل العقاري', () => openBot({ mode: 'owner', trial: true, cfg: clone(Wc), product: 'transfer' }), 're42-go');
        btn(row, 'معاينة العميل — تحويل العقاري', () => { const c = clone(Wc); c.banks = (c.banks || []).filter(b => !b.test && b.approved && b.active !== false && b.included !== false); openBot({ mode: 'owner', trial: false, cfg: c, preview: 'معاينة العميل', product: 'transfer' }); }); P.append(row);
      }
      if (k === 'archive') { // r54: owner-only archive
        P.append(el('p', 're42-note', 'أرشيف حسبات العملاء (العقاري والتحويل): المدخلات والنتائج والترشيحات ونص المحادثة. للمالك فقط، ورقم الجوال لا يُحفظ إلا إذا فعّلته. يمكنك حذف أي سجل.'));
        const box = el('div', 're42-list'); P.append(box);
        const load = async () => { box.textContent = 'جاري التحميل…'; let r; try { r = await archCall('list', { limit: 50 }); } catch (e) { box.textContent = 'تعذر التحميل: ' + e.message; return; } box.innerHTML = ''; const rows = (r && r.rows) || [];
          if (!rows.length) box.append(el('p', 're42-muted', 'لا توجد سجلات بعد.'));
          rows.forEach(x => { const it = el('details', 're42-info'); const dd = x.data || {}; const top = (dd.results || [])[0];
            it.append(el('summary', '', new Date(x.at).toLocaleString('ar-SA') + ' — ' + (x.product === 'transfer' ? 'تحويل' : 'عقاري') + ' — ' + ((dd.input && dd.input.name) || '') + (top ? ' — ' + top.name + ' ' + fmt(top.amount) : ' — لا بنوك')));
            it.append(el('pre', 're54-pre', JSON.stringify(dd, null, 1))); btn(it, 'حذف السجل', async () => { if (!confirm('حذف هذا السجل نهائيًا؟')) return; try { await archCall('delete', { id: x.id }); load(); } catch (e) { toast(e.message, true); } }, 're42-mini danger'); box.append(it); }); };
        load();
      }
      if (k === 'preview') {
        P.append(el('p', 're42-note', 'المعاينة تستخدم الإعدادات الحالية في هذه الشاشة (حتى غير المحفوظة) ولا تستهلك أي كود أو حسبة.'));
        const row = el('div', 're42-actions');
        btn(row, 'تجربة المالك (مع بنوك الاختبار)', () => openBot({ mode: 'owner', trial: true, cfg: clone(Wc) }), 're42-go');
        btn(row, 'معاينة كما يراها العميل', () => { const c = clone(Wc); c.banks = (c.banks || []).filter(b => !b.test && b.approved && b.active !== false && b.included !== false); openBot({ mode: 'owner', trial: false, cfg: c, preview: 'معاينة العميل' }); });
        btn(row, 'تجربة المالك — تحويل العقاري', () => openBot({ mode: 'owner', trial: true, cfg: clone(Wc), product: 'transfer' }), 're42-go'); // r54
        btn(row, 'معاينة الحاسبة التقليدية', () => { const t = D.getElementById('f99m-owner-quote'); if (t) { sh.ov.remove(); t.click(); } else toast('افتح «النسخة السابقة» من لوحة المالك ثم «حاسبة التمويل العقاري»', true); });
        P.append(row);
      }
      if (k === 'log') {
        P.append(el('p', 're42-note', 'كل حفظ أو تشغيل أو إخفاء يُسجل كنسخة. التراجع ينشئ نسخة جديدة مطابقة للنسخة المختارة دون حذف السجل.'));
        (S.versions || []).forEach(v => { const r = el('div', 're42-row'); r.append(el('b', '', 'نسخة ' + v.revision + ' — ' + ({ seed: 'إعداد أولي', save: 'حفظ', set: 'تشغيل/إظهار', rollback: 'تراجع' }[v.action] || v.action)),
          el('span', 're42-muted', new Date(v.at).toLocaleString('ar-SA-u-nu-latn') + (v.note ? ' — ' + v.note : '') + ' — ' + (v.enabled ? 'مفعّلة' : 'معطّلة') + '، ' + (v.visible ? 'ظاهرة' : 'مخفية')));
          if (v.revision !== S.revision) btn(r, 'تراجع لهذه النسخة', async () => { if (!confirm('التراجع إلى النسخة ' + v.revision + '؟')) return; try { await ownerCall('rollback', { version_id: v.id, expected_revision: S.revision }); toast('تم التراجع'); pubCache = null; await reload(); } catch (e) { toast(reason(e.message), true); } }, 're42-mini');
          P.append(r); });
      }
      if (k === 'json') {
        P.append(el('p', 're42-muted', 'للمستخدم المتقدم: الإعدادات كاملة بصيغة JSON. التطبيق هنا لا يحفظ حتى تضغط «حفظ التغييرات».'));
        const ta = el('textarea', 're42-json'); ta.rows = 18; ta.value = JSON.stringify(Wc, null, 1); P.append(ta);
        btn(P, 'تطبيق على الشاشة', () => { try { const v = JSON.parse(ta.value); if (!v || typeof v !== 'object') throw 0; Wc = v; mark(); toast('تم التطبيق؛ اضغط حفظ'); } catch (e) { toast('صيغة JSON غير صحيحة', true); } }, 're42-link');
      }
    }
    show('general');
    W.F99RE42._center = { get S() { return S; }, get Wc() { return Wc; }, show };
  }

  // ---------- owner tile in the r38 owner home ----------
  function tile() {
    if (!isOwner()) return; const g = D.querySelector('.f38-grid'); if (!g || g.querySelector('[data-k="re42"]')) return;
    const b = el('button', 'f38-tile re42-tile'); b.type = 'button'; b.dataset.k = 're42'; b.onclick = openCenter;
    b.append(el('span', 'f38-ic', '🏡'), el('b', '', 'مركز التحكم بالتمويل العقاري'), el('small', '', 'البوت العقاري والبنوك والنسب والرتب — وضع التجربة'));
    const ref = g.querySelector('[data-k="packages"]'); if (ref) g.insertBefore(b, ref); else g.append(b);
  }
  // ---------- client route: only when owner enabled + visible + bot mode ----------
  function hookClient() {
    const orig = W.F99V13RunService; if (typeof orig !== 'function' || orig.__re42) return;
    const wrap = async function (svc) {
      if ((svc === 'mortgage_buyout' || svc === 'bot_mortgage_buyout') && !isOwner()) { // r54: «تحويل المديونية العقارية»
        try { const p = await pub(); if (p && p.enabled && p.visible && p.mode === 'bot' && p.config && (p.config.transfer || {}).enabled !== false) { openBot({ mode: 'client', trial: false, cfg: p.config, product: 'transfer' }); return; } } catch (e) {}
      }
      if ((svc === 'mortgage_quote' || svc === 'bot_mortgage_quote') && !isOwner()) {
        try { const p = await pub(); if (p && p.enabled && p.visible && p.mode === 'bot' && p.config) { openBot({ mode: 'client', trial: false, cfg: p.config }); return; } } catch (e) {}
      }
      return orig.apply(this, arguments);
    };
    wrap.__re42 = true; W.F99V13RunService = wrap;
  }
  W.F99RE42 = { openBot, openCenter, isOwner, version: 'r54' };
  const tick = () => { try { tile(); hookClient(); } catch (e) {} };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', tick); else tick();
  setInterval(tick, 1500);
})();
