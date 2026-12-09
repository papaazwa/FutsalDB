/* FutsalDB — halaman publik (tanpa login). */
'use strict';

const PUB_NAV = [['#/', 'Beranda', 'home'], ['#/pemain', 'Pemain', 'users'], ['#/klub', 'Klub', 'building'], ['#/jadwal', 'Jadwal & Hasil', 'calendar'], ['#/klasemen', 'Klasemen', 'trophy'], ['#/statistik', 'Statistik', 'chart']];

function publicShell(content, active) {
  const s = settings();
  return html`
    <header class="topbar"><div class="wrap bar">
      <a class="brand" href="#/" aria-label="Beranda">${logoMark()}<span>${s.nama_liga || 'FutsalDB'}</span></a>
      <nav class="nav" id="nav">${PUB_NAV.map((n) => html`<a href="${n[0]}" class="${n[0] === active ? 'on' : ''}">${n[1]}</a>`)}</nav>
      <div class="bar-right">
        <a class="btn sm ${Api.token ? 'primary' : ''}" href="${Api.token ? '#/panel' : '#/login'}">${ico(Api.token ? 'sliders' : 'user', 16)}<span class="hide-s">${Api.token ? 'Panel' : 'Masuk'}</span></a>
        <button class="icon-btn burger" data-act="nav-toggle" aria-label="Menu">${ico('menu', 22)}</button>
      </div>
    </div></header>
    <main class="wrap page" id="view">${content}</main>
    <footer class="foot"><div class="wrap"><span>${s.footer || '© ' + new Date().getFullYear() + ' ' + (s.nama_liga || '')}</span><span>${s.kontak || ''}</span></div></footer>`;
}
ACT['nav-toggle'] = () => $('#nav').classList.toggle('open');
document.addEventListener('click', (e) => { if (e.target.closest('.nav a')) { const n = $('#nav'); if (n) n.classList.remove('open'); } });

function katChips(onAct = 'set-kat', all = false) {
  const ks = katAktif();
  if (ks.length < 2 && !all) return '';
  return html`<div class="chips scroll" role="tablist">${all ? html`<button class="chip ${!S.katId ? 'on' : ''}" data-act="${onAct}" data-id="">Semua</button>` : ''}${ks.map((k) => html`<button class="chip ${S.katId === k.id ? 'on' : ''}" data-act="${onAct}" data-id="${k.id}" role="tab">${k.nama}</button>`)}</div>`;
}
ACT['set-kat'] = (el) => { S.katId = el.dataset.id; try { localStorage.setItem('fdb_kat', S.katId); } catch (e) { /* abaikan */ } render(true); };

const POS_ORDER = { Kiper: 0, Anchor: 1, Flank: 2, Pivot: 3 };
function playerCard(p) {
  const k = klubOfTim(p.tim_id), kat = katOfTim(p.tim_id);
  return html`<a class="pc" href="#/pemain/${p.id}">
    ${avatar(p, 'md')}<div class="grow"><div class="nm">${p.nama}</div>
    <div class="sub">${k ? k.nama : ''}${kat ? ' · ' + kat.nama : ''}</div>
    <div class="meta"><span class="tag">${p.posisi}</span>${p.tgl_lahir ? html`<span class="tag n">${umurDari(p.tgl_lahir)} th</span>` : ''}</div></div>
    <span class="no">${p.no_punggung !== '' ? p.no_punggung : ''}</span></a>`;
}
function matchRow(m, detail) {
  const a = S.tim[m.tim_a], b = S.tim[m.tim_b];
  const ka = a && S.klub[a.klub_id], kb = b && S.klub[b.klub_id];
  const done = m.status === 'selesai';
  const sc = done ? html`<div class="sc">${m.skor_a} – ${m.skor_b}</div>` : html`<div class="sc vs">${m.status === 'ditunda' ? 'DITUNDA' : 'VS'}</div>`;
  const head = html`<div class="when"><b>${m.jam || '--:--'}</b>${m.tempat || ''}</div>
    <div class="tm">${cmark(ka)}<span>${ka ? ka.nama : '?'}</span></div>${sc}<div class="tm b"><span>${kb ? kb.nama : '?'}</span>${cmark(kb)}</div>`;
  if (!detail) return html`<a class="match nodet" href="#/jadwal"><div class="sum">${head}</div></a>`;
  const rows = S.data.statistik.filter((r) => r.pertandingan_id === m.id && (num(r.gol) || num(r.kuning) || num(r.merah)) && S.pm[r.pemain_id]);
  if (!done || !rows.length) return html`<div class="match nodet"><div class="sum">${head}</div></div>`;
  const side = (tid) => rows.filter((r) => S.pm[r.pemain_id].tim_id === tid).map((r) => {
    const p = S.pm[r.pemain_id];
    return html`<div><a href="#/pemain/${p.id}"><b>${p.nama}</b></a> ${num(r.gol) ? '⚽ ' + r.gol : ''} ${num(r.kuning) ? '🟨' : ''}${num(r.merah) ? '🟥' : ''}</div>`;
  });
  return html`<details class="match"><summary>${head}</summary><div class="det"><div><h4>${ka ? ka.nama : ''}</h4>${side(m.tim_a)}</div><div><h4>${kb ? kb.nama : ''}</h4>${side(m.tim_b)}</div></div></details>`;
}
const byWaktu = (a, b) => (a.tanggal + (a.jam || '')).localeCompare(b.tanggal + (b.jam || ''));

