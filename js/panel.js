/* FutsalDB — panel admin, operator, dan pelatih (perlu login). */
'use strict';

const isStaff = () => Api.user && (Api.user.role === 'admin' || Api.user.role === 'operator');
const isAdmin = () => Api.user && Api.user.role === 'admin';
const ROLE_LBL = { admin: 'Admin', operator: 'Operator', pelatih: 'Pelatih' };
const DOK_LBL = { KK: 'Kartu Keluarga', Akta: 'Akta Lahir', Ijazah: 'Ijazah', Raport: 'Raport' };
const DOK_ALL = ['KK', 'Akta', 'Ijazah', 'Raport'];
const dokWajib = () => String(settings().dok_wajib || '').split(',').map((s) => s.trim()).filter(Boolean);

function panelShell(content, active) {
  const u = Api.user || {}, s = settings();
  const items = [
    ['#/panel', 'Ringkasan', 'home', 1, 'Umum'], ['#/panel/pemain', 'Pemain', 'users', 1],
    ['#/panel/verifikasi', 'Verifikasi', 'shield', isStaff(), 'Kompetisi'], ['#/panel/pertandingan', 'Pertandingan', 'calendar', isStaff()],
    ['#/panel/kompetisi', 'Kategori & klub', 'trophy', isAdmin()],
    ['#/panel/pengguna', 'Pengguna', 'key', isAdmin(), 'Sistem'], ['#/panel/pengaturan', 'Tampilan & aturan', 'sliders', isAdmin()], ['#/panel/log', 'Log aktivitas', 'list', isAdmin()],
    ['#/panel/akun', 'Akun saya', 'user', 1]
  ].filter((i) => i[3]);
  let grp = '';
  return html`
    <header class="topbar"><div class="wrap bar" style="max-width:none">
      <a class="brand" href="#/panel">${logoMark()}<span>${s.nama_liga || 'FutsalDB'}</span></a>
      <div class="bar-right"><span class="small muted hide-s" style="text-align:right;line-height:1.2"><b style="color:var(--ink)">${u.nama || ''}</b><br>${ROLE_LBL[u.role] || ''}</span>
        <a class="btn sm" href="#/">${ico('eye', 16)}<span class="hide-s">Situs publik</span></a>
        <button class="btn sm" data-act="logout">${ico('logout', 16)}<span class="hide-s">Keluar</span></button></div>
    </div></header>
    <div class="shell"><nav class="side" aria-label="Menu panel">${items.map((i) => { const g = i[4] && i[4] !== grp ? ((grp = i[4]), html`<div class="grp">${i[4]}</div>`) : ''; return html`${g}<a href="${i[0]}" class="${i[0] === active ? 'on' : ''}">${ico(i[2], 18)}<span>${i[1]}</span></a>`; })}</nav>
    <main class="main" id="view">${content}</main></div>`;
}
ACT['logout'] = () => { Api.logout(false); toast('Anda telah keluar.'); };

async function busy(btn, fn) {
  if (btn) { btn.disabled = true; btn.dataset.t = btn.innerHTML; }
  try { return await fn(); }
  catch (e) { toast(e.message, 'err'); return undefined; }
  finally { if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = btn.dataset.t; } }
}
function askReason(title, label = 'Alasan') {
  return new Promise((res) => {
    openModal(title, html`<form data-form="reason"><div class="field"><label>${label}</label><textarea class="input" name="r" required maxlength="200" placeholder="Jelaskan singkat agar mudah diperbaiki"></textarea></div><div class="row end gap mt"><button type="button" class="btn" data-act="close-modal">Batal</button><button class="btn danger">Tolak</button></div></form>`);
    modalCloseCb = () => res(null);
    FORMS['reason'] = (f) => { modalCloseCb = null; closeModal(); res(f.r.value.trim()); };
  });
}
const loading = () => html`<div class="boot" style="min-height:40vh"><div class="spinner"></div></div>`;
const selOpts = (arr, val, blank) => html`${blank !== undefined ? html`<option value="">${blank}</option>` : ''}${arr.map((o) => html`<option value="${o[0]}" ${String(val) === String(o[0]) ? 'selected' : ''}>${o[1]}</option>`)}`;
const klubOpts = () => [...(S.data.klub || [])].sort(byNama).map((k) => [k.id, k.nama]);
const katOpts = () => [...(S.data.kategori || [])].sort((a, b) => num(a.urutan) - num(b.urutan)).map((k) => [k.id, k.nama]);

function panelRoute(re, fn) {
  route(re, async (params, q, cur) => {
    if (!Api.token) { location.hash = '#/login'; return; }
    app(panelShell(loading(), ''));
    await loadPublic();
    if (!cur()) return;
    await fn(params, q, cur);
  }, { auth: true });
}
const needAdmin = () => { if (!isAdmin()) { location.hash = '#/panel'; return true; } return false; };
const needStaff = () => { if (!isStaff()) { location.hash = '#/panel'; return true; } return false; };

/* ============================ Ringkasan ============================ */
panelRoute(/^\/panel$/, async () => {
  const d = await Api.post('dashboard');
  await loadPublic(true);
  const pl = d.pemain, b = d.batas;
  const pct = (n, m) => Math.min(100, Math.round((n / m) * 100));
  app(panelShell(html`
    <div class="page-h"><div><h1>Halo, ${(Api.user.nama || '').split(' ')[0]}</h1><p>${isStaff() ? 'Ringkasan seluruh kompetisi.' : 'Ringkasan pemain klub Anda.'}</p></div>
      <div class="row gap"><button class="btn primary" data-act="player-new">${ico('plus', 16)} Tambah pemain</button></div></div>
    <div class="grid g4">
      <a class="stat link" href="#/panel/pemain"><b>${pl.total}</b><span>Total pemain</span></a>
      <a class="stat link" href="#/panel/pemain?status=menunggu"><b>${pl.menunggu}</b><span>Menunggu verifikasi</span></a>
      <a class="stat link" href="#/panel/pemain?status=terverifikasi"><b>${pl.terverifikasi}</b><span>Terverifikasi</span></a>
      <a class="stat link" href="#/panel/pemain?status=ditolak"><b>${pl.ditolak}</b><span>Ditolak</span></a>
    </div>
    ${isStaff() && d.dok_menunggu ? html`<div class="notice warn mt">${ico('alert', 16)} ${d.dok_menunggu} dokumen menunggu pemeriksaan. <a href="#/panel/verifikasi"><b>Buka antrean verifikasi →</b></a></div>` : ''}
    <div class="grid g2 mt-lg">
      <div class="card"><div class="card-h"><h3>${isStaff() ? 'Tim per kategori' : 'Tim klub Anda'}</h3><span class="tiny faint">maks. ${b.max_pemain} pemain/tim</span></div>
        ${d.tim.length ? [...d.tim].sort((x, y) => String((S.kat[x.kategori_id] || {}).nama).localeCompare(String((S.kat[y.kategori_id] || {}).nama)) || String(x.klub).localeCompare(String(y.klub))).slice(0, isStaff() ? 30 : 99).map((t) => html`<div style="padding:8px 0;border-bottom:1px solid var(--line-2)"><div class="row between small"><span><b>${t.klub}</b> <span class="faint">· ${(S.kat[t.kategori_id] || {}).nama}</span></span><span class="num">${t.pemain}/${b.max_pemain}</span></div><div class="prog mt" style="margin-top:6px ${t.pemain >= b.max_pemain ? '' : ''}"><i style="width:${pct(t.pemain, b.max_pemain)}%"></i></div></div>`) : empty('Belum ada tim.', 'users')}
        ${isStaff() && d.tim.length > 30 ? html`<p class="tiny faint mt">Menampilkan 30 dari ${d.tim.length} tim.</p>` : ''}</div>
      <div class="card"><div class="card-h"><h3>Kategori</h3><span class="tiny faint">${b.min_tim}–${b.max_tim} klub per kategori</span></div>
        ${d.kategori.length ? d.kategori.map((k) => { const low = k.jumlah_tim < b.min_tim; return html`<div style="padding:8px 0;border-bottom:1px solid var(--line-2)"><div class="row between small"><b>${k.nama}</b><span class="row gap">${low ? html`<span class="badge warn">Kurang dari ${b.min_tim} klub</span>` : ''}<span class="num">${k.jumlah_tim}/${b.max_tim}</span></span></div><div class="prog ${low ? 'warn' : ''}" style="margin-top:6px"><i style="width:${pct(k.jumlah_tim, b.max_tim)}%"></i></div></div>`; }) : empty('Belum ada kategori.', 'trophy')}
        ${isAdmin() ? html`<a class="btn sm mt" href="#/panel/kompetisi">Kelola kategori & klub</a>` : ''}</div>
    </div>`, '#/panel'));
});

