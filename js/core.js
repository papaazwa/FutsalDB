/* FutsalDB — inti aplikasi: utilitas, API, data publik, tema, router. */
'use strict';

/* ============================ Templat aman (auto-escape) ============================ */
class Raw { constructor(s) { this.s = s; } }
const raw = (s) => new Raw(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function ser(v) {
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(ser).join('');
  if (v === null || v === undefined || v === false) return '';
  return esc(v);
}
function html(strs, ...vals) { let o = ''; for (let i = 0; i < strs.length; i++) { o += strs[i]; if (i < vals.length) o += ser(vals[i]); } return new Raw(o); }
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = (h) => { $('#app').innerHTML = ser(h); };

/* ============================ Ikon ============================ */
const ICONS = {
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  calendar: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  printer: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  eye: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  sliders: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  list: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
  chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  swap: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  key: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>'
};
const ico = (n, sz = 18) => raw(`<svg class="ico" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`);

/* ============================ Format & util ============================ */
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const todayStr = () => { const d = new Date(), p = (n) => ('0' + n).slice(-2); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
function parseD(s) { const p = String(s || '').split('-').map(Number); return p.length === 3 && p[0] ? new Date(p[0], p[1] - 1, p[2]) : null; }
function tglIndo(s) { const d = parseD(s); return d ? `${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}` : '–'; }
function hariIndo(s) { const d = parseD(s); return d ? `${HARI[d.getDay()]}, ${d.getDate()} ${BLN[d.getMonth()]} ${d.getFullYear()}` : '–'; }
function umurDari(s) {
  const d = parseD(s); if (!d) return '';
  const n = new Date(); let a = n.getFullYear() - d.getFullYear();
  if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--;
  return a;
}
const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const mapBy = (arr, k = 'id') => { const m = {}; arr.forEach((x) => { m[x[k]] = x; }); return m; };
const num = (v) => (v === '' || v == null ? 0 : Number(v));
const debounce = (fn, ms = 180) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const byNama = (a, b) => String(a.nama).localeCompare(String(b.nama), 'id');
const JK = { L: 'Putra', P: 'Putri' };

function toast(msg, type = 'ok') {
  const el = document.createElement('div');
  el.className = 'toast ' + type; el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), type === 'err' ? 6000 : 3600);
  setTimeout(() => el.remove(), type === 'err' ? 6500 : 4100);
}

let modalCloseCb = null;
function openModal(title, body, opts = {}) {
  $$('.overlay').forEach((o) => o.remove());
  const m = document.createElement('div');
  m.className = 'overlay';
  m.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-h"><h3>${esc(title)}</h3><button class="icon-btn" data-act="close-modal" aria-label="Tutup">${ico('x').s}</button></div><div class="modal-b">${ser(body)}</div></div>`;
  document.body.appendChild(m);
  document.body.classList.add('noscroll');
  m.addEventListener('mousedown', (e) => { if (e.target === m) closeModal(); });
  const f = $('input:not([type=hidden]):not([type=file]), select', m); if (f && !opts.noFocus) f.focus();
  return m;
}
function closeModal() {
  $$('.overlay').forEach((o) => o.remove());
  document.body.classList.remove('noscroll');
  if (modalCloseCb) { const cb = modalCloseCb; modalCloseCb = null; cb(); }
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('.overlay')) closeModal(); });
function confirmBox(msg, ok = 'Ya, lanjutkan', danger = true) {
  return new Promise((res) => {
    openModal('Konfirmasi', html`<p>${msg}</p><div class="row end gap mt"><button class="btn" data-act="close-modal">Batal</button><button class="btn ${danger ? 'danger' : 'primary'}" id="cf-ok">${ok}</button></div>`, { noFocus: true });
    modalCloseCb = () => res(false);
    $('#cf-ok').onclick = () => { modalCloseCb = null; closeModal(); res(true); };
  });
}