/* ============================ Beranda ============================ */
route(/^\/?$/, async () => {
  app(publicShell(skeleton(6), '#/'));
  await loadPublic();
  const s = settings(), d = S.data;
  const hariIni = todayStr();
  const std = S.katId ? standings(S.katId).slice(0, 5) : [];
  const mendatang = d.pertandingan.filter((m) => m.status !== 'selesai' && m.tanggal >= hariIni && (!S.katId || m.kategori_id === S.katId)).sort(byWaktu).slice(0, 4);
  const hasil = d.pertandingan.filter((m) => m.status === 'selesai' && (!S.katId || m.kategori_id === S.katId)).sort((a, b) => byWaktu(b, a)).slice(0, 4);
  const scorers = topBy(S.katId, 'gol', 5);
  app(publicShell(html`
    <section class="hero"><h1>${s.nama_liga}</h1><p>${s.tagline}${s.musim ? ' · Musim ' + s.musim : ''}</p>
      <form class="hero-search" data-form="home-search"><div class="input-ico grow">${ico('search', 18)}<input class="input" name="q" placeholder="Cari nama pemain atau klub…" aria-label="Cari pemain"></div><button class="btn primary">Cari</button></form></section>
    <div class="grid g4 mt-lg">
      <a class="stat link" href="#/pemain"><b>${d.pemain.length}</b><span>Pemain terverifikasi</span></a>
      <a class="stat link" href="#/klub"><b>${d.klub.length}</b><span>Klub</span></a>
      <a class="stat link" href="#/klasemen"><b>${katAktif().length}</b><span>Kategori</span></a>
      <a class="stat link" href="#/jadwal"><b>${d.pertandingan.filter((m) => m.status === 'selesai').length}</b><span>Pertandingan selesai</span></a>
    </div>
    <div class="mt-lg">${katChips()}</div>
    <div class="grid g2 mt">
      <div class="card flat"><div class="card-h" style="padding:16px 18px 0"><h3>Klasemen${S.katId ? ' ' + S.kat[S.katId].nama : ''}</h3><a class="small muted" href="#/klasemen">Lihat semua</a></div>
        ${std.length ? standingTable(std, true) : empty('Belum ada klasemen.', 'trophy')}</div>
      <div class="card"><div class="card-h"><h3>Pertandingan berikutnya</h3><a class="small muted" href="#/jadwal">Jadwal</a></div>
        ${mendatang.length ? mendatang.map((m) => html`<div class="day">${hariIni === m.tanggal ? 'Hari ini' : hariIndo(m.tanggal)}</div>${matchRow(m)}`) : empty('Tidak ada jadwal mendatang.', 'calendar')}</div>
      <div class="card"><div class="card-h"><h3>Hasil terbaru</h3><a class="small muted" href="#/jadwal">Semua hasil</a></div>
        ${hasil.length ? hasil.map((m) => html`<div class="day">${hariIndo(m.tanggal)}</div>${matchRow(m)}`) : empty('Belum ada hasil.', 'calendar')}</div>
      <div class="card"><div class="card-h"><h3>Top skor</h3><a class="small muted" href="#/statistik">Statistik</a></div>
        ${scorers.length ? scorers.map((p, i) => html`<a class="row gap" style="padding:8px 0;border-bottom:1px solid var(--line-2)" href="#/pemain/${p.id}"><span class="faint num" style="width:18px">${i + 1}</span>${avatar(p, 'sm')}<div class="grow"><b>${p.nama}</b><div class="tiny muted">${klubName(p.tim_id)}</div></div><b class="num">${statOf(p.id).gol}</b></a>`) : empty('Belum ada statistik gol.', 'chart')}</div>
    </div>`, '#/'));
});
FORMS['home-search'] = (f) => { location.hash = '#/pemain?q=' + encodeURIComponent(f.q.value.trim()); };

