/* FINO99 Owner88 — original feedback entry upgrade. Root only; no client/UI/transport replacement. */
(function (w, d) {
  'use strict';
  if (w.F99FeedbackOwner88) return;
  const LABEL = {published: 'منشور', unpublished: 'غير منشور', archived: 'مؤرشف'};
  const SOURCE = {v74: 'تقييم الخدمة · V74', o3: 'استبيان الباقة · O3'};
  const PAGE = 10, POLL = 15000, MAX_BACKOFF = 60000;
  let panel = null, serial = 0;
  function rootToken() {
    try {
      const rt = w.F99S12Runtime;
      return activeAccess?.record?.owner === true && activeAccess.record.central === true &&
        w.F99V60Test?.owner?.() === true && rt?.owner?.() === true &&
        typeof finoCentralAdminToken === 'string' && !!finoCentralAdminToken &&
        rt.ownerToken() === finoCentralAdminToken ? finoCentralAdminToken : '';
    } catch (_) { return ''; }
  }
  function identity() {
    const token = rootToken(); if (!token) return '';
    const e = w.F99S12Runtime?.snapshot?.()?.entry;
    return JSON.stringify([token, w.F99S12Runtime.device(), e?.entryToken || '', e?.deviceId || '', e?.generation ?? null]);
  }
  const isRoot = () => !!rootToken();
  const node = (tag, text, cls) => {
    const n = d.createElement(tag); if (text != null) n.textContent = String(text); if (cls) n.className = cls; return n;
  };
  const key = r => r.source + ':' + r.id;
  const number = (n, digits = 0) => Number(n).toLocaleString('ar-SA', {maximumFractionDigits: digits});
  function saudiDate(value) {
    const date = new Date(value); return Number.isFinite(+date) ? date.toLocaleString('ar-SA-u-ca-gregory', {
      timeZone: 'Asia/Riyadh', dateStyle: 'medium', timeStyle: 'short'
    }) : 'التاريخ غير متاح';
  }
  function live(m) {
    return panel === m && m.root.isConnected && m.identity === identity() && !!rootToken() &&
      m.page === d.querySelector('.page.active');
  }
  function requireLive(m) { if (!live(m)) { if (panel === m) close(false); throw Error('SESSION_CHANGED'); } }
  function close(restore = true) {
    const m = panel; panel = null; serial++;
    if (!m) return;
    w.clearTimeout(m.timer); m.observer.disconnect();
    m.rows = []; m.stats = null; m.selected.clear(); m.drafts.clear(); m.confirmRows = null; m.root.replaceChildren(); m.root.remove();
    if (restore && m.identity === identity()) {
      try { m.onClose?.(); } catch (_) { /* Original O3 can disappear during logout. */ }
      if (m.focus?.isConnected) m.focus.focus();
    }
  }
  function button(m, host, label, run, cls = '') {
    const b = node('button', label, cls); b.type = 'button';
    b.addEventListener('click', () => { if (!live(m)) return close(false); Promise.resolve(run()).catch(() => {
      if (live(m)) message(m, 'تعذر إتمام الطلب. أعد القراءة قبل المحاولة.', true);
    }); }); host.append(b); return b;
  }
  function checkbox(host, label, checked) {
    const l = node('label', null, 'f88-check'), c = node('input'); c.type = 'checkbox'; c.checked = checked === true;
    l.append(c, node('span', label)); host.append(l); return c;
  }
  function select(host, label, items) {
    const l = node('label', null, 'f88-filter'); l.append(node('span', label)); const s = node('select');
    for (const [value, text] of items) { const o = node('option', text); o.value = value; s.append(o); }
    l.append(s); host.append(l); return s;
  }
  function message(m, text, error = false) { m.notice.textContent = text; m.notice.dataset.error = String(error); }
  function setPending(m, pending) {
    m.busy = pending; m.root.setAttribute('aria-busy', String(pending));
    m.root.querySelectorAll('[data-write], [data-reload]').forEach(n => { n.disabled = pending || !m.valid || n.dataset.blocked === 'true'; });
    m.reload.disabled = pending;
  }
  // Use the CURRENT installed admin/RPC chain. It binds p_token, forwards the
  // existing receipt/security wrappers and returns {ok,data}; no direct fetch.
  async function call(m, fn, args) {
    requireLive(m);
    if (typeof w.finoCentralAdminCall !== 'function' || typeof w.finoRpc !== 'function') throw Error('TRANSPORT');
    const r = await w.finoCentralAdminCall(fn, args);
    requireLive(m);
    if (r?.ok !== true || r.data?.ok !== true) {
      const reason = String(r?.data?.reason || 'REQUEST_DENIED');
      if (/SESSION|TOKEN|ROOT|ADMIN|AUTH/.test(reason) || r?.httpStatus === 401 || r?.httpStatus === 403) { close(false); throw Error('SESSION_CHANGED'); }
      throw Error(reason);
    }
    return r.data;
  }
  function validate(data) {
    const rows = data.items, s = data.stats;
    if (!Array.isArray(rows) || !s || typeof data.show_reviews !== 'boolean' ||
        !Array.isArray(s.stars) || s.stars.length !== 5) throw Error('CONTRACT');
    const seen = new Set(), counts = [0, 0, 0, 0, 0], states = {published: 0, unpublished: 0, archived: 0};
    let sum = 0;
    for (const r of rows) {
      if (!Object.hasOwn(SOURCE, r.source) || !Object.hasOwn(LABEL, r.status) ||
          typeof r.id !== 'string' || !r.id || typeof r.stamp !== 'string' || !r.stamp ||
          !Number.isInteger(r.stars) || r.stars < 1 || r.stars > 5 ||
          typeof r.consent !== 'boolean' || typeof r.show_service !== 'boolean' || typeof r.show_date !== 'boolean' ||
          seen.has(key(r))) throw Error('CONTRACT');
      seen.add(key(r)); counts[r.stars - 1]++; states[r.status]++; sum += r.stars;
    }
    const avg = rows.length ? sum / rows.length : null;
    const sat = rows.length ? (counts[3] + counts[4]) * 100 / rows.length : 0;
    if (s.total !== rows.length || s.stars.some((n, i) => n !== counts[i]) ||
        Object.keys(states).some(k => s[k] !== states[k]) ||
        (avg === null ? s.avg !== null : typeof s.avg !== 'number' || Math.abs(s.avg - avg) > 0.011) ||
        typeof s.satisfaction !== 'number' || Math.abs(s.satisfaction - sat) > 0.011) throw Error('INCONSISTENT_STATS');
    return data;
  }
  function renderStats(m) {
    m.summary.replaceChildren();
    const s = m.valid ? m.stats : null;
    for (const [label, value] of [
      ['إجمالي التقييمات', s ? number(s.total) : '—'],
      ['متوسط التقييم من 5', s && s.avg != null ? number(s.avg, 2) : '—'],
      ['رضا العملاء · 4 و5 نجوم', s ? number(s.satisfaction, 2) + '٪' : '—']
    ]) { const box = node('div', null, 'f88-stat'); box.append(node('strong', value), node('span', label)); m.summary.append(box); }
    m.distribution.replaceChildren();
    for (let i = 5; i >= 1; i--) {
      const row = node('div', null, 'f88-star-row'), track = node('span', null, 'f88-track'), fill = node('i');
      fill.style.width = s && s.total ? s.stars[i - 1] / s.total * 100 + '%' : '0%'; track.append(fill);
      row.append(node('span', i + ' ★'), track, node('b', s ? number(s.stars[i - 1]) : '—')); m.distribution.append(row);
    }
    m.counts.textContent = s ? `منشور ${number(s.published)}   ·   غير منشور ${number(s.unpublished)}   ·   مؤرشف ${number(s.archived)}` : 'الإحصاءات غير متاحة حتى اكتمال قراءة موثوقة.';
    m.mainTab.textContent = 'القائمة الأساسية' + (s ? ' (' + number(s.published + s.unpublished) + ')' : '');
    m.archiveTab.textContent = 'الأرشيف' + (s ? ' (' + number(s.archived) + ')' : '');
    m.mainTab.setAttribute('aria-selected', String(m.tab === 'main')); m.archiveTab.setAttribute('aria-selected', String(m.tab === 'archive'));
    m.display.disabled = m.busy || !m.valid; if (m.valid) m.display.checked = m.show;
    m.sync.textContent = m.valid ? 'آخر تحقق: ' + saudiDate(m.readAt) + ' · تحديث تلقائي أثناء فتح اللوحة' : 'جار التحقق من المركزية — لا تُعرض أرقام قديمة.';
  }
  function bulkState(m) {
    m.bulk.textContent = 'حذف المحدد كتجريبي (' + number(m.selected.size) + ')';
    m.bulk.dataset.blocked = String(m.selected.size === 0 || m.selected.size > 500);
    m.bulk.disabled = m.busy || !m.valid || m.bulk.dataset.blocked === 'true';
  }
  function renderRows(m) {
    const scroll = m.list.scrollTop; m.list.replaceChildren();
    bulkState(m); renderStats(m);
    if (!m.valid) { m.list.append(node('p', 'القائمة غير متاحة حتى إعادة التحقق. لم يُحذف أي سجل.', 'f88-empty')); m.paging.replaceChildren(); return; }
    const query = m.search.value.trim().toLocaleLowerCase('ar');
    const filtered = m.rows.filter(r => (m.tab === 'archive' ? r.status === 'archived' : r.status !== 'archived') &&
      (!m.source.value || r.source === m.source.value) && (!m.state.value || r.status === m.state.value) &&
      (!query || [r.client_name, r.code, r.package_name, r.text, r.id].join(' ').toLocaleLowerCase('ar').includes(query)));
    const pages = Math.max(1, Math.ceil(filtered.length / PAGE)); m.index = Math.min(m.index, pages - 1);
    if (!filtered.length) m.list.append(node('p', m.tab === 'archive' ? 'لا توجد تقييمات مؤرشفة مطابقة.' : 'لا توجد تقييمات مطابقة.', 'f88-empty'));
    for (const r of filtered.slice(m.index * PAGE, (m.index + 1) * PAGE)) renderCard(m, r);
    m.paging.replaceChildren();
    const prev = button(m, m.paging, 'السابق', () => { m.index--; renderRows(m); }); prev.disabled = m.index === 0;
    m.paging.append(node('span', `صفحة ${number(m.index + 1)} من ${number(pages)} · ${number(filtered.length)} مطابق من إجمالي ${number(m.stats.total)}`));
    const next = button(m, m.paging, 'التالي', () => { m.index++; renderRows(m); }); next.disabled = m.index + 1 === pages;
    m.list.scrollTop = scroll; setPending(m, m.busy);
  }
  function renderCard(m, r) {
    const c = node('article', null, 'f88-card'); c.dataset.row = key(r);
    const head = node('header', null, 'f88-card-head'), title = node('div');
    title.append(node('strong', r.client_name || 'الاسم غير متاح'), node('small', SOURCE[r.source]));
    const state = node('span', LABEL[r.status], 'f88-badge'); state.dataset.state = r.status;
    head.append(title, state); c.append(head);
    const stars = node('div', '★'.repeat(r.stars) + '☆'.repeat(5 - r.stars), 'f88-stars'); stars.setAttribute('aria-label', r.stars + ' من 5'); c.append(stars);
    c.append(node('p', r.text || 'لم يكتب العميل تعليقًا.', 'f88-text'));
    const meta = node('dl', null, 'f88-meta');
    for (const [label, value] of [['الكود · داخلي', r.code || 'غير متاح'], ['الباقة', r.package_name || 'غير متاحة'], ['وقت التقييم · الرياض', saudiDate(r.created_at)]]) {
      const cell = node('div'); cell.append(node('dt', label), node('dd', value)); meta.append(cell);
    }
    c.append(meta, node('p', r.consent ? 'وافق العميل على النشر العلني.' : 'لا توجد موافقة على النشر — لن يُنشر هذا التقييم.', r.consent ? 'f88-consent' : 'f88-no-consent'));
    const opts = node('div', null, 'f88-options');
    const draft = m.drafts.get(key(r));
    const service = checkbox(opts, 'إظهار اسم الخدمة', draft?.stamp === r.stamp ? draft.show_service : r.show_service), date = checkbox(opts, 'إظهار تاريخ التقييم', draft?.stamp === r.stamp ? draft.show_date : r.show_date);
    for (const input of [service, date]) input.addEventListener('change', () => {
      if (!live(m)) return close(false);
      m.drafts.set(key(r), {stamp: r.stamp, show_service: service.checked, show_date: date.checked});
    });
    service.dataset.write = date.dataset.write = '1';
    const save = button(m, opts, 'حفظ خيارات العرض', () => mutate(m, 'options', [r], {show_service: service.checked, show_date: date.checked}), 'f88-quiet'); save.dataset.write = '1';
    c.append(opts);
    const actions = node('div', null, 'f88-actions');
    if (r.status === 'archived') {
      button(m, actions, 'استعادة دون نشر', () => mutate(m, 'restore', [r]), 'f88-primary').dataset.write = '1';
    } else {
      const pub = button(m, actions, r.status === 'published' ? 'إلغاء النشر' : 'نشر', () => mutate(m, r.status === 'published' ? 'unpublish' : 'publish', [r]), 'f88-primary');
      pub.dataset.write = '1'; pub.dataset.blocked = String(r.status !== 'published' && !r.consent); pub.disabled = pub.dataset.blocked === 'true';
      if (!r.consent && r.status !== 'published') pub.title = 'لا يمكن النشر دون موافقة العميل';
      button(m, actions, 'أرشفة', () => mutate(m, 'archive', [r])).dataset.write = '1';
    }
    button(m, actions, 'حذف نهائي', () => confirmDelete(m, [r], false), 'f88-danger').dataset.write = '1';
    const mark = checkbox(actions, 'تحديد كتقييم تجريبي', m.selected.has(key(r))); mark.dataset.write = '1';
    mark.addEventListener('change', () => {
      if (!live(m)) return close(false);
      if (mark.checked) m.selected.set(key(r), {source: r.source, id: r.id, stamp: r.stamp}); else m.selected.delete(key(r)); bulkState(m);
    });
    c.append(actions); m.list.append(c);
  }
  function invalidate(m) { m.valid = false; m.stats = null; renderStats(m); setPending(m, m.busy); bulkState(m); }
  async function load(m) {
    if (m.busy || !live(m)) return;
    w.clearTimeout(m.timer); invalidate(m); setPending(m, true);
    try {
      const data = validate(await call(m, 'f99v74_owner_feedback', {p_limit: -1})); requireLive(m);
      m.rows = data.items; m.stats = data.stats; m.show = data.show_reviews; m.readAt = new Date(); m.valid = true; m.failures = 0;
      for (const [k, row] of m.selected) if (!m.rows.some(r => key(r) === k && r.stamp === row.stamp)) m.selected.delete(k);
      for (const [k, draft] of m.drafts) if (!m.rows.some(r => key(r) === k && r.stamp === draft.stamp)) m.drafts.delete(k);
      message(m, 'جميع التقييمات الحقيقية من المصدرين؛ تشمل الإحصاءات المنشور وغير المنشور والأرشيف.');
    } catch (e) {
      if (!live(m)) return;
      m.rows = []; m.selected.clear(); m.failures++;
      message(m, e.message === 'INCONSISTENT_STATS' || e.message === 'CONTRACT' ? 'لم تتطابق القائمة والإحصاءات مع العقد؛ أُخفي الملخص لمنع عرض أرقام غير صحيحة. أعد التحقق.' : 'تعذرت القراءة الموثوقة من المركزية. أُخفيت الأرقام والعمليات إلى حين إعادة التحقق.', true);
    } finally {
      if (live(m)) { setPending(m, false); renderRows(m); schedule(m); }
    }
  }
  function schedule(m) {
    w.clearTimeout(m.timer); if (!live(m) || d.hidden) return;
    const due = Date.now() + Math.min(MAX_BACKOFF, POLL * Math.pow(2, Math.min(2, m.failures)));
    function tick() {
      if (!live(m)) return close(false);
      if (d.hidden) return;
      if (Date.now() >= due && !m.busy) { void load(m); return; }
      m.timer = w.setTimeout(tick, 1000);
    }
    m.timer = w.setTimeout(tick, 1000);
  }
  async function mutate(m, op, rows, options = {}) {
    if (m.busy || !m.valid || !live(m)) return;
    if (!rows.length || rows.length > 500 || rows.some(r => !m.rows.some(x => key(x) === key(r) && x.stamp === r.stamp))) {
      message(m, 'تغيّر أحد التقييمات. راجع القائمة الحالية وحدد السجلات مجددًا.', true); return;
    }
    if (op === 'publish' && rows.some(r => !r.consent || r.status === 'archived')) return;
    w.clearTimeout(m.timer); removeConfirm(m); invalidate(m); setPending(m, true);
    let success = false, error = '';
    try {
      const payload = {op, rows: rows.map(({source, id, stamp}) => ({source, id, stamp})), ...options};
      const result = await call(m, 'f99v74_owner_feedback_moderate', {p_id: rows[0].id, p_action: 'manage:' + JSON.stringify(payload)});
      if (result.updated !== true || result.count !== rows.length) throw Error('NOT_CONFIRMED');
      success = true;
    } catch (e) { error = e.message; }
    if (!live(m)) return;
    setPending(m, false); await load(m); if (!live(m)) return;
    if (m.valid) message(m, success ? 'تم اعتماد التغيير وإعادة قراءة القائمة والإحصاءات من المركزية.' :
      error === 'VERSION_CONFLICT' ? 'تغيّر التقييم قبل الاعتماد؛ لم تُنفّذ الدفعة. حُدّثت القائمة، راجعها ثم أعد المحاولة.' : 'لم يتأكد اعتماد التغيير. أُعيدت القراءة؛ تحقق من الحالة الحالية قبل المحاولة.', !success);
    w.dispatchEvent(new CustomEvent('f99feedback88:changed'));
  }
  async function saveDisplay(m) {
    if (m.busy || !m.valid || !live(m)) return;
    const show = m.display.checked; w.clearTimeout(m.timer); invalidate(m); setPending(m, true); let ok = false;
    try { await call(m, 'f99v74_owner_review_display', {p_show_reviews: show}); ok = true; } catch (_) { /* Never adopt an unconfirmed local switch. */ }
    if (!live(m)) return;
    setPending(m, false); await load(m); if (!live(m)) return;
    if (m.valid) message(m, ok && m.show === show ? 'حُفظ مفتاح عرض التقييمات في الرئيسية وتأكدت قراءته.' : 'لم يتأكد حفظ المفتاح؛ المعروض هو الإعداد الحالي المقروء من المركزية.', !(ok && m.show === show));
    w.dispatchEvent(new CustomEvent('f99feedback88:changed'));
  }
  function removeConfirm(m) { m.confirm?.remove(); m.confirm = null; m.confirmRows = null; }
  function confirmDelete(m, rows, tests) {
    if (!m.valid || m.busy || !rows.length || rows.length > 500) return;
    removeConfirm(m); m.confirmRows = rows;
    const layer = node('div', null, 'f88-confirm'), box = node('section'); box.setAttribute('role', 'alertdialog');
    box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', tests ? 'تأكيد حذف التقييمات التجريبية المحددة' : 'تأكيد حذف التقييم المحدد');
    box.append(node('h3', tests ? 'حذف التجريبي المحدد فقط' : 'حذف تقييم واحد نهائيًا'));
    box.append(node('p', 'عملية نهائية تخص التقييمات التالية وحدها، ولا تحذف الأكواد أو العملاء أو الباقات أو الجلسات.'));
    const details = node('ul');
    for (const r of rows) details.append(node('li', `${SOURCE[r.source]} · ${r.client_name || 'الاسم غير متاح'} · الكود: ${r.code || 'غير متاح'} · المعرّف: ${r.id}`));
    box.append(details);
    const ack = checkbox(box, tests ? 'أؤكد صراحةً أن كل الصفوف المحددة أعلاه تقييمات تجريبية وأصرّح بحذفها وحدها.' : 'أؤكد حذف هذا التقييم نهائيًا وحده.', false);
    const l = node('label', null, 'f88-filter'); l.append(node('span', 'اكتب عدد التقييمات للتأكيد: ' + rows.length));
    const count = node('input'); count.type = 'text'; count.inputMode = 'numeric'; count.autocomplete = 'off'; l.append(count); box.append(l);
    const actions = node('div', null, 'f88-actions'); const cancel = button(m, actions, 'إلغاء', () => { removeConfirm(m); m.bulk.focus(); });
    const go = button(m, actions, 'تأكيد الحذف النهائي (' + rows.length + ')', async () => {
      if (!ack.checked || normalizedCount(count.value) !== String(rows.length)) return;
      await mutate(m, tests ? 'delete_tests' : 'delete', rows);
    }, 'f88-danger'); go.disabled = true;
    const enable = () => { go.disabled = !ack.checked || normalizedCount(count.value) !== String(rows.length) || m.busy || !m.valid; };
    ack.addEventListener('change', enable); count.addEventListener('input', enable);
    box.append(actions); layer.append(box); m.confirm = layer; m.root.append(layer); cancel.focus();
  }
  function normalizedCount(s) { return s.trim().replace(/[٠-٩]/g, c => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))); }
  // Keep private non-rating feedback and survey answers reachable. These use
  // the existing bounded legacy readers, never the new star totals or public UI.
  async function loadPrivate(m) {
    if (!live(m) || m.auxBusy) return;
    m.auxBusy = true; m.privateBody.replaceChildren(node('p', 'جار قراءة الملاحظات الخاصة من مساراتها الأصلية...'));
    try {
      const legacy = await call(m, 'f99v74_owner_feedback', {p_limit: 200});
      requireLive(m);
      m.privateBody.replaceChildren();
      m.privateBody.append(node('p', 'الملاحظات والاقتراحات · V74 — ضمن أحدث 200 سجل بحسب حد القراءة الأصلي، وليست إجمالي التقييمات.', 'f88-private-note'));
      const notes = (legacy.items || []).filter(r => r.kind !== 'review');
      if (!notes.length) m.privateBody.append(node('p', 'لا توجد ملاحظات أو اقتراحات ضمن نتيجة القراءة الأصلية.'));
      for (const r of notes) {
        const c = node('article', null, 'f88-private-card');
        c.append(node('strong', 'ملاحظة أو اقتراح · V74'), node('small', (r.package_key || 'الباقة غير متاحة') + ' · ' + saudiDate(r.created_at)), node('p', r.message || 'لا يوجد نص'));
        c.append(node('small', r.archived ? 'مؤرشفة — مسار الملاحظات الأصلي' : 'الملاحظات خاصة ولا تُنشر ضمن تقييمات النجوم.'));
        const actions = node('div', null, 'f88-actions');
        for (const [action, label] of [['hide', 'إخفاء الملاحظة'], ['archive', 'أرشفة الملاحظة']]) {
          button(m, actions, label, async () => {
            if (m.auxBusy || !live(m)) return;
            m.auxBusy = true;
            try { await call(m, 'f99v74_owner_feedback_moderate', {p_id: r.id, p_action: action}); }
            catch (_) { if (live(m)) message(m, 'لم يتأكد تحديث الملاحظة؛ ستُقرأ حالتها مجددًا.', true); }
            finally { m.auxBusy = false; }
            if (live(m)) await loadPrivate(m);
          });
        }
        c.append(actions); m.privateBody.append(c);
      }
      try {
        const original = await call(m, 'f99o3_owner_config', {}); requireLive(m);
        m.privateBody.append(node('p', 'إجابات الاستبيان الخاصة · O3 — قراءة من إعدادات المتجر الأصلية، بلا تكرار أدوات إدارة النجوم.', 'f88-private-note'));
        const answered = (original.responses || []).filter(r => r.answers && Object.keys(r.answers).length);
        if (!answered.length) m.privateBody.append(node('p', 'لا توجد إجابات استبيان ضمن القراءة الأصلية.'));
        for (const r of answered) {
          const c = node('article', null, 'f88-private-card');
          c.append(node('strong', 'إجابة استبيان · O3'), node('small', 'الكود · داخلي: ' + (r.code || 'غير متاح') + ' · الباقة: ' + (r.product_key || 'غير متاحة') + ' · ' + saudiDate(r.created_at)));
          for (const [question, answer] of Object.entries(r.answers)) c.append(node('p', question + ': ' + String(answer ?? '')));
          m.privateBody.append(c);
        }
      } catch (_) { if (live(m)) m.privateBody.append(node('p', 'تعذرت قراءة إجابات O3؛ إعدادات الاستبيان الأصلية محفوظة ويمكن فتحها من زر إعدادات المتجر والاستبيان.')); }
    } catch (_) { if (live(m)) m.privateBody.replaceChildren(node('p', 'تعذرت قراءة الملاحظات الأصلية. أغلق هذا الجزء وافتحه لإعادة المحاولة.')); }
    finally { m.auxBusy = false; }
  }
  function open(options = {}) {
    if (!isRoot() || d.hidden) return false;
    if (panel && live(panel)) { if (options.onClose) panel.onClose = options.onClose; panel.closeButton.focus(); return true; }
    close(false);
    const root = node('div'); root.id = 'f99-feedback-owner88'; root.dir = 'rtl';
    const sheet = node('section', null, 'f88-sheet'); sheet.tabIndex = -1; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'f88-title');
    const m = {root, sheet, identity: identity(), page: d.querySelector('.page.active'), focus: d.activeElement,
      rows: [], stats: null, valid: false, busy: false, selected: new Map(), drafts: new Map(), index: 0, tab: 'main', failures: 0,
      timer: 0, onClose: typeof options.onClose === 'function' ? options.onClose : null, serial: ++serial};
    panel = m;
    const head = node('header', null, 'f88-head'), branding = node('div');
    branding.append(node('small', 'FINO99 · مساحة المالك'), node('h2', 'إدارة التقييمات')); branding.lastChild.id = 'f88-title'; head.append(branding);
    m.closeButton = button(m, head, 'إغلاق', () => close(), 'f88-quiet'); sheet.append(head);
    const body = node('div', null, 'f88-body');
    m.notice = node('p', 'جار قراءة التقييمات...', 'f88-notice'); m.notice.setAttribute('role', 'status'); m.notice.setAttribute('aria-live', 'polite'); body.append(m.notice);
    m.summary = node('div', null, 'f88-summary'); m.summary.setAttribute('aria-label', 'إحصاءات جميع التقييمات');
    m.distribution = node('div', null, 'f88-distribution'); m.counts = node('p', null, 'f88-counts');
    const stats = node('section', null, 'f88-stats'); stats.append(m.summary, m.distribution, m.counts);
    body.append(stats);
    const display = node('div', null, 'f88-display'); m.display = checkbox(display, 'عرض التقييمات في الرئيسية', false); m.display.dataset.write = '1';
    m.display.addEventListener('change', () => void saveDisplay(m)); display.append(node('small', 'النشر يتطلب موافقة العميل؛ إيقاف العرض لا يحذف أي تقييم.')); body.append(display);
    const toolbar = node('div', null, 'f88-toolbar'), tabs = node('div', null, 'f88-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'حالة الأرشفة');
    m.mainTab = button(m, tabs, 'القائمة الأساسية', () => { m.tab = 'main'; m.state.value = ''; m.index = 0; renderRows(m); });
    m.archiveTab = button(m, tabs, 'الأرشيف', () => { m.tab = 'archive'; m.state.value = ''; m.index = 0; renderRows(m); });
    m.mainTab.setAttribute('role', 'tab'); m.archiveTab.setAttribute('role', 'tab'); toolbar.append(tabs);
    m.reload = button(m, toolbar, 'تحديث الآن', () => load(m), 'f88-quiet'); m.reload.dataset.reload = '1'; body.append(toolbar);
    const filters = node('div', null, 'f88-filters');
    const searchLabel = node('label', null, 'f88-filter f88-search'); searchLabel.append(node('span', 'بحث داخلي'));
    m.search = node('input'); m.search.type = 'search'; m.search.placeholder = 'اسم العميل، الكود، الباقة أو نص الرأي'; searchLabel.append(m.search); filters.append(searchLabel);
    m.source = select(filters, 'المصدر', [['', 'كل المصادر'], ['v74', SOURCE.v74], ['o3', SOURCE.o3]]);
    m.state = select(filters, 'حالة النشر', [['', 'كل الحالات'], ['published', 'منشور'], ['unpublished', 'غير منشور']]);
    for (const n of [m.search, m.source, m.state]) n.addEventListener(n === m.search ? 'input' : 'change', () => { if (!live(m)) return close(false); m.index = 0; renderRows(m); });
    body.append(filters);
    const bulk = node('div', null, 'f88-bulk'); bulk.append(node('small', 'الحذف الجماعي للمحدد صراحةً كتجريبي فقط؛ لا يوجد تحديد تلقائي.'));
    m.bulk = button(m, bulk, 'حذف المحدد كتجريبي (0)', () => confirmDelete(m, m.rows.filter(r => m.selected.has(key(r))), true), 'f88-danger'); m.bulk.dataset.write = '1'; bulkState(m); body.append(bulk);
    m.list = node('div', null, 'f88-list'); m.paging = node('nav', null, 'f88-paging'); m.paging.setAttribute('aria-label', 'صفحات التقييمات'); body.append(m.list, m.paging);
    m.sync = node('p', null, 'f88-sync'); body.append(m.sync, node('p', 'الأسماء والأكواد هنا داخلية للمالك فقط، ولا تُرسل من هذه اللوحة إلى العرض العام.', 'f88-privacy'));
    sheet.append(body); root.append(sheet); d.body.append(root);
    const privateArea = node('details', null, 'f88-private');
    privateArea.append(node('summary', 'الملاحظات والاقتراحات وإجابات الاستبيان الأصلية'));
    const privateTools = node('div', null, 'f88-actions');
    button(m, privateTools, 'إعدادات المتجر والاستبيان الأصلية', () => {
      if (typeof w.F99O3OpenOwner !== 'function') return message(m, 'وحدة المتجر الأصلية غير جاهزة. أغلق اللوحة وافتح المتجر من مدخله الحالي.', true);
      close(false); return w.F99O3OpenOwner();
    }, 'f88-quiet');
    m.privateBody = node('div', null, 'f88-private-body'); privateArea.append(privateTools, m.privateBody);
    privateArea.addEventListener('toggle', () => { if (privateArea.open && live(m)) void loadPrivate(m); });
    body.append(privateArea);
    root.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); if (m.confirm) removeConfirm(m); else close(); return; }
      if (e.key !== 'Tab') return;
      const scope = m.confirm || sheet;
      const nodes = [...scope.querySelectorAll('button,input,select,summary,[tabindex]')].filter(n => !n.disabled && n.getClientRects().length);
      if (!nodes.length) { e.preventDefault(); return; }
      if (e.shiftKey && (d.activeElement === nodes[0] || d.activeElement === sheet)) { e.preventDefault(); nodes.at(-1).focus(); }
      else if (!e.shiftKey && d.activeElement === nodes.at(-1)) { e.preventDefault(); nodes[0].focus(); }
    });
    root.addEventListener('click', e => { if (e.target === root) close(); });
    m.observer = new MutationObserver(() => { if (panel === m && !live(m)) close(false); });
    m.observer.observe(d.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden']});
    renderStats(m); sheet.focus(); void load(m); return true;
  }
  for (const event of ['pagehide', 'popstate', 'hashchange']) w.addEventListener(event, () => close(false));
  d.addEventListener('visibilitychange', () => { if (d.hidden) close(false); });
  w.F99FeedbackOwner88 = Object.freeze({version: '88.1', isRoot, open, close});
})(window, document);