/* ============================ Pemain: daftar ============================ */
const PP = { q: '', kategori_id: '', klub_id: '', status: '', page: 1, per: 25, last: null };
panelRoute(/^\/panel\/pemain$/, async (_, q) => {
  if (q.status !== undefined) { PP.status = q.status; PP.page = 1; }
  app(panelShell(html`
    <div class="page-h"><div><h1>Pemain</h1><p id="pp-sum"></p></div>
      <div class="row gap wrap-r"><button class="btn" data-act="player-export">${ico('download', 16)} Ekspor CSV</button><button class="btn" data-act="player-import">${ico('upload', 16)} Impor CSV</button><button class="btn primary" data-act="player-new">${ico('plus', 16)} Tambah pemain</button></div></div>
    <div class="filters" style="grid-template-columns:1.6fr repeat(3,1fr)">
      <div class="input-ico">${ico('search', 18)}<input class="input" data-input="pp-q" value="${PP.q}" placeholder="Cari nama atau NIK…" aria-label="Cari"></div>
      <select class="input" data-change="pp" name="kategori_id" aria-label="Kategori">${selOpts(katOpts(), PP.kategori_id, 'Semua kategori')}</select>
      ${isStaff() ? html`<select class="input" data-change="pp" name="klub_id" aria-label="Klub">${selOpts(klubOpts(), PP.klub_id, 'Semua klub')}</select>` : html`<div></div>`}
      <select class="input" data-change="pp" name="status" aria-label="Status">${selOpts([['menunggu', 'Menunggu'], ['terverifikasi', 'Terverifikasi'], ['ditolak', 'Ditolak']], PP.status, 'Semua status')}</select></div>
    <div class="card flat" id="pp-tbl">${loading()}</div>`, '#/panel/pemain'));
  await loadPlayerTable();
});
INPUT['pp-q'] = debounce((el) => { PP.q = el.value; PP.page = 1; loadPlayerTable(); }, 300);
CHANGE['pp'] = (el) => { PP[el.name] = el.value; PP.page = 1; loadPlayerTable(); };
ACT['pp-page'] = (el) => { PP.page = Number(el.dataset.p); loadPlayerTable(); };
function dokChips(p) {
  const by = {}; (p.dok || []).forEach((d) => { by[d.jenis] = d; });
  const list = dokWajib().concat(DOK_ALL.filter((j) => by[j] && !dokWajib().includes(j)));
  return html`<span class="docs">${list.map((j) => { const d = by[j]; const c = !d ? '' : d.status === 'terverifikasi' ? 'ok' : d.status === 'ditolak' ? 'bad' : 'warn'; return html`<span class="dk ${c}" title="${DOK_LBL[j]}: ${d ? d.status : 'belum ada'}">${j}</span>`; })}</span>`;
}
async function loadPlayerTable() {
  const box = $('#pp-tbl'); if (!box) return;
  try {
    const r = await Api.post('pemain_list', { q: PP.q, kategori_id: PP.kategori_id, klub_id: PP.klub_id, status: PP.status, page: PP.page, per: PP.per });
    if (!$('#pp-tbl')) return;
    const pages = Math.max(1, Math.ceil(r.total / PP.per));
    $('#pp-sum').textContent = r.total + ' pemain' + (isStaff() ? '' : ' di klub Anda');
    box.innerHTML = ser(r.rows.length ? html`<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Pemain</th><th>Klub · Kategori</th><th>Posisi</th><th>Dokumen</th><th>Status</th></tr></thead><tbody>
      ${r.rows.map((p) => html`<tr><td class="nolabel"><a class="who" href="#/panel/pemain/${p.id}">${avatar(p, 'sm')}<div><b>${p.nama}</b><small class="num">${p.nik}</small></div></a></td>
        <td data-l="Klub">${klubName(p.tim_id)} <span class="faint">· ${(S.kat[p.kategori_id] || {}).nama || ''}</span></td><td data-l="Posisi">${p.posisi} <span class="faint">#${p.no_punggung}</span></td><td data-l="Dokumen">${dokChips(p)}</td><td data-l="Status">${statusBadge(p.status)}</td></tr>`)}</tbody></table></div>
      <div class="pager"><span>Halaman ${PP.page} dari ${pages}</span><span class="row gap"><button class="btn sm" data-act="pp-page" data-p="${PP.page - 1}" ${PP.page <= 1 ? 'disabled' : ''}>Sebelumnya</button><button class="btn sm" data-act="pp-page" data-p="${PP.page + 1}" ${PP.page >= pages ? 'disabled' : ''}>Berikutnya</button></span></div>`
      : empty('Tidak ada pemain yang cocok. Klik “Tambah pemain” untuk mulai mendaftarkan.', 'users'));
  } catch (e) { box.innerHTML = ser(empty(e.message, 'alert')); }
}

/* ============================ Pemain: formulir ============================ */
function timOptions() {
  const mine = Api.user.role === 'pelatih' ? S.data.tim.filter((t) => t.klub_id === Api.user.klub_id) : S.data.tim;
  const byKat = {}; mine.forEach((t) => { (byKat[t.kategori_id] = byKat[t.kategori_id] || []).push(t); });
  return Object.keys(byKat).sort((a, b) => num((S.kat[a] || {}).urutan) - num((S.kat[b] || {}).urutan)).map((kid) => ({ kat: S.kat[kid], tims: byKat[kid].sort((a, b) => klubName(a.id).localeCompare(klubName(b.id))) }));
}
function playerForm(p) {
  p = p || {};
  const groups = timOptions();
  if (!groups.length) return html`<div class="notice warn">Belum ada tim yang bisa dipilih. ${isAdmin() ? 'Daftarkan klub ke kategori dulu di menu Kategori & klub.' : 'Hubungi admin untuk mendaftarkan klub Anda ke sebuah kategori.'}</div>`;
  const lockNik = p.id && Api.user.role === 'pelatih';
  return html`<form data-form="player" data-id="${p.id || ''}"><div class="form-grid">
    <div class="field full"><label>Tim (kategori)</label><select class="input" name="tim_id" required>${p.id ? '' : html`<option value="">Pilih…</option>`}${groups.map((g) => html`<optgroup label="${g.kat ? g.kat.nama : ''}">${g.tims.map((t) => html`<option value="${t.id}" ${p.tim_id === t.id ? 'selected' : ''}>${klubName(t.id)}</option>`)}</optgroup>`)}</select></div>
    <div class="field"><label>NIK (16 digit)</label><input class="input num" name="nik" inputmode="numeric" maxlength="16" value="${p.nik || ''}" ${lockNik ? 'disabled' : 'required'} autocomplete="off">${lockNik ? html`<span class="hint">NIK hanya dapat diubah oleh admin/operator.</span>` : html`<span class="hint">Kunci unik: satu NIK hanya boleh terdaftar sekali.</span>`}</div>
    <div class="field"><label>Nama lengkap</label><input class="input" name="nama" value="${p.nama || ''}" required maxlength="80"></div>
    <div class="field"><label>Tempat lahir</label><input class="input" name="tempat_lahir" value="${p.tempat_lahir || ''}" maxlength="60"></div>
    <div class="field"><label>Tanggal lahir</label><input class="input" type="date" name="tgl_lahir" value="${p.tgl_lahir || ''}" required></div>
    <div class="field"><label>Jenis kelamin</label><select class="input" name="jenis_kelamin" required><option value="">Pilih…</option><option value="L" ${p.jenis_kelamin === 'L' ? 'selected' : ''}>Laki-laki</option><option value="P" ${p.jenis_kelamin === 'P' ? 'selected' : ''}>Perempuan</option></select></div>
    <div class="field"><label>Posisi</label><select class="input" name="posisi" required><option value="">Pilih…</option>${['Kiper', 'Anchor', 'Flank', 'Pivot'].map((x) => html`<option ${p.posisi === x ? 'selected' : ''}>${x}</option>`)}</select></div>
    <div class="field"><label>Nomor punggung</label><input class="input" type="number" name="no_punggung" min="1" max="99" value="${p.no_punggung ?? ''}" required></div>
    <div class="field"><label>Kaki dominan</label><select class="input" name="kaki">${['Kanan', 'Kiri', 'Dua kaki'].map((x) => html`<option ${(p.kaki || 'Kanan') === x ? 'selected' : ''}>${x}</option>`)}</select></div>
    <div class="field"><label>Tinggi (cm)</label><input class="input" type="number" name="tinggi" min="80" max="230" value="${p.tinggi ?? ''}"></div>
    <div class="field"><label>Berat (kg)</label><input class="input" type="number" name="berat" min="15" max="200" value="${p.berat ?? ''}"></div>
    <div class="field full"><label>Foto pemain</label><input class="input" type="file" name="foto" accept="image/jpeg,image/png,image/webp" style="height:auto;padding:8px"><span class="hint">Opsional. Otomatis dipotong persegi dan dikecilkan.</span></div>
  </div><div class="row end gap mt"><button type="button" class="btn" data-act="close-modal">Batal</button><button class="btn primary" id="pf-save">${p.id ? 'Simpan perubahan' : 'Simpan pemain'}</button></div></form>`;
}
ACT['player-new'] = () => openModal('Tambah pemain', playerForm(), { wide: true });
ACT['player-edit'] = async (el) => {
  const p = await busy(el, () => Api.post('pemain_get', { id: el.dataset.id })); if (p) openModal('Ubah data pemain', playerForm(p), { wide: true });
};
FORMS['player'] = async (f) => {
  const btn = $('#pf-save'), id = f.dataset.id;
  await busy(btn, async () => {
    const data = {}; ['tim_id', 'nik', 'nama', 'tempat_lahir', 'tgl_lahir', 'jenis_kelamin', 'posisi', 'no_punggung', 'kaki', 'tinggi', 'berat'].forEach((k) => { if (f[k] && !f[k].disabled) data[k] = f[k].value; });
    if (id) data.id = id;
    const body = { data };
    const file = f.foto.files[0];
    if (file) { btn.textContent = 'Memproses foto…'; body.foto = await resizeImage(file, 480, 0.85, true); }
    btn.textContent = 'Menyimpan…';
    const r = await Api.post('pemain_save', body);
    closeModal();
    toast(id ? 'Data pemain diperbarui.' : 'Pemain tersimpan. Lengkapi dokumen untuk verifikasi.');
    (r.warnings || []).forEach((w) => toast(w, 'warn'));
    await refreshData();
    if (!id) location.hash = '#/panel/pemain/' + r.id; else render(true);
  });
};

/* ============================ Pemain: detail & dokumen ============================ */
panelRoute(/^\/panel\/pemain\/([^/]+)$/, async ([id]) => {
  const p = await Api.post('pemain_get', { id });
  const by = {}; p.dok.forEach((d) => { by[d.jenis] = d; });
  const wajib = dokWajib();
  const k = S.klub[p.klub_id], kat = S.kat[p.kategori_id];
  app(panelShell(html`
    <a class="back" href="#/panel/pemain">${ico('chevron', 14)} Daftar pemain</a>
    <div class="grid g2" style="align-items:start">
      <div class="card"><div class="row gap-lg wrap-r">${avatar(p, 'xl')}<div class="grow"><h1 style="font-size:24px">${p.nama}</h1><div class="chips mt" style="margin-top:8px">${statusBadge(p.status)}<span class="chip">${k ? k.nama : ''}</span><span class="chip">${kat ? kat.nama : ''}</span></div></div></div>
        ${p.catatan ? html`<div class="notice ${p.status === 'ditolak' ? 'bad' : 'warn'} mt">${p.catatan}</div>` : ''}
        <div class="kv"><div><span>NIK</span><b class="num">${p.nik}</b></div><div><span>Tempat, tanggal lahir</span><b>${p.tempat_lahir ? p.tempat_lahir + ', ' : ''}${tglIndo(p.tgl_lahir)}</b></div><div><span>Jenis kelamin</span><b>${p.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</b></div><div><span>Posisi · No.</span><b>${p.posisi} · ${p.no_punggung}</b></div><div><span>Kaki dominan</span><b>${p.kaki}</b></div><div><span>Tinggi / berat</span><b>${p.tinggi || '–'} cm / ${p.berat || '–'} kg</b></div></div>
        <div class="row gap wrap-r mt-lg"><button class="btn" data-act="player-edit" data-id="${p.id}">${ico('edit', 16)} Ubah</button>
          ${p.status === 'terverifikasi' ? html`<a class="btn" href="#/pemain/${p.id}" target="_blank" rel="noopener">${ico('eye', 16)} Lihat profil publik</a>` : ''}
          ${!(Api.user.role === 'pelatih' && p.status === 'terverifikasi') ? html`<button class="btn" style="color:var(--bad)" data-act="player-del" data-id="${p.id}" data-n="${p.nama}">${ico('trash', 16)} Hapus</button>` : ''}</div>
        ${isStaff() ? html`<div class="mt-lg" style="border-top:1px solid var(--line);padding-top:16px"><div class="lbl mb">Keputusan verifikasi</div><div class="row gap wrap-r">
          <button class="btn primary" data-act="pl-status" data-id="${p.id}" data-s="terverifikasi" ${p.status === 'terverifikasi' ? 'disabled' : ''}>${ico('check', 16)} Verifikasi pemain</button>
          <button class="btn" data-act="pl-status" data-id="${p.id}" data-s="ditolak" ${p.status === 'ditolak' ? 'disabled' : ''}>${ico('x', 16)} Tolak</button>
          ${p.status !== 'menunggu' ? html`<button class="btn ghost" data-act="pl-status" data-id="${p.id}" data-s="menunggu">Kembalikan ke menunggu</button>` : ''}</div>
          <p class="hint mt">Pemain hanya tampil di situs publik setelah terverifikasi. Dokumen wajib: ${wajib.map((j) => DOK_LBL[j]).join(', ') || '—'}.</p></div>` : ''}</div>
      <div class="card"><div class="card-h"><h3>Dokumen</h3><span class="tiny faint">PDF, JPG, atau PNG · maks. 6 MB</span></div>
        <div class="notice mb">Dokumen disimpan privat dan tidak pernah tampil di situs publik.</div>
        ${DOK_ALL.map((j) => { const d = by[j]; return html`<div style="padding:12px 0;border-bottom:1px solid var(--line-2)"><div class="row between gap wrap-r"><div><b>${DOK_LBL[j]}</b> ${wajib.includes(j) ? html`<span class="tiny faint">· wajib</span>` : html`<span class="tiny faint">· opsional</span>`}
          <div class="small muted">${d ? html`${statusBadge(d.status)} <span class="faint">${d.nama_file || ''}</span>` : 'Belum diunggah'}</div>${d && d.catatan ? html`<div class="small" style="color:var(--bad);margin-top:3px">${d.catatan}</div>` : ''}</div>
          <div class="row gap wrap-r">${d && d.ada_file ? html`<button class="btn sm" data-act="dok-view" data-id="${d.id}">${ico('eye', 14)} Lihat</button>` : ''}
            <button class="btn sm" data-act="dok-pick" data-j="${j}">${ico('upload', 14)} ${d ? 'Ganti' : 'Unggah'}</button>
            ${d && isStaff() ? html`<button class="btn sm" data-act="dok-set" data-id="${d.id}" data-s="terverifikasi" ${d.status === 'terverifikasi' ? 'disabled' : ''}>Setujui</button><button class="btn sm" data-act="dok-set" data-id="${d.id}" data-s="ditolak">Tolak</button>` : ''}</div></div>
          <input type="file" class="hide" id="dok-${j}" data-change="dok-file" data-j="${j}" data-p="${p.id}" accept="application/pdf,image/jpeg,image/png"></div>`; })}</div>
    </div>`, '#/panel/pemain'));
});
ACT['dok-pick'] = (el) => $('#dok-' + el.dataset.j).click();
CHANGE['dok-file'] = async (el) => {
  const file = el.files[0]; if (!file) return;
  await busy(null, async () => {
    if (file.size > 12 * 1024 * 1024) throw new Error('Berkas terlalu besar. Maksimal 6 MB.');
    let mime = file.type, data;
    if (/^image\//.test(mime)) { const r = await resizeImage(file, 1800, 0.82, false); mime = r.mime; data = r.data; } else if (mime === 'application/pdf') { if (file.size > 6 * 1024 * 1024) throw new Error('PDF melebihi 6 MB. Kompres dulu atau gunakan foto.'); data = await fileToB64(file); } else throw new Error('Format harus PDF, JPG, atau PNG.');
    toast('Mengunggah…');
    await Api.post('dok_upload', { pemain_id: el.dataset.p, jenis: el.dataset.j, mime, nama: file.name, data });
    toast('Dokumen terunggah.'); render(true);
  });
  el.value = '';
};
ACT['dok-view'] = async (el) => {
  const w = window.open('', '_blank');
  if (w) w.document.write('<p style="font-family:sans-serif;padding:20px">Memuat dokumen…</p>');
  const r = await busy(el, () => Api.post('dok_get', { id: el.dataset.id }));
  if (!r) { if (w) w.close(); return; }
  const bin = atob(r.data), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([buf], { type: r.mime }));
  if (w) w.location.href = url; else { const a = document.createElement('a'); a.href = url; a.download = r.nama; a.click(); }
};
ACT['dok-set'] = async (el) => {
  let catatan = '';
  if (el.dataset.s === 'ditolak') { catatan = await askReason('Tolak dokumen', 'Alasan penolakan'); if (!catatan) return; }
  const r = await busy(el, () => Api.post('dok_status', { id: el.dataset.id, status: el.dataset.s, catatan })); if (r) { toast('Status dokumen diperbarui.'); render(true); }
};
ACT['pl-status'] = async (el) => {
  let catatan = '';
  if (el.dataset.s === 'ditolak') { catatan = await askReason('Tolak pemain', 'Alasan penolakan'); if (!catatan) return; }
  const r = await busy(el, () => Api.post('pemain_verifikasi', { id: el.dataset.id, status: el.dataset.s, catatan }));
  if (r) { toast('Status pemain diperbarui.'); await refreshData(); render(true); }
};
ACT['player-del'] = async (el) => {
  if (!(await confirmBox(`Hapus pemain <b>${esc(el.dataset.n)}</b> beserta dokumen dan statistiknya? Tindakan ini tidak dapat dibatalkan.`, 'Hapus pemain'))) return;
  const r = await busy(el, () => Api.post('pemain_hapus', { id: el.dataset.id }));
  if (r) { toast('Pemain dihapus.'); await refreshData(); location.hash = '#/panel/pemain'; }
};

/* ============================ Impor & ekspor CSV ============================ */
const CSV_COLS = ['nik', 'nama', 'tempat_lahir', 'tgl_lahir', 'jenis_kelamin', 'posisi', 'no_punggung', 'kaki', 'tinggi', 'berat', 'kategori', 'klub'];
ACT['player-export'] = async (el) => {
  const r = await busy(el, () => Api.post('pemain_list', { q: PP.q, kategori_id: PP.kategori_id, klub_id: PP.klub_id, status: PP.status, per: 0 })); if (!r) return;
  const rows = [['NIK', 'Nama', 'Tempat lahir', 'Tanggal lahir', 'JK', 'Posisi', 'No', 'Kaki', 'Tinggi', 'Berat', 'Kategori', 'Klub', 'Status', 'Dokumen']].concat(r.rows.map((p) => [p.nik, p.nama, p.tempat_lahir, p.tgl_lahir, p.jenis_kelamin, p.posisi, p.no_punggung, p.kaki, p.tinggi, p.berat, (S.kat[p.kategori_id] || {}).nama, klubName(p.tim_id), p.status, (p.dok || []).map((d) => d.jenis + ':' + d.status).join(' ')]));
  // NIK diberi tanda kutip petik agar Excel tidak mengubahnya menjadi angka ilmiah
  rows.forEach((r2, i) => { if (i) r2[0] = '\t' + r2[0]; });
  downloadText('pemain-' + todayStr() + '.csv', csvBuild(rows));
  toast(r.rows.length + ' pemain diekspor.');
};
ACT['player-import'] = () => openModal('Impor pemain dari CSV', html`
  <p class="muted small">Unduh templat, isi di Excel/Google Sheets, simpan sebagai <b>CSV</b>, lalu unggah. Maksimal 500 baris. Kolom <b>kategori</b> dan <b>klub</b> harus sama persis dengan nama di sistem${Api.user.role === 'pelatih' ? ' (kolom klub diabaikan: otomatis klub Anda)' : ''}.</p>
  <div class="row gap wrap-r mt"><button class="btn" data-act="csv-template">${ico('download', 16)} Unduh templat</button></div>
  <div class="field mt"><label>Berkas CSV</label><input class="input" type="file" id="csv-file" accept=".csv,text/csv" data-change="csv-pick" style="height:auto;padding:8px"></div>
  <div id="csv-info" class="mt"></div>`, { wide: true });
ACT['csv-template'] = () => {
  const k = katAktif()[0], kl = Api.user.role === 'pelatih' ? S.klub[Api.user.klub_id] : S.data.klub[0];
  downloadText('templat-impor-pemain.csv', csvBuild([CSV_COLS, ['6471011505140001', 'Contoh Nama Pemain', 'Balikpapan', '2014-05-15', 'L', 'Anchor', '7', 'Kanan', '150', '40', k ? k.nama : 'U-12 Putra', kl ? kl.nama : 'Nama Klub']]));
};
let CSV_ROWS = [];
function normDate(s) {
  s = String(s || '').trim(); let m;
  if ((m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s))) return `${m[3]}-${('0' + m[2]).slice(-2)}-${('0' + m[1]).slice(-2)}`;
  return s;
}
CHANGE['csv-pick'] = async (el) => {
  const file = el.files[0]; if (!file) return;
  const info = $('#csv-info');
  try {
    const rows = csvParse(await file.text());
    if (rows.length < 2) throw new Error('Berkas kosong atau hanya berisi judul kolom.');
    const head = rows[0].map((h) => String(h).trim().toLowerCase().replace(/\s+/g, '_'));
    const miss = ['nik', 'nama', 'tgl_lahir', 'jenis_kelamin', 'posisi', 'no_punggung'].concat(Api.user.role === 'pelatih' ? ['kategori'] : ['kategori', 'klub']).filter((c) => !head.includes(c));
    if (miss.length) throw new Error('Kolom wajib belum ada: ' + miss.join(', ') + '.');
    if (rows.length - 1 > 500) throw new Error('Maksimal 500 baris per impor (berkas Anda ' + (rows.length - 1) + ').');
    CSV_ROWS = rows.slice(1).map((r) => { const o = {}; head.forEach((h, i) => { o[h] = String(r[i] ?? '').replace(/^[\t']+/, '').trim(); }); o.tgl_lahir = normDate(o.tgl_lahir); return o; });
    const sci = CSV_ROWS.filter((r) => /e\+/i.test(r.nik)).length;
    info.innerHTML = ser(html`<div class="notice">${CSV_ROWS.length} baris siap diimpor.</div>${sci ? html`<div class="notice bad mt">${sci} NIK berformat angka ilmiah (mis. 6.47E+15). Di Excel, format kolom NIK sebagai <b>Teks</b> sebelum menyimpan.</div>` : ''}
      <div class="row end mt"><button class="btn primary" id="csv-go" data-act="csv-go">${ico('upload', 16)} Impor ${CSV_ROWS.length} pemain</button></div>`);
  } catch (e) { CSV_ROWS = []; info.innerHTML = ser(html`<div class="notice bad">${e.message}</div>`); }
};
ACT['csv-go'] = async (el) => {
  const info = $('#csv-info'); el.disabled = true;
  let ok = 0; const gagal = [], warn = [];
  try {
    for (let i = 0; i < CSV_ROWS.length; i += 100) {
      info.firstElementChild.textContent = `Mengimpor ${Math.min(i + 100, CSV_ROWS.length)} dari ${CSV_ROWS.length}…`;
      const r = await Api.post('import_pemain', { rows: CSV_ROWS.slice(i, i + 100) });
      ok += r.tersimpan; r.gagal.forEach((g) => gagal.push(Object.assign({}, g, { baris: g.baris + i }))); r.peringatan.forEach((w) => warn.push(Object.assign({}, w, { baris: w.baris + i })));
    }
  } catch (e) { toast(e.message, 'err'); }
  await refreshData();
  info.innerHTML = ser(html`<div class="notice ${gagal.length ? 'warn' : ''}"><b>${ok} pemain</b> berhasil diimpor${gagal.length ? `, ${gagal.length} baris gagal` : ''}.</div>
    ${gagal.length ? html`<div class="tbl-wrap mt" style="max-height:240px;overflow:auto"><table class="tbl"><thead><tr><th>Baris</th><th>Nama</th><th>Alasan</th></tr></thead><tbody>${gagal.map((g) => html`<tr><td>${g.baris}</td><td>${g.nama}</td><td style="color:var(--bad)">${g.error}</td></tr>`)}</tbody></table></div>
      <div class="row end mt"><button class="btn sm" data-act="csv-errors">${ico('download', 14)} Unduh daftar gagal</button></div>` : ''}
    ${warn.length ? html`<details class="mt small"><summary>${warn.length} peringatan</summary>${warn.map((w) => html`<div>Baris ${w.baris} (${w.nama}): ${w.pesan}</div>`)}</details>` : ''}`);
  window.__csvFail = gagal; CSV_ROWS = [];
  if (location.hash.startsWith('#/panel/pemain') && !location.hash.includes('/pemain/')) loadPlayerTable();
};
ACT['csv-errors'] = () => downloadText('impor-gagal.csv', csvBuild([['Baris', 'Nama', 'Alasan']].concat((window.__csvFail || []).map((g) => [g.baris, g.nama, g.error]))));

/* ============================ Verifikasi ============================ */
panelRoute(/^\/panel\/verifikasi$/, async () => {
  if (needStaff()) return;
  const [a, b] = await Promise.all([Api.post('pemain_list', { status: 'menunggu', per: 0 }), Api.post('pemain_list', { status: 'ditolak', per: 0 })]);
  const rows = a.rows.concat(b.rows), wajib = dokWajib();
  const ready = (p) => wajib.every((j) => (p.dok || []).some((d) => d.jenis === j && d.status === 'terverifikasi'));
  const pend = (p) => (p.dok || []).filter((d) => d.status === 'menunggu').length;
  rows.sort((x, y) => pend(y) - pend(x) || byNama(x, y));
  app(panelShell(html`<div class="page-h"><div><h1>Antrean verifikasi</h1><p>${a.total} menunggu · ${b.total} ditolak. Urut: dokumen yang perlu diperiksa lebih dulu.</p></div></div>
    <div class="card flat">${rows.length ? html`<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Pemain</th><th>Klub · Kategori</th><th>Dokumen</th><th>Status</th><th></th></tr></thead><tbody>
      ${rows.map((p) => html`<tr><td class="nolabel"><a class="who" href="#/panel/pemain/${p.id}">${avatar(p, 'sm')}<div><b>${p.nama}</b><small>${tglIndo(p.tgl_lahir)}</small></div></a></td><td data-l="Klub">${klubName(p.tim_id)} <span class="faint">· ${(S.kat[p.kategori_id] || {}).nama}</span></td>
        <td data-l="Dokumen">${dokChips(p)} ${pend(p) ? html`<span class="tiny faint">${pend(p)} perlu diperiksa</span>` : ''}</td><td data-l="Status">${statusBadge(p.status)}</td>
        <td class="r nolabel"><a class="btn sm ${ready(p) ? 'primary' : ''}" href="#/panel/pemain/${p.id}">${ready(p) ? 'Siap diverifikasi' : 'Periksa'}</a></td></tr>`)}</tbody></table></div>` : empty('Tidak ada pemain yang menunggu. Semua sudah beres.', 'shield')}</div>`, '#/panel/verifikasi'));
});

/* ============================ Kategori, klub, tim ============================ */
panelRoute(/^\/panel\/kompetisi$/, async () => {
  if (needAdmin()) return;
  const d = S.data, ks = katOpts();
  const tabel = (kid) => d.tim.filter((t) => t.kategori_id === kid).sort((a, b) => klubName(a.id).localeCompare(klubName(b.id)));
  app(panelShell(html`
    <div class="page-h"><div><h1>Kategori & klub</h1><p>Maksimal 10 kategori. Tiap kategori berisi ${4}–${20} klub; tiap klub maksimal 30 pemain per kategori.</p></div></div>
    <div class="card"><div class="card-h"><h3>Kategori (${d.kategori.length}/10)</h3><button class="btn sm primary" data-act="kat-edit" ${d.kategori.length >= 10 ? 'disabled' : ''}>${ico('plus', 14)} Tambah kategori</button></div>
      ${d.kategori.length ? [...d.kategori].sort((a, b) => num(a.urutan) - num(b.urutan)).map((k) => { const tims = tabel(k.id), low = tims.length < 4, full = tims.length >= 20; return html`
        <details style="border-top:1px solid var(--line-2);padding:10px 0"><summary class="row between gap wrap-r" style="cursor:pointer;list-style:none"><span class="row gap"><b>${k.nama}</b><span class="tiny faint">${k.jenis_kelamin}${k.batas_lahir ? ' · lahir ≥ ' + tglIndo(k.batas_lahir) : ''}</span>${Number(k.aktif) === 0 ? html`<span class="badge">Nonaktif</span>` : ''}</span>
          <span class="row gap">${low ? html`<span class="badge warn">Kurang dari 4 klub</span>` : ''}<span class="badge ${full ? 'bad' : ''}">${tims.length}/20 klub</span></span></summary>
          <div class="mt">${tims.length ? html`<div class="chips">${tims.map((t) => html`<span class="chip">${cmark(klubOfTim(t.id))} ${klubName(t.id)}<button class="icon-btn" style="width:22px;height:22px" data-act="tim-del" data-id="${t.id}" data-n="${klubName(t.id)}" aria-label="Keluarkan ${klubName(t.id)}">${ico('x', 14)}</button></span>`)}</div>` : html`<p class="small muted">Belum ada klub di kategori ini.</p>`}
            <div class="row gap wrap-r mt"><select class="input" style="max-width:260px" id="add-${k.id}" aria-label="Tambah klub">${selOpts(klubOpts().filter((o) => !tims.some((t) => t.klub_id === o[0])), '', 'Pilih klub untuk ditambahkan…')}</select><button class="btn sm primary" data-act="tim-add" data-k="${k.id}" ${full ? 'disabled' : ''}>${ico('plus', 14)} Daftarkan</button>
              <span style="flex:1"></span><button class="btn sm" data-act="kat-edit" data-id="${k.id}">${ico('edit', 14)} Ubah</button><button class="btn sm" style="color:var(--bad)" data-act="kat-del" data-id="${k.id}" data-n="${k.nama}">${ico('trash', 14)}</button></div></div></details>`; }) : empty('Belum ada kategori. Mulai dengan menambahkan kategori pertama.', 'trophy')}</div>
    <div class="card mt-lg"><div class="card-h"><h3>Klub (${d.klub.length})</h3><button class="btn sm primary" data-act="klub-edit">${ico('plus', 14)} Tambah klub</button></div>
      ${d.klub.length ? html`<div class="grid g3">${[...d.klub].sort(byNama).map((k) => html`<div class="row gap" style="padding:10px;border:1px solid var(--line-2);border-radius:var(--r-sm)">${cmark(k, 'lg')}<div class="grow"><b>${k.nama}</b><div class="tiny muted">${k.kota || ''} · ${d.tim.filter((t) => t.klub_id === k.id).length} kategori</div></div>
        <button class="icon-btn" data-act="klub-edit" data-id="${k.id}" aria-label="Ubah">${ico('edit', 16)}</button><button class="icon-btn" style="color:var(--bad)" data-act="klub-del" data-id="${k.id}" data-n="${k.nama}" aria-label="Hapus">${ico('trash', 16)}</button></div>`)}</div>` : empty('Belum ada klub.', 'building')}</div>`, '#/panel/kompetisi'));
});
ACT['kat-edit'] = (el) => {
  const k = el.dataset.id ? S.kat[el.dataset.id] : {};
  openModal(k.id ? 'Ubah kategori' : 'Tambah kategori', html`<form data-form="kat" data-id="${k.id || ''}"><div class="form-grid">
    <div class="field full"><label>Nama kategori</label><input class="input" name="nama" value="${k.nama || ''}" placeholder="mis. U-12 Putra" required maxlength="40"></div>
    <div class="field"><label>Jenis</label><select class="input" name="jenis_kelamin">${['Putra', 'Putri', 'Campuran'].map((x) => html`<option ${(k.jenis_kelamin || 'Putra') === x ? 'selected' : ''}>${x}</option>`)}</select></div>
    <div class="field"><label>Lahir pada/setelah</label><input class="input" type="date" name="batas_lahir" value="${k.batas_lahir || ''}"><span class="hint">Batas usia kategori. Kosongkan jika tanpa batas.</span></div>
    <div class="field"><label>Urutan tampil</label><input class="input" type="number" name="urutan" min="1" value="${k.urutan || ''}"></div>
    <label class="check" style="align-self:end;padding-bottom:10px"><input type="checkbox" name="aktif" ${Number(k.aktif) === 0 ? '' : 'checked'}> Aktif di situs publik</label>
  </div><div class="row end gap mt"><button type="button" class="btn" data-act="close-modal">Batal</button><button class="btn primary" id="kat-save">Simpan</button></div></form>`);
};
FORMS['kat'] = async (f) => {
  await busy($('#kat-save'), async () => {
    await Api.post('kategori_save', { data: { id: f.dataset.id || undefined, nama: f.nama.value, jenis_kelamin: f.jenis_kelamin.value, batas_lahir: f.batas_lahir.value, urutan: f.urutan.value, aktif: f.aktif.checked ? 1 : 0 } });
    closeModal(); toast('Kategori tersimpan.'); await refreshData(); render(true);
  });
};
ACT['kat-del'] = async (el) => {
  if (!(await confirmBox(`Hapus kategori <b>${esc(el.dataset.n)}</b>?`, 'Hapus'))) return;
  if (await busy(el, () => Api.post('kategori_hapus', { id: el.dataset.id }))) { toast('Kategori dihapus.'); await refreshData(); render(true); }
};
ACT['tim-add'] = async (el) => {
  const sel = $('#add-' + el.dataset.k); if (!sel.value) { toast('Pilih klub terlebih dahulu.', 'warn'); return; }
  if (await busy(el, () => Api.post('tim_save', { klub_id: sel.value, kategori_id: el.dataset.k }))) { toast('Klub didaftarkan.'); await refreshData(); render(true); }
};
ACT['tim-del'] = async (el) => {
  if (!(await confirmBox(`Keluarkan <b>${esc(el.dataset.n)}</b> dari kategori ini?`, 'Keluarkan'))) return;
  if (await busy(el, () => Api.post('tim_hapus', { id: el.dataset.id }))) { toast('Klub dikeluarkan dari kategori.'); await refreshData(); render(true); }
};
ACT['klub-edit'] = (el) => {
  const k = el.dataset.id ? S.klub[el.dataset.id] : {};
  openModal(k.id ? 'Ubah klub' : 'Tambah klub', html`<form data-form="klub" data-id="${k.id || ''}"><div class="form-grid">
    <div class="field full"><label>Nama klub</label><input class="input" name="nama" value="${k.nama || ''}" required maxlength="60"></div>
    <div class="field"><label>Singkatan</label><input class="input" name="singkatan" value="${k.singkatan || ''}" maxlength="5" placeholder="mis. BMD"></div>
    <div class="field"><label>Kota</label><input class="input" name="kota" value="${k.kota || ''}" maxlength="40"></div>
    <div class="field full"><label>Logo</label><input class="input" type="file" name="logo" accept="image/jpeg,image/png,image/webp" style="height:auto;padding:8px"></div>
  </div><div class="row end gap mt"><button type="button" class="btn" data-act="close-modal">Batal</button><button class="btn primary" id="klub-save">Simpan</button></div></form>`);
};
FORMS['klub'] = async (f) => {
  await busy($('#klub-save'), async () => {
    const body = { data: { id: f.dataset.id || undefined, nama: f.nama.value, singkatan: f.singkatan.value, kota: f.kota.value } };
    if (f.logo.files[0]) body.logo = await resizeImage(f.logo.files[0], 400, 0.9, true);
    await Api.post('klub_save', body); closeModal(); toast('Klub tersimpan.'); await refreshData(); render(true);
  });
};
ACT['klub-del'] = async (el) => {
  if (!(await confirmBox(`Hapus klub <b>${esc(el.dataset.n)}</b>?`, 'Hapus'))) return;
  if (await busy(el, () => Api.post('klub_hapus', { id: el.dataset.id }))) { toast('Klub dihapus.'); await refreshData(); render(true); }
};

/* ============================ Pertandingan & statistik ============================ */
const MP = { kat: '' };
panelRoute(/^\/panel\/pertandingan$/, async () => {
  if (needStaff()) return;
  if (!MP.kat || !S.kat[MP.kat]) MP.kat = (katAktif()[0] || {}).id || '';
  const ms = S.data.pertandingan.filter((m) => m.kategori_id === MP.kat).sort(byWaktu);
  app(panelShell(html`<div class="page-h"><div><h1>Pertandingan</h1><p>Jadwal, skor, dan statistik pemain.</p></div><button class="btn primary" data-act="match-edit">${ico('plus', 16)} Tambah pertandingan</button></div>
    <div class="chips scroll mb">${katOpts().map((k) => html`<button class="chip ${MP.kat === k[0] ? 'on' : ''}" data-act="mp-kat" data-id="${k[0]}">${k[1]}</button>`)}</div>
    <div class="card flat">${ms.length ? html`<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Waktu</th><th>Pertandingan</th><th class="c">Skor</th><th>Status</th><th></th></tr></thead><tbody>
      ${ms.map((m) => html`<tr><td data-l="Waktu">${tglIndo(m.tanggal)} <span class="faint">${m.jam || ''}</span></td><td data-l="Laga"><b>${klubName(m.tim_a)}</b> vs <b>${klubName(m.tim_b)}</b><div class="tiny faint">${[m.babak, m.tempat].filter(Boolean).join(' · ')}</div></td>
        <td class="c num" data-l="Skor">${m.status === 'selesai' ? m.skor_a + ' – ' + m.skor_b : '–'}</td><td data-l="Status"><span class="badge ${m.status === 'selesai' ? 'ok' : m.status === 'ditunda' ? 'bad' : ''}">${m.status}</span></td>
        <td class="r nolabel"><span class="row gap end"><button class="btn sm" data-act="stat-edit" data-id="${m.id}" ${m.status !== 'selesai' ? 'disabled title="Isi skor dulu"' : ''}>${ico('chart', 14)} Statistik</button><button class="btn sm" data-act="match-edit" data-id="${m.id}">${ico('edit', 14)}</button><button class="icon-btn" style="color:var(--bad)" data-act="match-del" data-id="${m.id}" aria-label="Hapus">${ico('trash', 16)}</button></span></td></tr>`)}</tbody></table></div>` : empty('Belum ada pertandingan di kategori ini.', 'calendar')}</div>`, '#/panel/pertandingan'));
});
ACT['mp-kat'] = (el) => { MP.kat = el.dataset.id; render(true); };
function matchTeamOpts(kid, sel) {
  const tims = S.data.tim.filter((t) => t.kategori_id === kid).sort((a, b) => klubName(a.id).localeCompare(klubName(b.id)));
  return html`<option value="">Pilih klub…</option>${tims.map((t) => html`<option value="${t.id}" ${sel === t.id ? 'selected' : ''}>${klubName(t.id)}</option>`)}`;
}
ACT['match-edit'] = (el) => {
  const m = el.dataset.id ? S.mt[el.dataset.id] : { kategori_id: MP.kat, status: 'terjadwal', tanggal: todayStr() };
  openModal(m.id ? 'Ubah pertandingan' : 'Tambah pertandingan', html`<form data-form="match" data-id="${m.id || ''}"><div class="form-grid">
    <div class="field full"><label>Kategori</label><select class="input" name="kategori_id" data-change="mf-kat" ${m.id ? 'disabled' : ''}>${selOpts(katOpts(), m.kategori_id)}</select></div>
    <div class="field"><label>Tim A</label><select class="input" name="tim_a" required>${matchTeamOpts(m.kategori_id, m.tim_a)}</select></div>
    <div class="field"><label>Tim B</label><select class="input" name="tim_b" required>${matchTeamOpts(m.kategori_id, m.tim_b)}</select></div>
    <div class="field"><label>Tanggal</label><input class="input" type="date" name="tanggal" value="${m.tanggal || ''}" required></div>
    <div class="field"><label>Jam</label><input class="input" type="time" name="jam" value="${m.jam || ''}"></div>
    <div class="field"><label>Babak/pekan</label><input class="input" name="babak" value="${m.babak || ''}" placeholder="mis. Pekan 1" maxlength="30"></div>
    <div class="field"><label>Tempat</label><input class="input" name="tempat" value="${m.tempat || ''}" maxlength="60"></div>
    <div class="field"><label>Status</label><select class="input" name="status" data-change="mf-status">${['terjadwal', 'selesai', 'ditunda'].map((x) => html`<option ${m.status === x ? 'selected' : ''}>${x}</option>`)}</select></div>
    <div class="field" id="mf-skor" style="${m.status === 'selesai' ? '' : 'visibility:hidden'}"><label>Skor A – B</label><div class="row gap"><input class="input" type="number" name="skor_a" min="0" max="99" value="${m.skor_a ?? ''}"><input class="input" type="number" name="skor_b" min="0" max="99" value="${m.skor_b ?? ''}"></div></div>
  </div><div class="row end gap mt"><button type="button" class="btn" data-act="close-modal">Batal</button><button class="btn primary" id="mf-save">Simpan</button></div></form>`);
};
CHANGE['mf-kat'] = (el) => { const f = el.form; f.tim_a.innerHTML = ser(matchTeamOpts(el.value)); f.tim_b.innerHTML = ser(matchTeamOpts(el.value)); };
CHANGE['mf-status'] = (el) => { $('#mf-skor').style.visibility = el.value === 'selesai' ? '' : 'hidden'; };
FORMS['match'] = async (f) => {
  await busy($('#mf-save'), async () => {
    const id = f.dataset.id, kid = id ? S.mt[id].kategori_id : f.kategori_id.value;
    await Api.post('pertandingan_save', { data: { id: id || undefined, kategori_id: kid, tim_a: f.tim_a.value, tim_b: f.tim_b.value, tanggal: f.tanggal.value, jam: f.jam.value, babak: f.babak.value, tempat: f.tempat.value, status: f.status.value, skor_a: f.skor_a.value, skor_b: f.skor_b.value } });
    closeModal(); toast('Pertandingan tersimpan.'); await refreshData(); render(true);
  });
};
ACT['match-del'] = async (el) => {
  if (!(await confirmBox('Hapus pertandingan ini beserta statistiknya?', 'Hapus'))) return;
  if (await busy(el, () => Api.post('pertandingan_hapus', { id: el.dataset.id }))) { toast('Pertandingan dihapus.'); await refreshData(); render(true); }
};
ACT['stat-edit'] = async (el) => {
  const m = S.mt[el.dataset.id];
  const data = await busy(el, async () => {
    const [a, b, s] = await Promise.all([Api.post('pemain_list', { tim_id: m.tim_a, status: 'terverifikasi', per: 0 }), Api.post('pemain_list', { tim_id: m.tim_b, status: 'terverifikasi', per: 0 }), Api.post('statistik_get', { pertandingan_id: m.id })]);
    return { a: a.rows, b: b.rows, s: mapBy(s.rows, 'pemain_id') };
  }); if (!data) return;
  const sect = (tid, rows, key) => html`<h4 style="margin:14px 0 4px">${klubName(tid)} <span class="tiny faint">· skor ${key === 'a' ? m.skor_a : m.skor_b}</span></h4>
    <div class="statrow h"><span>Pemain</span><span>Gol</span><span>Ast</span><span>Kng</span><span>Mrh</span><span>Mnt</span></div>
    ${rows.length ? [...rows].sort(byNama).map((p) => { const s = data.s[p.id] || {}; const inp = (n, mx) => html`<input class="input num" type="number" min="0" max="${mx}" name="${n}" value="${s[n] || ''}" placeholder="0" aria-label="${n} ${p.nama}">`; return html`<div class="statrow" data-pid="${p.id}"><span class="small"><b>${p.nama}</b> <span class="faint">#${p.no_punggung}</span></span>${inp('gol', 30)}${inp('assist', 30)}${inp('kuning', 2)}${inp('merah', 1)}${inp('menit', 60)}</div>`; }) : html`<p class="small muted mt">Belum ada pemain terverifikasi di tim ini.</p>`}`;
  openModal('Statistik pertandingan', html`<form data-form="stat" data-id="${m.id}"><p class="small muted mb">${klubName(m.tim_a)} ${m.skor_a} – ${m.skor_b} ${klubName(m.tim_b)} · hanya pemain terverifikasi yang dapat dicatat. Kosongkan baris yang tidak bermain.</p>
    ${sect(m.tim_a, data.a, 'a')}${sect(m.tim_b, data.b, 'b')}<div class="row end gap mt"><button type="button" class="btn" data-act="close-modal">Batal</button><button class="btn primary" id="st-save">Simpan statistik</button></div></form>`, { wide: true, noFocus: true });
};
FORMS['stat'] = async (f) => {
  await busy($('#st-save'), async () => {
    const rows = $$('.statrow[data-pid]', f).map((r) => { const o = { pemain_id: r.dataset.pid }; $$('input', r).forEach((i) => { o[i.name] = i.value; }); return o; });
    const r = await Api.post('statistik_save', { pertandingan_id: f.dataset.id, rows });
    closeModal(); toast(r.tersimpan + ' baris statistik tersimpan.'); (r.warnings || []).forEach((w) => toast(w, 'warn')); await refreshData(); render(true);
  });
};

/* ============================ Pengguna ============================ */
panelRoute(/^\/panel\/pengguna$/, async () => {
  if (needAdmin()) return;
  const r = await Api.post('pengguna_list');
  app(panelShell(html`<div class="page-h"><div><h1>Pengguna</h1><p>Admin mengelola semuanya; operator mengelola kompetisi dan verifikasi; pelatih hanya mengurus pemain klubnya.</p></div><button class="btn primary" data-act="user-edit">${ico('plus', 16)} Tambah pengguna</button></div>
    <div class="card flat"><div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Pengguna</th><th>Peran</th><th>Klub</th><th>Status</th><th></th></tr></thead><tbody>
    ${r.rows.map((u) => html`<tr><td class="nolabel"><b>${u.nama}</b><div class="tiny faint">@${u.username}</div></td><td data-l="Peran"><span class="badge ${u.role === 'admin' ? 'ok' : ''}">${ROLE_LBL[u.role]}</span></td><td data-l="Klub">${u.klub_id ? (S.klub[u.klub_id] || {}).nama : '–'}</td><td data-l="Status">${Number(u.aktif) ? html`<span class="badge ok">Aktif</span>` : html`<span class="badge bad">Nonaktif</span>`}</td>
      <td class="r nolabel"><span class="row gap end"><button class="btn sm" data-act="user-edit" data-id="${u.id}" data-u='${JSON.stringify(u)}'>${ico('edit', 14)}</button><button class="btn sm" data-act="user-reset" data-id="${u.id}" data-n="${u.nama}">${ico('key', 14)} Reset</button><button class="icon-btn" style="color:var(--bad)" data-act="user-del" data-id="${u.id}" data-n="${u.nama}" aria-label="Hapus">${ico('trash', 16)}</button></span></td></tr>`)}</tbody></table></div></div>`, '#/panel/pengguna'));
});
function showPassword(title, pw, who) {
  openModal(title, html`<p class="small muted">Password untuk <b>${who}</b> hanya ditampilkan sekali. Salin dan berikan kepada yang bersangkutan.</p>
    <div class="row gap mt"><input class="input num" id="pw-show" value="${pw}" readonly style="font-weight:700;letter-spacing:.05em"><button class="btn" data-act="pw-copy">Salin</button></div><div class="row end mt"><button class="btn primary" data-act="close-modal">Selesai</button></div>`, { noFocus: true });
}
ACT['pw-copy'] = async () => { const i = $('#pw-show'); i.select(); try { await navigator.clipboard.writeText(i.value); toast('Password disalin.'); } catch (e) { document.execCommand('copy'); toast('Password disalin.'); } };
ACT['user-edit'] = (el) => {
  const u = el.dataset.u ? JSON.parse(el.dataset.u) : { role: 'pelatih', aktif: 1 };
  openModal(u.id ? 'Ubah pengguna' : 'Tambah pengguna', html`<form data-form="user" data-id="${u.id || ''}"><div class="form-grid">
    <div class="field"><label>Nama</label><input class="input" name="nama" value="${u.nama || ''}" required></div>
    <div class="field"><label>Username</label><input class="input" name="username" value="${u.username || ''}" required pattern="[a-z0-9._-]{3,30}" autocapitalize="none"><span class="hint">Huruf kecil, angka, titik, strip.</span></div>
    <div class="field"><label>Peran</label><select class="input" name="role" data-change="user-role">${['pelatih', 'operator', 'admin'].map((x) => html`<option value="${x}" ${u.role === x ? 'selected' : ''}>${ROLE_LBL[x]}</option>`)}</select></div>
    <div class="field" id="u-klub" style="${u.role === 'pelatih' ? '' : 'visibility:hidden'}"><label>Klub</label><select class="input" name="klub_id">${selOpts(klubOpts(), u.klub_id, 'Pilih klub…')}</select></div>
    ${u.id ? '' : html`<div class="field full"><label>Password awal</label><input class="input" name="password" minlength="8" placeholder="Kosongkan agar dibuat acak otomatis"></div>`}
    <label class="check"><input type="checkbox" name="aktif" ${Number(u.aktif) ? 'checked' : ''}> Akun aktif</label>
  </div><div class="row end gap mt"><button type="button" class="btn" data-act="close-modal">Batal</button><button class="btn primary" id="u-save">Simpan</button></div></form>`);
};
CHANGE['user-role'] = (el) => { $('#u-klub').style.visibility = el.value === 'pelatih' ? '' : 'hidden'; };
FORMS['user'] = async (f) => {
  await busy($('#u-save'), async () => {
    const r = await Api.post('pengguna_save', { data: { id: f.dataset.id || undefined, nama: f.nama.value, username: f.username.value, role: f.role.value, klub_id: f.klub_id.value, aktif: f.aktif.checked ? 1 : 0, password: f.password ? f.password.value : '' } });
    closeModal(); toast('Pengguna tersimpan.');
    if (r.password) showPassword('Akun dibuat', r.password, f.username.value);
    render(true);
  });
};
ACT['user-reset'] = async (el) => {
  if (!(await confirmBox(`Buat password baru untuk <b>${esc(el.dataset.n)}</b>? Password lama langsung tidak berlaku.`, 'Reset password', false))) return;
  const r = await busy(el, () => Api.post('pengguna_reset', { id: el.dataset.id })); if (r) showPassword('Password baru', r.password, el.dataset.n);
};
ACT['user-del'] = async (el) => {
  if (!(await confirmBox(`Hapus akun <b>${esc(el.dataset.n)}</b>?`, 'Hapus'))) return;
  if (await busy(el, () => Api.post('pengguna_hapus', { id: el.dataset.id }))) { toast('Akun dihapus.'); render(true); }
};

/* ============================ Pengaturan tampilan & aturan ============================ */
const SWATCH = ['#0f766e', '#1d4ed8', '#7c3aed', '#be123c', '#c2410c', '#15803d', '#0f172a', '#ca8a04'];
panelRoute(/^\/panel\/pengaturan$/, async () => {
  if (needAdmin()) return;
  const s = settings();
  app(panelShell(html`<div class="page-h"><div><h1>Tampilan & aturan</h1><p>Perubahan tampil langsung sebagai pratinjau; klik Simpan agar berlaku untuk semua pengunjung.</p></div></div>
    <form data-form="settings" class="grid g2" style="align-items:start">
      <div class="card"><div class="card-h"><h3>Identitas liga</h3></div><div class="form-grid">
        <div class="field full"><label>Nama liga</label><input class="input" name="nama_liga" value="${s.nama_liga}" required maxlength="60" data-input="theme-live"></div>
        <div class="field full"><label>Tagline</label><input class="input" name="tagline" value="${s.tagline}" maxlength="160"></div>
        <div class="field"><label>Musim</label><input class="input" name="musim" value="${s.musim}" maxlength="20"></div>
        <div class="field"><label>Kontak (footer)</label><input class="input" name="kontak" value="${s.kontak}" maxlength="160"></div>
        <div class="field full"><label>Teks footer</label><input class="input" name="footer" value="${s.footer}" maxlength="160"></div>
        <div class="field full"><label>Logo liga</label><div class="row gap">${logoMark()}<input class="input" type="file" name="logo" accept="image/jpeg,image/png,image/webp" style="height:auto;padding:8px"></div>${s.logo_id ? html`<label class="check mt"><input type="checkbox" name="hapus_logo"> Hapus logo saat ini</label>` : ''}</div></div></div>
      <div class="col" style="gap:14px"><div class="card"><div class="card-h"><h3>Tampilan</h3></div><div class="form-grid">
        <div class="field full"><label>Warna aksen</label><div class="row gap wrap-r"><div class="swatches">${SWATCH.map((c) => html`<button type="button" class="sw ${s.warna_aksen.toLowerCase() === c ? 'on' : ''}" style="background:${c}" data-act="sw" data-c="${c}" aria-label="${c}"></button>`)}</div><input type="color" name="warna_aksen" value="${s.warna_aksen}" data-input="theme-live" aria-label="Pilih warna sendiri"></div></div>
        <div class="field"><label>Font</label><select class="input" name="font" data-change="theme-live">${Object.keys(FONTS).map((x) => html`<option ${s.font === x ? 'selected' : ''}>${x}</option>`)}</select></div>
        <div class="field"><label>Sudut</label><select class="input" name="bentuk" data-change="theme-live">${[['tajam', 'Tajam'], ['sedang', 'Sedang'], ['bulat', 'Bulat']].map((o) => html`<option value="${o[0]}" ${s.bentuk === o[0] ? 'selected' : ''}>${o[1]}</option>`)}</select></div></div></div>
        <div class="card"><div class="card-h"><h3>Aturan dokumen</h3></div><p class="small muted mb">Dokumen yang harus terverifikasi sebelum pemain bisa diverifikasi.</p><div class="row gap-lg wrap-r">${DOK_ALL.map((j) => html`<label class="check"><input type="checkbox" name="dok_${j}" ${dokWajib().includes(j) ? 'checked' : ''}> ${DOK_LBL[j]}</label>`)}</div></div>
        <div class="row end gap"><button type="button" class="btn" data-act="theme-reset">Batalkan pratinjau</button><button class="btn primary" id="set-save">Simpan pengaturan</button></div></div>
    </form>`, '#/panel/pengaturan'));
});
function liveTheme(f) { applyThemeValues({ warna_aksen: f.warna_aksen.value, font: f.font.value, bentuk: f.bentuk.value, nama_liga: f.nama_liga.value }); }
INPUT['theme-live'] = (el) => liveTheme(el.form); CHANGE['theme-live'] = (el) => liveTheme(el.form);
ACT['sw'] = (el) => { const f = el.closest('form'); f.warna_aksen.value = el.dataset.c; $$('.sw', f).forEach((b) => b.classList.toggle('on', b === el)); liveTheme(f); };
ACT['theme-reset'] = () => { applyTheme(); render(true); };
FORMS['settings'] = async (f) => {
  await busy($('#set-save'), async () => {
    const data = { nama_liga: f.nama_liga.value, tagline: f.tagline.value, musim: f.musim.value, kontak: f.kontak.value, footer: f.footer.value, warna_aksen: f.warna_aksen.value, font: f.font.value, bentuk: f.bentuk.value, dok_wajib: DOK_ALL.filter((j) => f['dok_' + j].checked).join(','), hapus_logo: f.hapus_logo && f.hapus_logo.checked };
    const body = { data }; if (f.logo.files[0]) body.logo = await resizeImage(f.logo.files[0], 400, 0.9, false);
    await Api.post('pengaturan_save', body); toast('Pengaturan tersimpan.'); await refreshData(); render(true);
  });
};

/* ============================ Log & akun ============================ */
panelRoute(/^\/panel\/log$/, async () => {
  if (needAdmin()) return;
  const r = await Api.post('log_list');
  app(panelShell(html`<div class="page-h"><div><h1>Log aktivitas</h1><p>300 aktivitas terakhir.</p></div></div><div class="card flat">${r.rows.length ? html`<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Detail</th></tr></thead><tbody>${r.rows.map((l) => html`<tr><td data-l="Waktu" class="num">${String(l.waktu).replace('T', ' ')}</td><td data-l="Pengguna">${l.pengguna}</td><td data-l="Aksi"><span class="badge">${l.aksi}</span></td><td data-l="Detail">${l.detail}</td></tr>`)}</tbody></table></div>` : empty('Belum ada aktivitas.', 'list')}</div>`, '#/panel/log'));
});
panelRoute(/^\/panel\/akun$/, async () => {
  const u = Api.user;
  app(panelShell(html`<div class="page-h"><div><h1>Akun saya</h1></div></div><div class="card" style="max-width:480px"><div class="row gap mb"><span class="avatar lg">${initials(u.nama)}</span><div><h3>${u.nama}</h3><div class="small muted">@${u.username} · ${ROLE_LBL[u.role]}${u.klub_id && S.klub[u.klub_id] ? ' · ' + S.klub[u.klub_id].nama : ''}</div></div></div>
    <form data-form="pw" class="col" style="gap:14px"><h3>Ganti password</h3><div class="field"><label>Password saat ini</label><input class="input" type="password" name="lama" autocomplete="current-password" required></div><div class="field"><label>Password baru</label><input class="input" type="password" name="baru" minlength="8" autocomplete="new-password" required><span class="hint">Minimal 8 karakter.</span></div><button class="btn primary" id="pw-save">Simpan password</button></form></div>`, '#/panel/akun'));
});
FORMS['pw'] = async (f) => {
  if (await busy($('#pw-save'), () => Api.post('ganti_password', { lama: f.lama.value, baru: f.baru.value }))) { toast('Password diganti.'); f.reset(); }
};