/* ============================ Daftar pemain ============================ */
function filterPlayers() {
  const f = S.pf, q = f.q.trim().toLowerCase();
  let rows = S.data.pemain.filter((p) => {
    const t = S.tim[p.tim_id]; if (!t) return false;
    if (f.kat && t.kategori_id !== f.kat) return false;
    if (f.klub && t.klub_id !== f.klub) return false;
    if (f.pos && p.posisi !== f.pos) return false;
    if (f.jk && p.jenis_kelamin !== f.jk) return false;
    if (q && !(p.nama.toLowerCase().includes(q) || klubName(p.tim_id).toLowerCase().includes(q))) return false;
    return true;
  });
  const sorts = {
    nama: byNama, no: (a, b) => num(a.no_punggung) - num(b.no_punggung) || byNama(a, b), posisi: (a, b) => POS_ORDER[a.posisi] - POS_ORDER[b.posisi] || byNama(a, b),
    gol: (a, b) => statOf(b.id).gol - statOf(a.id).gol || byNama(a, b), muda: (a, b) => String(b.tgl_lahir).localeCompare(String(a.tgl_lahir)) || byNama(a, b)
  };
  return rows.sort(sorts[f.sort] || byNama);
}
function playerListInner() {
  const rows = filterPlayers(), shown = rows.slice(0, S.pf.n);
  return html`<div class="small muted mb">${rows.length} pemain ditemukan</div>
    ${rows.length ? html`<div class="pgrid">${shown.map(playerCard)}</div>${rows.length > shown.length ? html`<div class="row end mt" style="justify-content:center"><button class="btn" data-act="more-players">Tampilkan lebih banyak (${rows.length - shown.length})</button></div>` : ''}` : empty('Tidak ada pemain yang cocok dengan filter.')}`;
}
route(/^\/pemain$/, async (_, q) => {
  app(publicShell(skeleton(8), '#/pemain'));
  await loadPublic();
  if (q.q !== undefined) S.pf = Object.assign({}, S.pf, { q: q.q, n: 24 });
  const f = S.pf, d = S.data;
  const sel = (name, label, opts) => html`<div class="field"><label class="sr">${label}</label><select class="input" data-change="pf" name="${name}" aria-label="${label}">${opts}</select></div>`;
  app(publicShell(html`
    <div class="page-h"><div><h1>Pemain</h1><p>Database pemain yang telah diverifikasi.</p></div></div>
    <div class="filters">
      <div class="field"><label class="sr">Cari</label><div class="input-ico">${ico('search', 18)}<input class="input" data-input="pf-q" value="${f.q}" placeholder="Cari nama pemain atau klub…" aria-label="Cari"></div></div>
      ${sel('kat', 'Kategori', html`<option value="">Semua kategori</option>${katAktif().map((k) => html`<option value="${k.id}" ${f.kat === k.id ? 'selected' : ''}>${k.nama}</option>`)}`)}
      ${sel('klub', 'Klub', html`<option value="">Semua klub</option>${[...d.klub].sort(byNama).map((k) => html`<option value="${k.id}" ${f.klub === k.id ? 'selected' : ''}>${k.nama}</option>`)}`)}
      ${sel('pos', 'Posisi', html`<option value="">Semua posisi</option>${['Kiper', 'Anchor', 'Flank', 'Pivot'].map((x) => html`<option ${f.pos === x ? 'selected' : ''}>${x}</option>`)}`)}
      ${sel('sort', 'Urutkan', html`${[['nama', 'Nama A–Z'], ['no', 'Nomor punggung'], ['posisi', 'Posisi'], ['gol', 'Gol terbanyak'], ['muda', 'Termuda']].map((o) => html`<option value="${o[0]}" ${f.sort === o[0] ? 'selected' : ''}>${o[1]}</option>`)}`)}
    </div>
    <div id="plist">${playerListInner()}</div>`, '#/pemain'));
});
INPUT['pf-q'] = debounce((el) => { S.pf.q = el.value; S.pf.n = 24; $('#plist').innerHTML = ser(playerListInner()); });
CHANGE['pf'] = (el) => { S.pf[el.name] = el.value; S.pf.n = 24; $('#plist').innerHTML = ser(playerListInner()); };
ACT['more-players'] = () => { S.pf.n += 24; $('#plist').innerHTML = ser(playerListInner()); };

