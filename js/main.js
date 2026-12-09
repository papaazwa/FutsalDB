/* FutsalDB — titik masuk aplikasi. */
'use strict';

function setupNeeded() {
  app(html`<div class="wrap" style="max-width:640px;padding:12vh 16px"><div class="card"><h2>Hampir siap</h2>
    <p class="muted mt" style="margin-top:8px">URL backend belum diisi. Buka <b>web/js/config.js</b>, lalu isi <code>FUTSALDB_API</code> dengan URL web app Apps Script Anda (berakhiran <code>/exec</code>).</p>
    <p class="muted small mt">Langkah lengkapnya ada di README.md.</p></div></div>`);
}

async function boot() {
  if (!API) { setupNeeded(); return; }
  if (Api.token) {
    // validasi sesi di latar belakang; kalau kedaluwarsa, Api.post otomatis keluar
    Api.post('me').then((d) => { Api.user = d.user; localStorage.setItem('fdb_user', JSON.stringify(d.user)); }).catch(() => {});
  }
  try { await render(); }
  catch (e) { console.error(e); }
}

window.addEventListener('error', (e) => { console.error(e.error || e.message); });
window.addEventListener('unhandledrejection', (e) => { console.error(e.reason); if (e.reason && e.reason.message) toast(e.reason.message, 'err'); });
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
