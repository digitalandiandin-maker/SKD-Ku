/* SKD-Ku — klien API: fetch POST text/plain (tanpa preflight), token di body, cache stale-while-revalidate, retry baca */
(function () {
  var C = window.APP_CONFIG, LS = window.localStorage;
  var S = { token: LS.getItem('skdku_t') || '', me: null, pub: null };
  try { S.me = JSON.parse(LS.getItem('skdku_me') || 'null'); } catch (e) {}
  var Perf = { log: [], table: function () { console.table(this.log.slice(-30)); } };
  var BACA = /^(pub|me|beranda|materi\.list|progres|tryout\.hasil|voucher\.cek|bayar\.(info|saya)|adm\.(dashboard|laporan|log|set\.get|bayar\.(list|bukti)|soal\.(list|get)|materi\.list|paket\.list|voucher\.list|user\.list)|wa\.(status|antrean|cekPerangkat|blast\.list)|crm\.(list|stats|detail|duplikat|ekspor)|mig\.daftar)$/;
  function terkonfigurasi() { return C.GAS_URL && C.GAS_URL.indexOf('GANTI_') < 0; }
  function setSesi(t, me) {
    S.token = t || ''; S.me = me || null;
    if (t) LS.setItem('skdku_t', t); else LS.removeItem('skdku_t');
    if (me) LS.setItem('skdku_me', JSON.stringify(me)); else LS.removeItem('skdku_me');
  }
  function call(action, data, opt) {
    opt = opt || {};
    var t0 = performance.now(), baca = BACA.test(action), coba = 0;
    function once() {
      return fetch(C.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, data: data || {}, token: S.token }) })
        .then(function (r) { return r.text(); })
        .then(function (txt) {
          var j; try { j = JSON.parse(txt); } catch (e) { throw mk('Server tidak membalas JSON. Periksa URL /exec dan akses deployment (Siapa saja).', 'FORMAT'); }
          Perf.log.push({ aksi: action, klien_ms: Math.round(performance.now() - t0), server_ms: j.ms });
          if (!j.success) {
            if (j.code === 'AUTH' && !opt.diam) { setSesi('', null); if (window.App) window.App.sesiHabis(); }
            throw mk(j.message || 'Terjadi kesalahan.', j.code || 'ERR', j);
          }
          return j;
        }, function (e) {
          if (e && e.code) throw e;
          if (baca && coba++ < 2) return new Promise(function (r) { setTimeout(r, 700 * coba); }).then(once);
          throw mk('Tidak dapat terhubung ke server. Periksa sinyal Anda.', 'NET');
        });
    }
    if (!terkonfigurasi()) return Promise.reject(mk('URL backend belum diatur. Isi GAS_URL di js/config.js.', 'CONFIG'));
    return once();
  }
  function mk(msg, code, j) { var e = new Error(msg); e.code = code; e.res = j; return e; }
  function api(action, data, opt) { return call(action, data, opt).then(function (j) { return j.data; }); }
  // stale-while-revalidate: render(data, dariCache) dipanggil 1–2×
  function swr(action, data, render, onErr) {
    var key = 'c:' + (S.me ? S.me.id : '-') + ':' + action + ':' + JSON.stringify(data || {}), hit = null;
    try { hit = JSON.parse(LS.getItem(key) || 'null'); } catch (e) {}
    if (hit) render(hit, true);
    return api(action, data, { diam: false }).then(function (d) { try { LS.setItem(key, JSON.stringify(d)); } catch (e) {} render(d, false); return d; }, function (e) { if (onErr) onErr(e, !!hit); else if (!hit) throw e; });
  }
  function bersihCache() { Object.keys(LS).forEach(function (k) { if (k.indexOf('c:') === 0) LS.removeItem(k); }); }
  function warm() { if (terkonfigurasi()) try { fetch(C.GAS_URL + '?w=1', { mode: 'no-cors' }); } catch (e) {} }
  window.API = { S: S, call: call, api: api, swr: swr, setSesi: setSesi, bersihCache: bersihCache, warm: warm, Perf: Perf, ok: terkonfigurasi };
  window.Perf = Perf;
})();