function csvParse(text) {
  const rows = []; let row = [], f = '', q = false;
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
}
function csvBuild(rows) {
  return '﻿' + rows.map((r) => r.map((c) => { const s = String(c ?? ''); return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');
}
function downloadText(name, text, mime = 'text/csv;charset=utf-8') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function fileToB64(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(new Error('Gagal membaca berkas.')); r.readAsDataURL(file); });
}
// kecilkan gambar di browser sebelum diunggah (hemat kuota & ruang Drive)
function resizeImage(file, max = 640, quality = 0.84, square = false) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      let w = img.width, h = img.height, sx = 0, sy = 0, sw = w, sh = h;
      if (square) { const s = Math.min(w, h); sx = (w - s) / 2; sy = (h - s) / 2; sw = sh = s; w = h = s; }
      const k = Math.min(1, max / Math.max(w, h)), cw = Math.round(w * k), ch = Math.round(h * k);
      const c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch); ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
      URL.revokeObjectURL(url);
      res({ mime: 'image/jpeg', data: c.toDataURL('image/jpeg', quality).split(',')[1] });
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Berkas bukan gambar yang valid.')); };
    img.src = url;
  });
}

/* ============================ API ============================ */
const API = (window.FUTSALDB_API || '').trim();
const IMG = window.FUTSALDB_IMG || 'https://drive.google.com/thumbnail?sz=w400&id=';
const imgUrl = (id) => IMG + encodeURIComponent(id);

const Api = {
  token: localStorage.getItem('fdb_token') || '',
  user: (() => { try { return JSON.parse(localStorage.getItem('fdb_user') || 'null'); } catch (e) { return null; } })(),
  async raw(url, opts) {
    let r;
    try { r = await fetch(url, opts); } catch (e) { throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'); }
    let j;
    try { j = await r.json(); } catch (e) { throw new Error('Respons server tidak valid. Pastikan URL API benar dan web app di-deploy dengan akses "Anyone".'); }
    if (!j.ok) { const er = new Error(j.error || 'Terjadi kesalahan.'); er.code = j.code; throw er; }
    return j.data;
  },
  get(action) { return this.raw(API + (API.includes('?') ? '&' : '?') + 'action=' + encodeURIComponent(action)); },
  async post(action, body = {}) {
    try {
      return await this.raw(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action, token: this.token }, body)) });
    } catch (e) {
      if (e.code === 401 && action !== 'login') this.logout(true);
      throw e;
    }
  },
  setSession(token, user) { this.token = token; this.user = user; localStorage.setItem('fdb_token', token); localStorage.setItem('fdb_user', JSON.stringify(user)); },
  logout(expired) {
    this.token = ''; this.user = null; localStorage.removeItem('fdb_token'); localStorage.removeItem('fdb_user');
    if (expired) toast('Sesi berakhir. Silakan masuk kembali.', 'warn');
    location.hash = '#/login';
  }
};

/* ============================ Data publik ============================ */
const S = { data: null, kat: {}, klub: {}, tim: {}, pm: {}, mt: {}, st: {}, katId: localStorage.getItem('fdb_kat') || '', pf: { q: '', kat: '', klub: '', pos: '', jk: '', sort: 'nama', n: 24 } };