/* ============================ Profil pemain ============================ */
function radarSvg(vals, labels, color = 'var(--accent)', vals2) {
  const n = vals.length, cx = 120, cy = 120, R = 78;
  const pt = (i, r) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const poly = (arr) => arr.map((v, i) => pt(i, R * Math.max(0.04, Math.min(1, v))).map((x) => x.toFixed(1)).join(',')).join(' ');
  const rings = [0.25, 0.5, 0.75, 1].map((k) => `<polygon points="${vals.map((_, i) => pt(i, R * k).map((x) => x.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--line)" stroke-width="1"/>`).join('');
  const axes = vals.map((_, i) => { const p = pt(i, R); return `<line x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="var(--line)"/>`; }).join('');
  const lbl = labels.map((t, i) => { const p = pt(i, R + 17); return `<text x="${p[0].toFixed(1)}" y="${(p[1] + 4).toFixed(1)}" text-anchor="${p[0] < cx - 4 ? 'end' : p[0] > cx + 4 ? 'start' : 'middle'}">${esc(t)}</text>`; }).join('');
  const second = vals2 ? `<polygon points="${poly(vals2)}" fill="#64748b" fill-opacity=".18" stroke="#64748b" stroke-width="2" stroke-linejoin="round"/>` : '';
  return raw(`<svg class="radar" viewBox="-24 0 288 240" role="img" aria-label="Grafik radar statistik">${rings}${axes}${second}<polygon points="${poly(vals)}" fill="${color}" fill-opacity=".2" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>${lbl}</svg>`);
}
function radarVals(p) {
  const kat = (S.tim[p.tim_id] || {}).kategori_id;
  const peers = S.data.pemain.filter((x) => (S.tim[x.tim_id] || {}).kategori_id === kat).map((x) => statOf(x.id));
  const mx = (f) => Math.max(1, ...peers.map(f));
  const s = statOf(p.id);
  const fair = (x) => (x.main ? Math.max(0, 1 - (x.kuning + 2 * x.merah) / (x.main * 2)) : 0);
  return [s.gol / mx((x) => x.gol), s.assist / mx((x) => x.assist), s.main / mx((x) => x.main), s.menit / mx((x) => x.menit), fair(s)];
}
const RADAR_LBL = ['Gol', 'Assist', 'Main', 'Menit', 'Fair play'];
function playerHistory(p) {
  const rows = S.data.statistik.filter((r) => r.pemain_id === p.id && S.mt[r.pertandingan_id] && S.mt[r.pertandingan_id].status === 'selesai');
  return rows.map((r) => ({ r, m: S.mt[r.pertandingan_id] })).sort((a, b) => byWaktu(b.m, a.m));
}
function printCard(p) {
  const k = klubOfTim(p.tim_id), kat = katOfTim(p.tim_id), s = statOf(p.id), st = settings();
  return html`<div class="pcard-holder"><div class="pcard"><div class="h"><span>${st.nama_liga}</span><span>${st.musim ? 'MUSIM ' + st.musim : ''}</span></div>
    <div class="b"><div class="ph"><b>${initials(p.nama)}</b>${p.foto_id ? html`<img src="${imgUrl(p.foto_id)}" alt="">` : ''}</div><div><div class="nm">${p.nama}</div><div class="sb">${k ? k.nama : ''} · ${kat ? kat.nama : ''}</div>
    <div class="kvs"><div><span>Posisi</span><b>${p.posisi}</b></div><div><span>No. punggung</span><b>${p.no_punggung}</b></div><div><span>Lahir</span><b>${tglIndo(p.tgl_lahir)}</b></div><div><span>Kaki</span><b>${p.kaki || '–'}</b></div></div></div></div>
    <div class="f"><div><b>${s.main}</b>MAIN</div><div><b>${s.gol}</b>GOL</div><div><b>${s.assist}</b>ASSIST</div><div><b>${s.kuning}</b>KUNING</div><div><b>${s.merah}</b>MERAH</div></div></div></div>`;
}
ACT['print-card'] = () => {
  document.body.classList.add('print-card');
  const done = () => { document.body.classList.remove('print-card'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 50);
};
route(/^\/pemain\/([^/]+)$/, async ([id]) => {
  app(publicShell(skeleton(3), '#/pemain'));
  await loadPublic();
  const p = S.pm[id];
  if (!p) { app(publicShell(html`<a class="back" href="#/pemain">${ico('chevron', 14)} Semua pemain</a>${empty('Pemain tidak ditemukan atau belum terverifikasi.', 'alert')}`, '#/pemain')); return; }
  const k = klubOfTim(p.tim_id), kat = katOfTim(p.tim_id), s = statOf(p.id), hist = playerHistory(p);
  const tinggi = p.tinggi ? p.tinggi + ' cm' : '–', berat = p.berat ? p.berat + ' kg' : '–';
  app(publicShell(html`
    <a class="back" href="#/pemain">${ico('chevron', 14)} Semua pemain</a>
    <div class="prof">
      <div class="col" style="gap:14px">
        <div class="card"><div class="prof-head">${avatar(p, 'xl')}<div><h1>${p.nama}</h1>
          <div class="chips mt" style="margin-top:10px">${k ? html`<a class="chip soft" href="#/klub/${k.id}">${k.nama}</a>` : ''}${kat ? html`<span class="chip">${kat.nama}</span>` : ''}<span class="chip">${p.posisi}</span></div></div>
          <div class="bignum" aria-label="Nomor punggung">${p.no_punggung}</div></div>
          <div class="kv"><div><span>Tanggal lahir</span><b>${tglIndo(p.tgl_lahir)} (${umurDari(p.tgl_lahir)} th)</b></div><div><span>Kaki dominan</span><b>${p.kaki || '–'}</b></div><div><span>Tinggi</span><b>${tinggi}</b></div><div><span>Berat</span><b>${berat}</b></div></div>
          <div class="row gap wrap-r mt"><a class="btn" href="#/bandingkan?a=${p.id}">${ico('swap', 16)} Bandingkan</a><button class="btn" data-act="print-card">${ico('printer', 16)} Cetak kartu</button></div></div>
        <div class="card"><div class="card-h"><h3>Riwayat pertandingan</h3></div>
          ${hist.length ? html`<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Tanggal</th><th>Pertandingan</th><th class="c">Gol</th><th class="c">Assist</th><th class="c">Kartu</th><th class="c">Menit</th></tr></thead><tbody>
            ${hist.map(({ r, m }) => html`<tr><td data-l="Tanggal">${tglIndo(m.tanggal)}</td><td data-l="Lawan">${klubName(m.tim_a)} <b class="num">${m.skor_a}–${m.skor_b}</b> ${klubName(m.tim_b)}</td><td class="c" data-l="Gol">${r.gol}</td><td class="c" data-l="Assist">${r.assist}</td><td class="c" data-l="Kartu">${num(r.kuning) ? '🟨' : ''}${num(r.merah) ? '🟥' : ''}${!num(r.kuning) && !num(r.merah) ? '–' : ''}</td><td class="c" data-l="Menit">${r.menit}'</td></tr>`)}</tbody></table></div>` : empty('Belum ada statistik pertandingan.', 'chart')}</div>
      </div>
      <div class="card"><div class="card-h"><h3>Statistik musim ini</h3></div>
        <div class="tiles"><div class="tile"><b>${s.main}</b><span>Main</span></div><div class="tile"><b>${s.gol}</b><span>Gol</span></div><div class="tile"><b>${s.assist}</b><span>Assist</span></div><div class="tile"><b>${s.menit}</b><span>Menit</span></div><div class="tile"><b>${s.kuning}</b><span>Kuning</span></div><div class="tile"><b>${s.merah}</b><span>Merah</span></div></div>
        <div class="mt-lg">${radarSvg(radarVals(p), RADAR_LBL)}<p class="tiny faint" style="text-align:center">Dibandingkan pemain lain di kategori yang sama</p></div></div>
    </div>
    ${printCard(p)}`, '#/pemain'));
});

/* ============================ Bandingkan ============================ */
route(/^\/bandingkan$/, async (_, q) => {
  app(publicShell(skeleton(2), '#/pemain'));
  await loadPublic();
  const a = S.pm[q.a], b = S.pm[q.b];
  const slot = (p, key) => p ? html`<div class="card"><div class="row gap">${avatar(p, 'lg')}<div class="grow"><a href="#/pemain/${p.id}"><h3>${p.nama}</h3></a><div class="small muted">${klubName(p.tim_id)} · ${p.posisi}</div><div class="small muted">${umurDari(p.tgl_lahir)} th${p.tinggi ? ' · ' + p.tinggi + ' cm' : ''}</div></div>
      <a class="icon-btn" href="#/bandingkan?${key === 'a' ? 'b=' + (b ? b.id : '') : 'a=' + (a ? a.id : '')}" aria-label="Ganti pemain">${ico('x')}</a></div></div>`
    : html`<div class="card pick"><div class="lbl mb">Pemain ${key === 'a' ? 'pertama' : 'kedua'}</div><div class="input-ico">${ico('search', 18)}<input class="input" data-input="pick" data-slot="${key}" placeholder="Cari nama pemain…" autocomplete="off"></div><div class="pick-res hide" id="pick-${key}"></div></div>`;
  const rows = a && b ? [['Main', statOf(a.id).main, statOf(b.id).main], ['Gol', statOf(a.id).gol, statOf(b.id).gol], ['Assist', statOf(a.id).assist, statOf(b.id).assist], ['Menit', statOf(a.id).menit, statOf(b.id).menit], ['Kuning', statOf(a.id).kuning, statOf(b.id).kuning, true], ['Merah', statOf(a.id).merah, statOf(b.id).merah, true]] : [];
  app(publicShell(html`
    <a class="back" href="#/pemain">${ico('chevron', 14)} Semua pemain</a>
    <div class="page-h"><div><h1>Bandingkan pemain</h1><p>Pilih dua pemain untuk melihat statistik berdampingan.</p></div></div>
    <div class="grid g2">${slot(a, 'a')}${slot(b, 'b')}</div>
    ${a && b ? html`<div class="grid g2 mt">
      <div class="card"><div class="cmp">${rows.map((r) => {
        const mx = Math.max(1, r[1], r[2]), better = (x, y) => (r[3] ? x < y : x > y);
        return html`<div class="v l ${better(r[1], r[2]) ? 'win' : ''}">${r[1]}</div><div class="lbl-c">${r[0]}</div><div class="v ${better(r[2], r[1]) ? 'win' : ''}">${r[2]}</div>
          <div class="cbar l"><i style="width:${(r[1] / mx) * 100}%"></i></div><div></div><div class="cbar b"><i style="width:${(r[2] / mx) * 100}%"></i></div>`;
      })}</div></div>
      <div class="card">${radarSvg(radarVals(a), RADAR_LBL, 'var(--accent)', radarVals(b))}<div class="row gap" style="justify-content:center"><span class="chip soft">${a.nama.split(' ')[0]}</span><span class="chip">${b.nama.split(' ')[0]}</span></div></div></div>` : ''}`, '#/pemain'));
});
INPUT['pick'] = debounce((el) => {
  const key = el.dataset.slot, box = $('#pick-' + key), q = el.value.trim().toLowerCase();
  if (q.length < 2) { box.classList.add('hide'); return; }
  const res = S.data.pemain.filter((p) => p.nama.toLowerCase().includes(q) || klubName(p.tim_id).toLowerCase().includes(q)).sort(byNama).slice(0, 8);
  box.classList.remove('hide');
  box.innerHTML = ser(res.length ? res.map((p) => html`<button data-act="pick-set" data-slot="${key}" data-id="${p.id}">${avatar(p, 'sm')}<span><b>${p.nama}</b><br><span class="tiny muted">${klubName(p.tim_id)} · ${p.posisi}</span></span></button>`) : html`<div class="empty small">Tidak ditemukan</div>`);
});
ACT['pick-set'] = (el) => {
  const { q } = parseHash(), n = Object.assign({}, q, { [el.dataset.slot]: el.dataset.id });
  location.hash = '#/bandingkan?' + new URLSearchParams(Object.fromEntries(Object.entries(n).filter(([, v]) => v))).toString();
};

/* ============================ Klub ============================ */
route(/^\/klub$/, async () => {
  app(publicShell(skeleton(6), '#/klub'));
  await loadPublic();
  const jml = {};
  S.data.pemain.forEach((p) => { const t = S.tim[p.tim_id]; if (t) jml[t.klub_id] = (jml[t.klub_id] || 0) + 1; });
  app(publicShell(html`<div class="page-h"><div><h1>Klub</h1><p>${S.data.klub.length} klub terdaftar di liga.</p></div></div>
    ${S.data.klub.length ? html`<div class="grid g3">${[...S.data.klub].sort(byNama).map((k) => {
      const kats = S.data.tim.filter((t) => t.klub_id === k.id).map((t) => S.kat[t.kategori_id]).filter(Boolean);
      return html`<a class="card row gap" href="#/klub/${k.id}">${cmark(k, 'lg')}<div class="grow"><h3>${k.nama}</h3><div class="small muted">${k.kota || ''}${k.kota ? ' · ' : ''}${jml[k.id] || 0} pemain</div><div class="chips mt" style="margin-top:8px">${kats.slice(0, 3).map((c) => html`<span class="tag">${c.nama}</span>`)}${kats.length > 3 ? html`<span class="tag n">+${kats.length - 3}</span>` : ''}</div></div></a>`;
    })}</div>` : empty('Belum ada klub.', 'building')}`, '#/klub'));
});
route(/^\/klub\/([^/]+)$/, async ([id]) => {
  app(publicShell(skeleton(3), '#/klub'));
  await loadPublic();
  const k = S.klub[id];
  if (!k) { app(publicShell(html`<a class="back" href="#/klub">${ico('chevron', 14)} Semua klub</a>${empty('Klub tidak ditemukan.', 'alert')}`, '#/klub')); return; }
  const tims = S.data.tim.filter((t) => t.klub_id === k.id).sort((a, b) => num((S.kat[a.kategori_id] || {}).urutan) - num((S.kat[b.kategori_id] || {}).urutan));
  const mine = new Set(tims.map((t) => t.id));
  const hasil = S.data.pertandingan.filter((m) => m.status === 'selesai' && (mine.has(m.tim_a) || mine.has(m.tim_b))).sort((a, b) => byWaktu(b, a)).slice(0, 5);
  app(publicShell(html`<a class="back" href="#/klub">${ico('chevron', 14)} Semua klub</a>
    <div class="row gap-lg wrap-r mb">${cmark(k, 'xl')}<div><h1>${k.nama}</h1><p class="muted">${k.kota || ''}</p></div></div>
    ${tims.length ? tims.map((t) => {
      const kat = S.kat[t.kategori_id], skuad = S.data.pemain.filter((p) => p.tim_id === t.id).sort((a, b) => POS_ORDER[a.posisi] - POS_ORDER[b.posisi] || num(a.no_punggung) - num(b.no_punggung));
      const pos = standings(t.kategori_id).findIndex((r) => r.tim === t.id) + 1;
      return html`<section class="mt-lg"><div class="row between wrap-r gap mb"><h2>${kat ? kat.nama : ''}</h2><div class="chips"><span class="chip">${skuad.length} pemain</span>${pos ? html`<a class="chip soft" href="#/klasemen">Peringkat ${pos}</a>` : ''}</div></div>
        ${skuad.length ? html`<div class="pgrid">${skuad.map(playerCard)}</div>` : empty('Belum ada pemain terverifikasi.', 'users')}</section>`;
    }) : empty('Klub belum terdaftar di kategori manapun.', 'building')}
    ${hasil.length ? html`<section class="mt-lg"><h2 class="mb">Hasil terakhir</h2>${hasil.map((m) => html`<div class="day">${hariIndo(m.tanggal)}</div>${matchRow(m, true)}`)}</section>` : ''}`, '#/klub'));
});

/* ============================ Jadwal & hasil ============================ */
const MF = { tab: 'semua' };
route(/^\/jadwal$/, async () => {
  app(publicShell(skeleton(4), '#/jadwal'));
  await loadPublic();
  const hariIni = todayStr();
  let ms = S.data.pertandingan.filter((m) => !S.katId || m.kategori_id === S.katId);
  if (MF.tab === 'mendatang') ms = ms.filter((m) => m.status !== 'selesai').sort(byWaktu);
  else if (MF.tab === 'hasil') ms = ms.filter((m) => m.status === 'selesai').sort((a, b) => byWaktu(b, a));
  else ms = ms.sort(byWaktu);
  const grup = []; ms.forEach((m) => { const g = grup[grup.length - 1]; if (g && g.t === m.tanggal) g.m.push(m); else grup.push({ t: m.tanggal, m: [m] }); });
  app(publicShell(html`<div class="page-h"><div><h1>Jadwal & Hasil</h1><p>Klik pertandingan selesai untuk melihat pencetak gol dan kartu.</p></div>
    <div class="chips">${[['semua', 'Semua'], ['mendatang', 'Mendatang'], ['hasil', 'Hasil']].map((t) => html`<button class="chip ${MF.tab === t[0] ? 'on' : ''}" data-act="m-tab" data-t="${t[0]}">${t[1]}</button>`)}</div></div>
    ${katChips()}<div class="mt">${grup.length ? grup.map((g) => html`<div class="day">${g.t === hariIni ? 'Hari ini · ' : ''}${hariIndo(g.t)}</div>${g.m.map((m) => matchRow(m, true))}`) : empty('Belum ada pertandingan.', 'calendar')}</div>`, '#/jadwal'));
});
ACT['m-tab'] = (el) => { MF.tab = el.dataset.t; render(true); };

/* ============================ Klasemen ============================ */
function standingTable(rows, compact) {
  return html`<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="pos">#</th><th>Klub</th><th class="c">M</th>${compact ? '' : html`<th class="c">M</th><th class="c">S</th><th class="c">K</th><th class="c">GM</th><th class="c">GK</th>`}<th class="c">SG</th><th class="c">Poin</th></tr></thead><tbody>
    ${rows.map((r, i) => { const k = klubOfTim(r.tim); return html`<tr class="${i === 0 && r.m ? 't1' : ''}"><td class="pos">${i + 1}</td><td><a class="who" href="#/klub/${k ? k.id : ''}">${cmark(k)}<b>${k ? k.nama : '?'}</b></a></td>
      <td class="c num">${r.m}</td>${compact ? '' : html`<td class="c num">${r.w}</td><td class="c num">${r.d}</td><td class="c num">${r.l}</td><td class="c num">${r.gf}</td><td class="c num">${r.ga}</td>`}<td class="c num">${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</td><td class="c num pts">${r.pts}</td></tr>`; })}</tbody></table></div>`;
}
route(/^\/klasemen$/, async () => {
  app(publicShell(skeleton(4), '#/klasemen'));
  await loadPublic();
  const rows = S.katId ? standings(S.katId) : [];
  app(publicShell(html`<div class="page-h"><div><h1>Klasemen</h1><p>Menang 3, seri 1, kalah 0. Urutan: poin, selisih gol, gol memasukkan.</p></div></div>${katChips()}
    <div class="card flat mt">${rows.length ? standingTable(rows) : empty('Belum ada tim di kategori ini.', 'trophy')}</div>
    <p class="tiny faint mt">M: main · M/S/K: menang/seri/kalah · GM/GK: gol memasukkan/kemasukan · SG: selisih gol</p>`, '#/klasemen'));
});

/* ============================ Statistik ============================ */
route(/^\/statistik$/, async () => {
  app(publicShell(skeleton(4), '#/statistik'));
  await loadPublic();
  const board = (title, field, label) => {
    const rows = topBy(S.katId, field, 10);
    return html`<div class="card flat"><div class="card-h" style="padding:16px 18px 0"><h3>${title}</h3></div>${rows.length ? html`<div class="tbl-wrap"><table class="tbl"><tbody>${rows.map((p, i) => html`<tr><td class="pos">${i + 1}</td><td><a class="who" href="#/pemain/${p.id}">${avatar(p, 'sm')}<div><b>${p.nama}</b><small>${klubName(p.tim_id)}</small></div></a></td><td class="r num pts">${statOf(p.id)[field]}<span class="faint small" style="font-weight:400"> ${label}</span></td></tr>`)}</tbody></table></div>` : empty('Belum ada data.', 'chart')}</div>`;
  };
  app(publicShell(html`<div class="page-h"><div><h1>Statistik</h1><p>Berdasarkan pertandingan yang sudah selesai.</p></div></div>${katChips()}
    <div class="grid g2 mt">${board('Top skor', 'gol', 'gol')}${board('Assist terbanyak', 'assist', 'assist')}${board('Kartu kuning', 'kuning', 'kartu')}${board('Menit bermain', 'menit', 'menit')}</div>`, '#/statistik'));
});

/* ============================ Login ============================ */
route(/^\/login$/, async () => {
  if (Api.token) { location.hash = '#/panel'; return; }
  app(publicShell(html`<div class="login card"><h2>Masuk</h2><p class="muted small mt" style="margin-top:6px">Untuk admin, operator kompetisi, dan pelatih klub.</p>
    <form data-form="login" class="col mt" style="gap:14px"><div class="field"><label for="lu">Username</label><input class="input" id="lu" name="username" autocomplete="username" autocapitalize="none" required></div>
    <div class="field"><label for="lp">Password</label><input class="input" id="lp" type="password" name="password" autocomplete="current-password" required></div>
    <button class="btn primary block" id="login-btn">Masuk</button></form></div>`, ''));
  loadPublic().then(() => { /* tema */ }).catch(() => {});
});
FORMS['login'] = async (f) => {
  const b = $('#login-btn'); b.disabled = true; b.textContent = 'Memeriksa…';
  try {
    const d = await Api.post('login', { username: f.username.value, password: f.password.value });
    Api.setSession(d.token, d.user); location.hash = '#/panel';
  } catch (e) { toast(e.message, 'err'); b.disabled = false; b.textContent = 'Masuk'; }
};
