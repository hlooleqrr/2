/* FINO99 R106 LOCAL CANDIDATE ONLY. No automatic binding, storage, RPC, formula,
 * renderer replacement, or activation. Original final PNG bytes only.
 * Authentication/authoritative immutable receipt binding remain the finalizer's job. */
(function (w) {
  'use strict';
  if (w.F99MaintenancePrint) return;
  const FORMAT = 'FINO99-R106-ORIGINAL-PNG-V1';
  const MAX_PNG = 2 * 1024 * 1024, MAX_TRANSPORT = 6 * 1024 * 1024;
  const MAX_PIXELS = 16 * 1024 * 1024, MAX_SIDE = 16384;
  const SOURCES = Object.freeze({
    'personal-compact': 'R106:createFINOPortalCompactPngBlob+F99V38DecorateBlob',
    'personal-detailed': 'R106:createFINOPortalDetailedPngBlob+F99V38DecorateBlob',
    'smart-compact': 'R106:createSmartResultPngBlob',
    'smart-detailed': 'R106:createSmartDetailedPngBlob',
    'client-rate-report': 'R106:F99V50BuildCard(custom)',
    'mortgage-report': 'R106:re42.drawResult',
    'transfer-report': 'R106:re42.drawResult'
  });
  const fail = code => { throw new Error('F99PRINT_' + code); };
  // Exact TextEncoder byte count, including lone-surrogate replacement, without a wire-sized allocation.
  function utf8Size(text) {
    let size = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c < 128) size++;
      else if (c < 2048) size += 2;
      else if (c >= 0xd800 && c <= 0xdbff && text.charCodeAt(i + 1) >= 0xdc00 && text.charCodeAt(i + 1) <= 0xdfff) { size += 4; i++; }
      else size += 3;
    }
    return size;
  }
  const sha = async bytes => Array.from(new Uint8Array(await w.crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
  function exactKeys(value, keys) {
    if (!value || typeof value !== 'object' || Array.isArray(value) ||
        Object.keys(value).sort().join('|') !== keys.slice().sort().join('|')) fail('SHAPE');
  }
  const verifiedBundles = new WeakSet(); // Only fully checked, deeply frozen artifacts created here.
  const verifiedSizes = new WeakMap(); // Lifetime follows the verified immutable bundle.
  function freeze(bundle, size) {
    verifiedBundles.add(bundle);
    verifiedSizes.set(bundle, size);
    bundle.artifacts.forEach(Object.freeze); Object.freeze(bundle.artifacts); return Object.freeze(bundle);
  }
  function base64(bytes) {
    let s = ''; for (let i = 0; i < bytes.length; i += 16384) s += String.fromCharCode(...bytes.subarray(i, i + 16384));
    return w.btoa(s);
  }
  function unbase64(text) {
    if (typeof text !== 'string' || !text || text.length > Math.ceil(MAX_PNG / 3) * 4 ||
        text.length % 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(text)) fail('BASE64');
    let s; try { s = w.atob(text); } catch (_) { fail('BASE64'); }
    const bytes = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
    // Grammar fixes every decoded sextet except unused padding bits. Reject those
    // exactly as a canonical re-encode does, without allocating its large strings.
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    if (text.endsWith('==') ? (alphabet.indexOf(text[text.length - 3]) & 15) !== 0 :
        text.endsWith('=') && (alphabet.indexOf(text[text.length - 2]) & 3) !== 0) fail('BASE64');
    return bytes;
  }
  const CRC = Uint32Array.from({length: 256}, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0;
  });
  function crc32(bytes, start, end) {
    let n = 0xffffffff; for (let i = start; i < end; i++) n = CRC[(n ^ bytes[i]) & 255] ^ (n >>> 8); return (n ^ 0xffffffff) >>> 0;
  }
  function pngInfo(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 57 || bytes.length > MAX_PNG) fail('PNG_SIZE');
    const sig = [137, 80, 78, 71, 13, 10, 26, 10];
    if (sig.some((b, i) => bytes[i] !== b)) fail('PNG_SIGNATURE');
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let p = 8, width = 0, height = 0, idat = false, ended = false, srgb = false, sbit = false, exif = false, channels = 0;
    while (p < bytes.length) {
      if (p + 12 > bytes.length) fail('PNG_STRUCTURE');
      const len = dv.getUint32(p), end = p + 12 + len;
      if (end > bytes.length) fail('PNG_STRUCTURE');
      const kind = String.fromCharCode(...bytes.subarray(p + 4, p + 8));
      if (crc32(bytes, p + 4, p + 8 + len) !== dv.getUint32(p + 8 + len)) fail('PNG_CRC');
      if (p === 8) {
        if (kind !== 'IHDR' || len !== 13) fail('PNG_IHDR');
        width = dv.getUint32(p + 8); height = dv.getUint32(p + 12);
        if (!width || !height || width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_PIXELS) fail('PNG_DIMENSIONS');
        // Exact supported browser canvas output: 8-bit RGB/RGBA, no palette/interlace.
        if (bytes[p + 16] !== 8 || ![2, 6].includes(bytes[p + 17]) || bytes[p + 18] || bytes[p + 19] || bytes[p + 20]) fail('PNG_ENCODING');
        channels = bytes[p + 17] === 2 ? 3 : 4;
      } else if (kind === 'IDAT') {
        if (!len || ended) fail('PNG_IDAT'); idat = true;
      } else if (kind === 'sRGB') {
        if (srgb || idat || len !== 1 || bytes[p + 8] > 3) fail('PNG_SRGB'); srgb = true;
      } else if (kind === 'sBIT') {
        if (sbit || idat || len !== channels || bytes.subarray(p + 8, p + 8 + len).some(n => n !== 8)) fail('PNG_SBIT'); sbit = true;
      } else if (kind === 'eXIf') {
        if (exif || !srgb || idat || len !== 68) fail('PNG_EXIF');
        // Only the exact big-endian Apple canvas geometry payload; no general EXIF.
        const expected = '4d4d002a00000008000187690004000000010000001a000000000003a00100030000000100010000a002000400000001' +
          width.toString(16).padStart(8, '0') + 'a003000400000001' + height.toString(16).padStart(8, '0') + '00000000';
        if (Array.from(bytes.subarray(p + 8, p + 8 + len), b => b.toString(16).padStart(2, '0')).join('') !== expected) fail('PNG_EXIF');
        exif = true;
      } else if (kind === 'IEND') {
        if (len || !idat || end !== bytes.length) fail('PNG_TRAILING'); ended = true;
      } else {
        // No other EXIF, text/profile/link metadata, APNG animation or HTML/polyglot tail.
        // Other platform encodings are unsupported and rejected, NEVER stripped.
        fail('PNG_CHUNK_' + kind);
      }
      p = end;
    }
    if (!ended) fail('PNG_STRUCTURE'); return {width, height};
  }
  async function decode(bytes, info) {
    const url = w.URL.createObjectURL(new Blob([bytes], {type: 'image/png'}));
    try {
      const im = new w.Image();
      await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; });
      if (im.naturalWidth !== info.width || im.naturalHeight !== info.height) fail('PNG_DECODE');
    } catch (_) { fail('PNG_DECODE'); } finally { w.URL.revokeObjectURL(url); }
  }
  async function artifact(kind, bytes, checkedInfo = null) {
    if (!SOURCES[kind]) fail('KIND');
    const info = checkedInfo || pngInfo(bytes);
    // Independently read local bytes; original renderers are NOT parallelized.
    const [digest] = await Promise.all([sha(bytes), decode(bytes, info)]);
    return {kind, mime: 'image/png', source: SOURCES[kind], ...info,
      byteLength: bytes.length, sha256: digest, base64: base64(bytes)};
  }
  function bundle(artifacts) {
    const b = {format: FORMAT, artifacts}; return freeze(b, assertTransportBound(b));
  }
  function checkedTransport(payload) {
    let text; try { text = JSON.stringify(payload); } catch (_) { fail('TRANSPORT'); }
    if (!text || text.length > MAX_TRANSPORT) fail('TRANSPORT_SIZE');
    const size = utf8Size(text);
    if (size > MAX_TRANSPORT) fail('TRANSPORT_SIZE');
    return {text, size};
  }
  function assertTransportBound(payload) { return verifiedBundles.has(payload) ? verifiedSizes.get(payload) : checkedTransport(payload).size; }
  async function validate(input, original = null, personalKind = null) {
    if (verifiedBundles.has(input)) return input;
    // Equal SHA alone is not sufficient. Compare the complete, bounded JSON snapshot,
    // including every byte and field. Untrusted or nonidentical bundles take the full path.

    // Check the wire size and validate the very same immutable serialization.
    const wire = checkedTransport(input);
    let b; try { b = JSON.parse(wire.text); } catch (_) { fail('SHAPE'); }
    exactKeys(b, ['format', 'artifacts']);
    if (b.format !== FORMAT || !Array.isArray(b.artifacts)) fail('FORMAT');
    const kinds = b.artifacts.map(a => a && a.kind).join('|');
    if(personalKind!==null){if(!['personal-compact','personal-detailed'].includes(personalKind)||kinds!==personalKind)fail('COVERAGE');}
    else if (!['personal-compact|personal-detailed', 'smart-compact|smart-detailed', 'client-rate-report', 'mortgage-report', 'transfer-report'].includes(kinds)) fail('COVERAGE');
    if (verifiedBundles.has(original) && b.artifacts.length === original.artifacts.length && b.artifacts.every((a, i) => {
      const ref = original.artifacts[i]; return a && Object.keys(a).length === Object.keys(ref).length && Object.keys(ref).every(k => Object.hasOwn(a,k) && a[k] === ref[k]);
    })) return original;
    for (const a of b.artifacts) {
      exactKeys(a, ['kind', 'mime', 'source', 'width', 'height', 'byteLength', 'sha256', 'base64']);
      if (a.mime !== 'image/png' || a.source !== SOURCES[a.kind] || !/^[a-f0-9]{64}$/.test(a.sha256)) fail('METADATA');
      const bytes = unbase64(a.base64), info = pngInfo(bytes);
      if (a.byteLength !== bytes.length || a.width !== info.width || a.height !== info.height || await sha(bytes) !== a.sha256) fail('INTEGRITY');
      await decode(bytes, info);
    }
    return freeze(b, wire.size);
  }
  function personalState(expectedResult) {
    let p; try { p = typeof finoPortal !== 'undefined' ? finoPortal : null; } catch (_) {}
    if (!expectedResult || typeof w.getSelectedResult !== 'function' || w.getSelectedResult() !== expectedResult ||
        !p || p.mode !== 'buyout' || !w.document.getElementById('specialistBotPage')?.classList.contains('active') ||
        w.F99R104?.version !== 'R106') fail('PERSONAL_STATE');
    return JSON.stringify([expectedResult, p.data, w.F99V50ActorState?.getScenario?.() || '']);
  }
  async function capturePersonal(expectedResult) {
    const before = personalState(expectedResult);
    if (typeof w.createFINOPortalCompactPngBlob !== 'function' || typeof w.createFINOPortalDetailedPngBlob !== 'function') fail('ORIGINAL_RENDERER_UNAVAILABLE');
    const out = [];
    for (const [kind, fn] of [['personal-compact', w.createFINOPortalCompactPngBlob], ['personal-detailed', w.createFINOPortalDetailedPngBlob]]) {
      let blob = await fn();
      if (typeof w.F99V38DecorateBlob === 'function') blob = await w.F99V38DecorateBlob(blob);
      if (!(blob instanceof Blob) || blob.type !== 'image/png' || !blob.size || blob.size > MAX_PNG) fail('ORIGINAL_PNG_REQUIRED');
      if (before !== personalState(expectedResult)) fail('STATE_CHANGED');
      out.push(await artifact(kind, new Uint8Array(await blob.arrayBuffer())));
    }
    if (before !== personalState(expectedResult)) fail('STATE_CHANGED');
    return bundle(out);
  }
  async function packPersonal(kind,blob){
    if(!['personal-compact','personal-detailed'].includes(kind)||!(blob instanceof Blob)||blob.type!=='image/png')fail('ORIGINAL_PNG_REQUIRED');
    return bundle([await artifact(kind,new Uint8Array(await blob.arrayBuffer()))]);
  }
  function phoneDigits(value) {
    return String(value || '').replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/\D/g, '');
  }
  function mortgagePrivacy(X) {
    if (!X || !X.R || !Array.isArray(X.R.results) || !X.cfg || !X.data || !['quote', 'transfer'].includes(X.product)) fail('MORTGAGE_STATE');
    if (X.cfg.phone?.archive === true) return;
    const raw = phoneDigits(X.data.phone);
    if (X.cfg.phone?.show === true && raw) fail('PHONE_ARTIFACT_CONFLICT');
    // Conservative literal barrier for free text, labels, templates and contact fields.
    // Does not pretend to OCR a renderer or authenticate client-supplied pixels.
    const variants = new Set(raw.length >= 9 ? [raw] : []);
    if (/^05\d{8}$/.test(raw)) { variants.add(raw.slice(1)); variants.add('966' + raw.slice(1)); }
    if (/^(?:00)?9665\d{8}$/.test(raw)) { const local = raw.replace(/^00/, '').slice(3); variants.add(local); variants.add('0' + local); }
    let count = 0;
    const visit = (v, key) => {
      if (++count > 50000) fail('PRIVACY_CONTEXT_SIZE');
      if (/^(?:phone|mobile|phone_number|telephone)$/i.test(key || '')) return;
      if (typeof v === 'string') {
        if (/\{\s*(?:phone|mobile|phone_number|telephone)\s*\}/i.test(v)) fail('PHONE_TEMPLATE');
        const digits = phoneDigits(v); if ([...variants].some(n => digits.includes(n))) fail('PHONE_LITERAL');
      } else if (Array.isArray(v)) v.forEach(n => visit(n, ''));
      else if (v && typeof v === 'object') Object.entries(v).forEach(([k, n]) => visit(n, k));
    };
    visit(X, '');
  }
  async function captureMortgage(X, originalRender) {
    mortgagePrivacy(X);
    if (typeof originalRender !== 'function') fail('ORIGINAL_RENDERER_UNAVAILABLE');
    const before = JSON.stringify(X);
    const rendered = await originalRender();
    if (JSON.stringify(X) !== before) fail('STATE_CHANGED');
    if (!rendered || typeof rendered.url !== 'string' || !rendered.url.startsWith('data:image/png;base64,')) fail('ORIGINAL_PNG_REQUIRED');
    const bytes = unbase64(rendered.url.slice('data:image/png;base64,'.length));
    const info = pngInfo(bytes);
    if (!rendered.cv || rendered.cv.width !== info.width || rendered.cv.height !== info.height || rendered.H !== info.height) fail('MORTGAGE_DIMENSIONS');
    return bundle([await artifact(X.product === 'transfer' ? 'transfer-report' : 'mortgage-report', bytes, info)]);
  }
  async function prepareReplay(input, kind) {
    const b = await validate(input), a = b.artifacts.find(x => x.kind === kind);
    if (!a) fail('KIND_NOT_STORED');
    const imageBlob = new Blob([unbase64(a.base64)], {type: 'image/png'});
    // Only allowlisted fixed strings + validated canonical PNG base64 are interpolated.
    // CSP and noopener both apply; NO script, form, navigation link, customer text or opener access.
    const html = '<!doctype html><html><head><meta charset="utf-8">' +
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'; object-src \'none\'; frame-src \'none\'; connect-src \'none\'">' +
      '<meta name="referrer" content="no-referrer"><title>FINO99</title>' +
      '<style>html,body{margin:0;padding:0;background:white}img{display:block;max-width:100%;height:auto}@media print{img{max-width:100%;height:auto}}</style></head>' +
      '<body><img alt="FINO99" width="' + a.width + '" height="' + a.height + '" src="data:image/png;base64,' + a.base64 + '"></body></html>';
    const docURL = w.URL.createObjectURL(new Blob([html], {type: 'text/html;charset=utf-8'}));
    const imageURL = w.URL.createObjectURL(imageBlob); let disposed = false;
    function click(url, download) {
      if (disposed) fail('REPLAY_DISPOSED');
      const link = w.document.createElement('a'); link.href = url;
      link.rel = 'noopener noreferrer'; link.referrerPolicy = 'no-referrer';
      if (download) link.download = 'FINO99-' + kind + '.png'; else link.target = '_blank';
      w.document.body.append(link); link.click(); link.remove();
      return {requested: true, kind}; // Never assert popup/print-dialog success.
    }
    return Object.freeze({kind, sha256: a.sha256, byteLength: a.byteLength,
      open: () => click(docURL, false), download: () => click(imageURL, true),
      dispose: () => { disposed = true; w.URL.revokeObjectURL(docURL); w.URL.revokeObjectURL(imageURL); }});
  }
  async function reopen(input, kind) { const replay = await prepareReplay(input, kind); replay.open(); return replay; }
  w.F99MaintenancePrint = Object.freeze({
    format: FORMAT, limits: Object.freeze({maxPngBytes: MAX_PNG, maxTransportBytes: MAX_TRANSPORT, maxPixels: MAX_PIXELS, maxSide: MAX_SIDE}),
    capturePersonal, captureMortgage, validate, packPersonal, validatePersonal:(input,kind,original=null)=>validate(input,original,kind), assertTransportBound, prepareReplay, reopen, mortgagePrivacy,
    isVerifiedBundle: input => verifiedBundles.has(input) // Computational proof only; never session/receipt authority.
  });
})(window);