function indexData() {
  const d = S.data;
  S.kat = mapBy(d.kategori); S.klub = mapBy(d.klub); S.tim = mapBy(d.tim); S.pm = mapBy(d.pemain); S.mt = mapBy(d.pertandingan);
  S.st = {};
  d.statistik.forEach((r) => {
    const m = S.mt[r.pertandingan_id]; if (!m || m.status !== 'selesai' || !S.pm[r.pemain_id]) return;
    const a = S.st[r.pemain_id] || (S.st[r.pemain_id] = { main: 0, gol: 0, assist: 0, kuning: 0, merah: 0, menit: 0 });
    a.main++; a.gol += num(r.gol); a.assist += num(r.assist); a.kuning += num(r.kuning); a.merah += num(r.merah); a.menit += num(r.menit);
  });
  const ak = katAktif();
  if (!S.katId || !S.kat[S.katId] || !ak.some((k) => k.id === S.katId)) S.katId = ak[0] ? ak[0].id : '';
}
async function loadPublic(force) {
  let cached = null;
  if (!force) { try { cached = JSON.parse(localStorage.getItem('fdb_pub') || 'null'); } catch (e) { cached = null; } }
  if (cached && cached.v) { S.data = cached; indexData(); applyTheme(); }
  const fresh = async () => {
    const { v } = await Api.get('public_version');
    if (S.data && S.data.v === v && !force) return false;
    const d = await Api.get('public_data');
    S.data = d; indexData(); applyTheme();
    try { localStorage.setItem('fdb_pub', JSON.stringify(d)); } catch (e) { /* kuota penuh: abaikan */ }
    return true;
  };
  if (S.data && !force) { fresh().then((changed) => { if (changed) render(true); }).catch(() => {}); return; }
  await fresh();
}
const refreshData = () => loadPublic(true);

const katAktif = () => (S.data ? S.data.kategori : []).filter((k) => Number(k.aktif) !== 0).sort((a, b) => num(a.urutan) - num(b.urutan));
const klubOfTim = (tid) => S.klub[(S.tim[tid] || {}).klub_id] || null;
const klubName = (tid) => (klubOfTim(tid) || {}).nama || '—';
const katOfTim = (tid) => S.kat[(S.tim[tid] || {}).kategori_id] || null;
const stat0 = { main: 0, gol: 0, assist: 0, kuning: 0, merah: 0, menit: 0 };
const statOf = (pid) => S.st[pid] || stat0;
const settings = () => (S.data && S.data.settings) || {};

function standings(katId) {
  const rows = {};
  S.data.tim.filter((t) => t.kategori_id === katId).forEach((t) => { rows[t.id] = { tim: t.id, m: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; });
  S.data.pertandingan.filter((m) => m.kategori_id === katId && m.status === 'selesai').forEach((m) => {
    const a = rows[m.tim_a], b = rows[m.tim_b]; if (!a || !b) return;
    const sa = num(m.skor_a), sb = num(m.skor_b);
    a.m++; b.m++; a.gf += sa; a.ga += sb; b.gf += sb; b.ga += sa;
    if (sa > sb) { a.w++; b.l++; a.pts += 3; } else if (sa < sb) { b.w++; a.l++; b.pts += 3; } else { a.d++; b.d++; a.pts++; b.pts++; }
  });
  return Object.values(rows).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || klubName(x.tim).localeCompare(klubName(y.tim)));
}
function topBy(katId, field, limit = 10) {
  return S.data.pemain.filter((p) => (!katId || (S.tim[p.tim_id] || {}).kategori_id === katId) && statOf(p.id)[field] > 0)
    .sort((a, b) => statOf(b.id)[field] - statOf(a.id)[field] || statOf(b.id).main - statOf(a.id).main || byNama(a, b)).slice(0, limit);
}

/* ============================ Tema (diatur admin) ============================ */
const FONTS = {
  'Sistem': { stack: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' },
  'Inter': { stack: '"Inter", system-ui, sans-serif', g: 'Inter:wght@400;500;600;700;800' },
  'Poppins': { stack: '"Poppins", system-ui, sans-serif', g: 'Poppins:wght@400;500;600;700;800' },
  'Manrope': { stack: '"Manrope", system-ui, sans-serif', g: 'Manrope:wght@400;500;600;700;800' },
  'DM Sans': { stack: '"DM Sans", system-ui, sans-serif', g: 'DM+Sans:wght@400;500;600;700;800' }
};
const RADIUS = { tajam: '3px', sedang: '10px', bulat: '18px' };
function inkOn(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 165 ? '#0f172a' : '#ffffff';
}
function applyThemeValues(s) {
  const root = document.documentElement;
  const acc = /^#[0-9a-f]{6}$/i.test(s.warna_aksen || '') ? s.warna_aksen : '#0f766e';
  root.style.setProperty('--accent', acc); root.style.setProperty('--accent-ink', inkOn(acc));
  root.style.setProperty('--r', RADIUS[s.bentuk] || RADIUS.sedang);
  const f = FONTS[s.font] || FONTS['Sistem'];
  root.style.setProperty('--font', f.stack);
  if (f.g && !document.getElementById('gfont-' + s.font)) {
    const l = document.createElement('link'); l.id = 'gfont-' + s.font; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=' + f.g + '&display=swap'; document.head.appendChild(l);
  }
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = acc;
  if (s.nama_liga) document.title = s.nama_liga;
}
function applyTheme() { applyThemeValues(settings()); }

/* ============================ Komponen kecil ============================ */
function avatar(p, size = 'md') {
  return html`<span class="avatar ${size}"><b>${initials(p.nama)}</b>${p.foto_id ? html`<img src="${imgUrl(p.foto_id)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
}
function cmark(k, size = '') {
  if (!k) return html`<span class="cmark ${size}">?</span>`;
  return html`<span class="cmark ${size}"><b>${k.singkatan || initials(k.nama)}</b>${k.logo_id ? html`<img src="${imgUrl(k.logo_id)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
}
function logoMark() {
  const s = settings();
  return html`<span class="logo"><b>${initials(s.nama_liga || 'FD')}</b>${s.logo_id ? html`<img src="${imgUrl(s.logo_id)}" alt="" onerror="this.remove()">` : ''}</span>`;
}
const empty = (msg, icon = 'search') => html`<div class="empty">${ico(icon)}<div>${msg}</div></div>`;
const skeleton = (n = 4) => html`<div class="grid g3">${Array.from({ length: n }, () => html`<div class="skel" style="height:86px"></div>`)}</div>`;
function statusBadge(st) {
  const m = { terverifikasi: ['ok', 'Terverifikasi'], menunggu: ['warn', 'Menunggu'], ditolak: ['bad', 'Ditolak'] }[st] || ['', st];
  return html`<span class="badge ${m[0]}">${m[1]}</span>`;
}

/* ============================ Aksi & router ============================ */
const ACT = {}, FORMS = {}, INPUT = {}, CHANGE = {};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const h = ACT[el.dataset.act]; if (h) { if (el.tagName !== 'INPUT') e.preventDefault(); h(el, e); }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]'); if (!f) return;
  e.preventDefault(); const h = FORMS[f.dataset.form]; if (h) h(f, e);
});
document.addEventListener('input', (e) => { const el = e.target.closest('[data-input]'); if (el && INPUT[el.dataset.input]) INPUT[el.dataset.input](el, e); });
document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el && CHANGE[el.dataset.change]) CHANGE[el.dataset.change](el, e); });
ACT['close-modal'] = () => closeModal();

const ROUTES = [];
let renderToken = 0, lastPath = '';
const route = (re, fn, opts = {}) => ROUTES.push(Object.assign({ re, fn }, opts));
const parseHash = () => {
  const [p, qs] = (location.hash || '#/').slice(1).split('?');
  return { path: p || '/', q: Object.fromEntries(new URLSearchParams(qs || '')) };
};
async function render(keepScroll) {
  const { path, q } = parseHash();
  const token = ++renderToken;
  for (const r of ROUTES) {
    const m = r.re.exec(path); if (!m) continue;
    if (r.auth && !Api.token) { location.hash = '#/login'; return; }
    try { await r.fn(m.slice(1).map(decodeURIComponent), q, () => token === renderToken); }
    catch (e) { if (token === renderToken) { toast(e.message, 'err'); } console.error(e); }
    if (token === renderToken && !keepScroll && path !== lastPath) window.scrollTo(0, 0);
    lastPath = path; return;
  }
  app(publicShell(html`${empty('Halaman tidak ditemukan.', 'alert')}<p class="center" style="text-align:center"><a class="btn" href="#/">Ke beranda</a></p>`));
}
window.addEventListener('hashchange', () => { closeModal(); render(); });
