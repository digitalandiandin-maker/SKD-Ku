/* SKD-Ku — peserta.js: simulasi CAT, layar ujian (timer server), hasil, progres, paket/pembayaran/akun */
(function () {
  var $ = U.$, $$ = U.$$, esc = U.esc, A = API.api, S = API.S, App = window.App, BAG = App.BAG, LS = window.localStorage, APP = $('#app');
  var E = null, R = {};
  var js = function (s, d) { try { var v = JSON.parse(s); return v === null ? d : v; } catch (e) { return d; } };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var premium = function () { return S.me.paket === 'Premium' || S.me.paket === 'Admin'; };

  // ================= SIMULASI (instruksi) =================
  App.routes.simulasi = function () {
    var s = (App.PUB && App.PUB.setting) || {}, m = S.me, prem = premium(), ak = js(LS.getItem('skdku_ujian_aktif'), null);
    var menit = m.disabilitas ? s.durasi_disabilitas : s.durasi_menit;
    var row = function (k, a, b) { return '<tr><td class="b"><span class="tag ' + BAG[k].c + '">' + k + '</span></td><td>' + a + ' soal</td><td class="r">Ambang ' + b + '</td></tr>'; };
    App.shellP('simulasi', '<h1>🎯 Simulasi SKD</h1>' + (ak ? '<div class="card y mt row sp"><span>⏳ Ada simulasi yang <b>sedang berjalan</b>.</span><button class="btn btn-y btn-s" id="sl">Lanjutkan</button></div>' : '') +
      '<div class="card mt"><div class="tw"><table class="tbl"><tbody>' + row('TWK', 30, s.ambang_twk) + row('TIU', 35, s.ambang_tiu) + row('TKP', 45, s.ambang_tkp) + '<tr><td class="b">Durasi</td><td colspan="2" class="r">' + menit + ' menit' + (m.disabilitas ? ' (mode disabilitas)' : '') + '</td></tr><tr><td class="b">Skor maksimal</td><td colspan="2" class="r">550</td></tr></tbody></table></div>' +
      '<ul class="sm mt" style="padding-left:20px;line-height:1.9"><li>Timer berjalan di server, tidak berhenti walau tab ditutup.</li><li>Jawaban terkirim otomatis saat waktu habis.</li><li>Jangan menutup tab selama simulasi; jika terputus, buka lagi untuk melanjutkan.</li><li>TWK & TIU: benar = 5, salah = 0 · TKP: bobot 1–5.</li></ul>' +
      (prem ? '<label class="row mt"><input type="checkbox" id="sk"> <span>Saya siap mengerjakan simulasi</span></label><button class="btn btn-y btn-w btn-l mt" id="sm" disabled>Mulai Simulasi 110 Soal</button>' : '<div class="card dash mt row sp"><span class="sm">🔒 Simulasi 110 soal khusus <b>Premium</b>.</span><button class="btn btn-b btn-s" onclick="App.upgrade()">Upgrade</button></div>') +
      '<button class="btn btn-o btn-w mt" id="sn">Coba Simulasi Mini (20 soal)' + (prem ? '' : ' — gratis 1×/hari') + '</button></div>');
    var mulai = function (jenis, btn) { return U.busy(btn, function () { return A('tryout.mulai', { jenis: jenis }).then(function (d) { setE(d); LS.setItem('skdku_ujian_aktif', JSON.stringify({ id: d.idSesi, jenis: d.jenis })); var k = Object.keys(d.kurang || {}); if (k.length) U.toast('Bank soal belum lengkap (' + k.map(function (x) { return x + ' ' + d.kurang[x]; }).join(', ') + '). Simulasi memakai soal yang tersedia.', 'warn'); location.hash = '#/ujian'; }); }); };
    if ($('#sl')) $('#sl').onclick = function () { mulai(ak.jenis, this); };
    if ($('#sk')) { $('#sk').onchange = function () { $('#sm').disabled = !this.checked; }; $('#sm').onclick = function () { mulai('Penuh', this); }; }
    $('#sn').onclick = function () { mulai('Mini', this); };
  };
  function setE(d) {
    var sv = js(LS.getItem('skdku_uj_' + d.idSesi), {});
    E = { id: d.idSesi, jenis: d.jenis, soal: d.soal, batas: d.batas, off: d.sekarang - Date.now(), i: Math.min(sv.i || 0, d.soal.length - 1), jw: sv.jw || {}, rg: sv.rg || {}, kirim: false };
  }
  function simpanE() { try { LS.setItem('skdku_uj_' + E.id, JSON.stringify({ i: E.i, jw: E.jw, rg: E.rg })); } catch (e) {} }

  // ================= LAYAR UJIAN =================
  App.routes.ujian = function () {
    if (!E) {
      var ak = js(LS.getItem('skdku_ujian_aktif'), null); if (!ak) { location.hash = '#/simulasi'; return; }
      APP.innerHTML = '<div class="wrap">' + U.sk(3) + '</div>';
      A('tryout.mulai', { jenis: ak.jenis }).then(function (d) { setE(d); render(); }, function (e) { LS.removeItem('skdku_ujian_aktif'); U.err(e); location.hash = '#/simulasi'; });
      return;
    }
    render();
  };
  function render() {
    window.onbeforeunload = function () { return 'Simulasi sedang berjalan.'; };
    APP.innerHTML = '<div class="ujian"><div class="hd"><span class="pill b" id="bg"></span><div class="timer" id="tm">--:--</div><button class="btn btn-o btn-s" id="sf">Selesai</button></div>' +
      '<div class="bd"><div class="q" id="qa"></div><aside class="side" id="sd"><div class="row sp mb"><h4>Navigasi Nomor (' + E.soal.length + ')</h4><button class="btn btn-t btn-s" id="sx">▼ Tutup</button></div><div class="lg mb"><span><i></i>Belum</span><span><i style="background:var(--b);border-color:var(--b)"></i>Dijawab</span><span><i style="background:var(--warn);border-color:var(--warn)"></i>Ragu</span></div><div class="ngrid" id="ng"></div><p class="xs mut mt" id="ct"></p></aside></div>' +
      '<div class="nav-bt"><button class="btn btn-o" id="pv">←</button><label class="btn btn-o grow" style="gap:6px"><input type="checkbox" id="rg"> Ragu</label><button class="btn btn-o" id="nm">📋</button><button class="btn btn-y grow" id="nx">Berikutnya →</button></div></div>';
    $('#pv').onclick = function () { pindah(E.i - 1); }; $('#nx').onclick = function () { if (E.i === E.soal.length - 1) konfirmasi(); else pindah(E.i + 1); };
    $('#sf').onclick = konfirmasi; $('#nm').onclick = function () { $('#sd').classList.toggle('open'); }; $('#sx').onclick = function () { $('#sd').classList.remove('open'); };
    $('#rg').onchange = function () { var id = E.soal[E.i].id; if (this.checked) E.rg[id] = 1; else delete E.rg[id]; simpanE(); grid(); };
    tampil(); tick(); App.timer(setInterval(tick, 1000));
  }
  function pindah(i) { if (i < 0 || i >= E.soal.length) return; E.i = i; simpanE(); $('#sd').classList.remove('open'); tampil(); window.scrollTo(0, 0); }
  function tampil() {
    var s = E.soal[E.i], n = E.soal.length;
    $('#bg').textContent = s.b; $('#bg').className = 'pill b';
    $('#qa').innerHTML = '<div class="row sp"><h3>Soal ' + (E.i + 1) + ' / ' + n + '</h3><span class="tag ' + BAG[s.b].c + '">' + s.b + ' · ' + esc(s.s) + '</span></div><p class="mt" style="font-size:17px;line-height:1.7">' + U.nl(s.q) + '</p>' + (s.g ? '<p class="mt"><img class="qimg" src="' + U.gambarSoal(s.g) + '" alt="Gambar soal"></p>' : '') +
      '<div class="col mt">' + s.o.map(function (o) { return '<button class="opt ' + (E.jw[s.id] === o.k ? 'sel' : '') + '" data-k="' + o.k + '"><span class="lt">' + o.k + '</span><span>' + esc(o.t) + '</span></button>'; }).join('') + '</div>';
    $$('#qa .opt').forEach(function (b) { b.onclick = function () { E.jw[s.id] = b.dataset.k; simpanE(); $$('#qa .opt').forEach(function (x) { x.classList.toggle('sel', x === b); }); grid(); }; });
    $('#rg').checked = !!E.rg[s.id]; $('#pv').disabled = E.i === 0; $('#nx').textContent = E.i === n - 1 ? 'Selesai ✓' : 'Berikutnya →'; grid();
  }
  function grid() {
    $('#ng').innerHTML = E.soal.map(function (s, i) { return '<button class="' + (E.rg[s.id] ? 'rg' : E.jw[s.id] ? 'd' : '') + (i === E.i ? ' cur' : '') + '" data-i="' + i + '">' + (i + 1) + '</button>'; }).join('');
    $$('#ng button').forEach(function (b) { b.onclick = function () { pindah(+b.dataset.i); }; });
    var d = Object.keys(E.jw).length; $('#ct').textContent = 'Dijawab ' + d + ' · Ragu ' + Object.keys(E.rg).length + ' · Belum ' + (E.soal.length - d);
  }
  function tick() {
    if (!E || !$('#tm')) return;
    var sisa = Math.floor((E.batas - (Date.now() + E.off)) / 1000);
    $('#tm').textContent = U.mmss(sisa); $('#tm').classList.toggle('low', sisa < 300);
    if (sisa <= 0 && !E.kirim) kirim(true);
  }
  function konfirmasi() {
    var d = Object.keys(E.jw).length, r = Object.keys(E.rg).length;
    var m = U.modal('<h3>Selesaikan simulasi?</h3><p class="mt">Belum dijawab: <b>' + (E.soal.length - d) + '</b> · Ragu-ragu: <b>' + r + '</b></p><p class="sm mut mt">Setelah dikirim, jawaban tidak dapat diubah.</p><div class="g2 mt2"><button class="btn btn-o" data-x>Kembali</button><button class="btn btn-y" id="ky">Selesaikan</button></div>');
    $('#ky', m.el).onclick = function () { m.close(); kirim(false); };
  }
  function kirim(auto) {
    if (E.kirim) return Promise.resolve(); E.kirim = true;
    var ov = U.modal('<div class="c"><div style="font-size:54px">📤</div><h3>' + (auto ? 'Waktu habis — ' : '') + 'Mengirim jawaban…</h3><p class="sm mut">Jangan tutup halaman ini.</p></div>', { kunci: true });
    var coba = function (n) {
      return A('tryout.selesai', { idSesi: E.id, jawaban: E.jw }, { diam: true }).then(function (d) {
        ov.close(); R[E.id] = d; LS.removeItem('skdku_uj_' + E.id); LS.removeItem('skdku_ujian_aktif'); var id = E.id; E = null; window.onbeforeunload = null; location.hash = '#/hasil/' + id;
      }, function (e) {
        if (e.code === 'EXPIRED' || e.code === 'AUTH') { ov.close(); LS.removeItem('skdku_ujian_aktif'); E = null; window.onbeforeunload = null; U.toast(e.code === 'EXPIRED' ? 'Waktu pengerjaan sudah habis dan jawaban terlambat dikirim.' : 'Sesi berakhir. Masuk lagi.', 'bad'); location.hash = e.code === 'AUTH' ? '#/masuk' : '#/simulasi'; return; }
        if (n < 3) return wait(1500 * (n + 1)).then(function () { return coba(n + 1); });
        ov.close(); E.kirim = false;
        var m = U.modal('<h3>📡 Koneksi bermasalah</h3><p class="mt">Jawabanmu <b>aman tersimpan</b> di perangkat. Periksa sinyal lalu kirim ulang.</p><button class="btn btn-y btn-w mt2" id="rt">Kirim ulang</button>', { kunci: true });
        $('#rt', m.el).onclick = function () { m.close(); kirim(auto); };
      });
    };
    return coba(0);
  }

  // ================= HASIL =================
  App.routes.hasil = function (p) {
    var id = p[1]; App.shellP('simulasi', U.sk(3));
    var tampil = function (h) { $('#pg').innerHTML = hasilHTML(h); $$('[data-bd]').forEach(function (b) { b.onclick = function () { var d = $('#' + b.dataset.bd); d.classList.toggle('hide'); }; }); };
    if (R[id]) tampil(R[id]); else A('tryout.hasil', { idSesi: id }).then(function (h) { R[id] = h; tampil(h); }, function (e) { $('#pg').innerHTML = U.empty('🔍', e.message, '<a class="btn btn-y mt" href="#/progres">Ke Progres</a>'); });
  };
  function hasilHTML(h) {
    var penuh = h.jenis === 'Penuh', mk = h.maks.TWK + h.maks.TIU + h.maks.TKP;
    var kartu = ['TWK', 'TIU', 'TKP'].map(function (k) { var ok = h.skor[k] >= h.ambang[k], pct = h.maks[k] ? Math.round(h.skor[k] / h.maks[k] * 100) : 0; return '<div class="card c ' + BAG[k].c + '"><div class="ring" style="--p:' + pct + ';--c:' + (penuh ? (ok ? 'var(--ok)' : 'var(--bad)') : 'var(--c)') + ';margin:0 auto"><b>' + h.skor[k] + '</b></div><h4 class="mt">' + k + '</h4><p class="xs mut">Ambang ' + h.ambang[k] + '</p>' + (penuh ? '<span class="pill ' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'LULUS' : 'BELUM') + '</span>' : '') + '</div>'; }).join('');
    var salah = h.salah.map(function (s, i) {
      return '<div class="card mb" style="padding:12px 16px"><div class="row sp" data-bd="sl' + i + '" style="cursor:pointer"><span><b>No. ' + s.no + '</b> · <span class="tag ' + BAG[s.b].c + '">' + s.b + '</span> ' + esc(s.s) + '</span><span class="sm">' + (s.poin ? '+' + s.poin : '0') + ' poin ▾</span></div><div id="sl' + i + '" class="hide mt"><p>' + U.nl(s.q) + '</p>' + (s.g ? '<p class="mt"><img class="qimg" src="' + U.gambarSoal(s.g) + '" loading="lazy" alt=""></p>' : '') + '<div class="col mt">' + s.o.map(function (o) { var c = o.k === s.kunci ? 'right' : o.k === s.a ? 'wrong' : ''; return '<div class="opt ' + c + '"><span class="lt">' + o.k + '</span><span>' + esc(o.t) + '</span></div>'; }).join('') + '</div><p class="sm mt">Jawabanmu: <b>' + (s.a || '—') + '</b> · ' + (s.b === 'TKP' ? 'Pilihan terbaik' : 'Kunci') + ': <b>' + s.kunci + '</b></p>' + (s.pembahasan === null ? '<div class="card dash mt row sp"><span class="sm">🔒 Pembahasan khusus Premium</span><button class="btn btn-b btn-s" onclick="App.upgrade()">Upgrade</button></div>' : '<div class="callout mt">📖 ' + (s.pembahasan ? U.nl(s.pembahasan) : '<i>Pembahasan belum tersedia.</i>') + '</div>') + '</div></div>';
    }).join('') || '<p class="sm mut">🎉 Tidak ada soal yang salah. Luar biasa!</p>';
    return '<div class="card y c"><div style="font-size:60px">' + (penuh ? (h.lulus ? '🎉' : '💪') : '👏') + '</div><span class="xs b mut">TOTAL SKOR · ' + U.tgl(h.tanggal, true) + '</span><div class="big mt">' + h.total + ' <span class="sm mut">/ ' + mk + '</span></div>' + (penuh ? '<p class="mt"><span class="pill ' + (h.lulus ? 'ok' : 'bad') + '" style="font-size:14px">' + (h.lulus ? '✅ LULUS AMBANG BATAS' : 'BELUM LULUS AMBANG BATAS') + '</span></p>' : '<p class="mt"><span class="pill b">Simulasi mini — ambang batas berlaku untuk simulasi penuh</span></p>') + '<p class="sm mut mt">' + h.jumlah + ' soal · waktu ' + U.mmss(h.durasi) + '</p></div>' +
      '<div class="g3 mt">' + kartu + '</div>' +
      (penuh ? '<div class="card dash mt sm">ℹ️ <b>Ambang khusus:</b> cum laude & diaspora total ≥ ' + ((App.PUB.setting.khusus1_total) || 311) + ' (TIU ≥ ' + ((App.PUB.setting.khusus1_tiu) || 85) + ') — ' + (h.khusus.k1 ? '<b style="color:var(--ok)">terpenuhi</b>' : 'belum') + '. Disabilitas & Papua total ≥ ' + ((App.PUB.setting.khusus2_total) || 286) + ' (TIU ≥ ' + ((App.PUB.setting.khusus2_tiu) || 60) + ') — ' + (h.khusus.k2 ? '<b style="color:var(--ok)">terpenuhi</b>' : 'belum') + '.</div>' : '') +
      (penuh && h.jumlah < 110 ? '<div class="callout mt">Simulasi ini memakai ' + h.jumlah + ' dari 110 soal karena bank soal belum lengkap; skor tidak setara skor resmi.</div>' : '') +
      '<div class="card mt"><h3 class="mb">Profil Kemampuan per Subtopik</h3>' + U.radar(h.radar) + '</div><h3 class="mt2 mb">Soal yang Perlu Dipelajari (' + h.salah.length + ')</h3>' + salah +
      '<div class="col mt2"><a class="btn btn-y btn-w" href="#/progres">📈 Lihat Progres & Topik Lemah</a><div class="g2"><a class="btn btn-o" href="#/simulasi">Ulangi Simulasi</a><button class="btn btn-o" id="bg" onclick="App.bagikan()">Bagikan Skor</button></div></div>';
  }
  App.bagikan = function () {
    var id = location.hash.split('/')[1], h = R[id]; if (!h) return;
    var t = 'Skor simulasi SKD-Ku saya: ' + h.total + '/550 (TWK ' + h.skor.TWK + ', TIU ' + h.skor.TIU + ', TKP ' + h.skor.TKP + '). Ayo latihan bareng! ' + location.origin + location.pathname;
    if (navigator.share) navigator.share({ text: t }).catch(function () {}); else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
  };

  // ================= PROGRES =================
  App.routes.progres = function () {
    App.shellP('progres', '<h1>📈 Progres Belajar</h1>' + U.sk(3));
    var tampil = function (d) {
      var pen = d.riwayat.filter(function (r) { return r.jenis === 'Penuh'; }).slice().reverse(), amb = d.ambang, tot = amb.TWK + amb.TIU + amb.TKP, filter = 'Semua';
      var tabel = function () {
        var rows = d.riwayat.filter(function (r) { return filter === 'Semua' || r.jenis === filter; });
        return rows.length ? '<div class="tw"><table class="tbl"><thead><tr><th>Tgl</th><th>Jenis</th><th>TWK</th><th>TIU</th><th>TKP</th><th>Total</th><th>Status</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + U.tglPendek(r.tgl) + '</td><td>' + r.jenis + '</td><td>' + r.twk + '</td><td>' + r.tiu + '</td><td>' + r.tkp + '</td><td><a href="#/hasil/' + esc(r.id) + '" class="b">' + r.total + '</a></td><td>' + (r.jenis === 'Penuh' ? '<span class="pill ' + (r.lulus ? 'ok' : 'bad') + '">' + (r.lulus ? 'Lulus' : 'Belum') + '</span>' : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>' : U.empty('🗒️', 'Belum ada riwayat');
      };
      $('#pg').innerHTML = '<h1>📈 Progres Belajar</h1><div class="card mt"><h3>Skor Simulasi Penuh</h3><p class="xs mut mb">Garis hijau = jumlah ambang batas (' + tot + ')</p>' + (pen.length ? U.line(pen.map(function (r) { return { l: U.tglPendek(r.tgl), v: r.total }; }), { max: 550, ref: [tot] }) : U.empty('🎯', 'Kerjakan simulasi penuh untuk melihat grafik', '<a class="btn btn-y mt" href="#/simulasi">Mulai</a>')) + '</div>' +
        '<div class="card mt"><h3>Akurasi per Subtopik</h3>' + U.barH(d.akurasi.sort(function (a, b) { return a.akurasi - b.akurasi; }).map(function (a) { return { l: a.b + ' · ' + a.s, v: a.akurasi, n: a.n }; })) + '</div>' +
        '<h3 class="mt2 mb">Topik Terlemah</h3>' + (d.terlemah.map(function (x) { return '<div class="card row sp mb" style="padding:12px 16px"><span><span class="tag ' + BAG[x.b].c + '">' + x.b + '</span> <b>' + esc(x.s) + '</b> <span class="pill bad">' + x.akurasi + '%</span></span><a class="btn btn-b btn-s" href="#/latihan?b=' + x.b + '&s=' + encodeURIComponent(x.s) + '">Latihan</a></div>'; }).join('') || '<p class="sm mut">Belum cukup data (minimal 3 soal per subtopik).</p>') +
        '<div class="row sp mt2 mb"><h3>Riwayat Try Out</h3><select id="fj" style="width:auto"><option>Semua</option><option>Penuh</option><option>Mini</option></select></div><div id="tb">' + tabel() + '</div>' +
        '<div class="card mt2"><h3>🏆 Papan Peringkat</h3><p class="xs mut mb">Skor terbaik simulasi penuh · diperbarui tiap ±10 menit</p>' + (d.papan.map(function (x) { return '<div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>' + (['🥇', '🥈', '🥉'][x.rank - 1] || x.rank + '.') + ' <b>' + esc(x.pg) + '</b></span><b>' + x.skor + '</b></div>'; }).join('') || '<p class="sm mut">Belum ada peserta di papan.</p>') +
        (d.rankSaya ? '<div class="row sp mt" style="background:var(--y2);padding:8px 12px;border-radius:12px"><b>#' + d.rankSaya + ' ' + esc(d.saya.pg) + ' (Saya)</b><b>' + d.saya.skor + '</b></div>' : '<p class="sm mut mt">Selesaikan simulasi penuh untuk masuk peringkat.</p>') + '</div>';
      $('#fj').onchange = function () { filter = this.value; $('#tb').innerHTML = tabel(); };
    };
    API.swr('progres', {}, tampil, function (e) { $('#pg').innerHTML = U.empty('📡', e.message); });
  };

  // ================= AKUN: PAKET | PEMBAYARAN | AKUN =================
  var sel = '', bukti = null;
  App.routes.akun = function (p, q) {
    var tab = ['paket', 'bayar', 'akun'].indexOf(q.tab) > -1 ? q.tab : 'akun';
    App.shellP('akun', '<h1>👤 Paket & Akun</h1><div class="tabs mt mb">' + [['paket', 'Paket'], ['bayar', 'Pembayaran'], ['akun', 'Akun']].map(function (t) { return '<button class="' + (t[0] === tab ? 'on' : '') + '" data-tb="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div id="tc">' + U.sk(2) + '</div>');
    $$('[data-tb]').forEach(function (b) { b.onclick = function () { history.replaceState(null, '', '#/akun?tab=' + b.dataset.tb); App.routes.akun(p, { tab: b.dataset.tb }); }; });
    if (tab === 'paket') tabPaket(); else if (tab === 'bayar') tabBayar(); else tabAkun();
  };
  function tabPaket() {
    A('bayar.info', {}).then(function (d) {
      $('#tc').innerHTML = (S.me.paket === 'Premium' ? '<div class="callout mb">⭐ Premium aktif sampai <b>' + U.tgl(S.me.aktifSampai) + '</b>. Pembelian baru menambah masa aktif.</div>' : '') + '<div class="col">' + d.paket.map(function (k, i) {
        return '<div class="card" style="' + (i === 0 ? 'border:3px solid var(--y)' : '') + '"><div class="row sp"><h3>' + esc(k.nama) + '</h3><span class="price" style="font-size:22px">' + U.rp(k.harga) + '</span></div><p class="sm mut">' + k.hari + ' hari</p><ul class="sm mt" style="padding-left:18px">' + k.fitur.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul><button class="btn ' + (i === 0 ? 'btn-y' : 'btn-o') + ' btn-w mt" data-p="' + esc(k.id) + '">Beli</button></div>';
      }).join('') + '</div>';
      $$('[data-p]').forEach(function (b) { b.onclick = function () { sel = b.dataset.p; history.replaceState(null, '', '#/akun?tab=bayar'); App.routes.akun([], { tab: 'bayar' }); }; });
    }, function (e) { $('#tc').innerHTML = U.empty('📡', e.message); });
  }
  function tabBayar() {
    Promise.all([A('bayar.info', {}), A('bayar.saya', {})]).then(function (r) {
      var info = r[0], saya = r[1], pk = info.paket.filter(function (x) { return x.id === sel; })[0] || null, vc = null; bukti = null;
      var st = function (s) { return '<span class="pill ' + (s === 'Disetujui' ? 'ok' : s === 'Ditolak' ? 'bad' : 'warn') + '">' + s + '</span>'; };
      $('#tc').innerHTML = (info.pending ? '<div class="callout mb">⏳ Pembayaran kamu sedang menunggu verifikasi admin (maks. 1×24 jam).</div>' : '') +
        '<div class="card"><label class="f">Pilih paket</label><select id="bp"><option value="">— pilih paket —</option>' + info.paket.map(function (k) { return '<option value="' + esc(k.id) + '" ' + (k.id === sel ? 'selected' : '') + '>' + esc(k.nama) + ' — ' + U.rp(k.harga) + '</option>'; }).join('') + '</select>' +
        '<div class="card y mt"><span class="xs b mut">REKENING TUJUAN</span><div class="row sp"><b id="rk">' + esc(info.rekening) + '</b><button class="btn btn-o btn-s" id="cp">Salin</button></div><p class="mt">Nominal: <b class="price" style="font-size:22px" id="nm">' + (pk ? U.rp(pk.harga) : '—') + '</b></p></div>' +
        '<label class="f">Kode voucher (opsional)</label><div class="row" style="flex-wrap:nowrap"><input id="vk" placeholder="CPNS2026" style="text-transform:uppercase"><button class="btn btn-o" id="vt">Terapkan</button></div><p class="sm mt" id="vm"></p>' +
        '<label class="f">Unggah bukti transfer (JPG/PNG)</label><label class="card dash c" style="display:block;cursor:pointer;padding:14px"><input type="file" id="bf" accept="image/*" class="hide"><span id="bl">📤 Ketuk untuk memilih foto bukti</span><img id="bv" class="qimg mt hide" alt="Pratinjau bukti"></label>' +
        '<button class="btn btn-y btn-w btn-l mt" id="bk">Kirim Bukti</button></div>' +
        '<h3 class="mt2 mb">Riwayat Pembayaran</h3>' + (saya.length ? saya.map(function (x) { return '<div class="card mb row sp" style="padding:12px 16px"><span><b>' + esc(x.paket) + '</b> · ' + U.rp(x.nominal) + '<br><span class="xs mut">' + U.tgl(x.waktu, true) + (x.catatan ? ' · ' + esc(x.catatan) : '') + '</span></span>' + st(x.status) + '</div>'; }).join('') : '<p class="sm mut">Belum ada pembayaran.</p>');
      $('#bp').onchange = function () { sel = this.value; vc = null; $('#vm').textContent = ''; var k = info.paket.filter(function (x) { return x.id === sel; })[0]; $('#nm').textContent = k ? U.rp(k.harga) : '—'; };
      $('#cp').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(info.rekening) : Promise.reject()).then(function () { U.toast('Rekening disalin', 'ok'); }, function () { U.toast('Salin manual: ' + info.rekening, 'warn'); }); };
      $('#vt').onclick = function () { if (!sel) return U.toast('Pilih paket dulu.', 'warn'); U.busy(this, function () { return A('voucher.cek', { idPaket: sel, kode: $('#vk').value }).then(function (d) { vc = d; $('#nm').textContent = U.rp(d.harga); $('#vm').innerHTML = '<span style="color:var(--ok)" class="b">✅ Voucher berlaku: hemat ' + U.rp(d.diskon) + '</span>'; }, function (e) { vc = null; $('#vm').innerHTML = '<span style="color:var(--bad)" class="b">' + esc(e.message) + '</span>'; }); }); };
      $('#bf').onchange = function () { var f = this.files[0]; if (!f) return; U.kompres(f, 1280, .8).then(function (x) { bukti = x; $('#bv').src = x.url; $('#bv').classList.remove('hide'); $('#bl').textContent = '✅ Foto siap dikirim (ketuk untuk ganti)'; }, U.err); };
      $('#bk').onclick = function () {
        if (!sel) return U.toast('Pilih paket dulu.', 'warn');
        var perlu = !(vc && vc.harga <= 0); if (perlu && !bukti) return U.toast('Unggah bukti transfer dulu.', 'warn');
        U.busy(this, function () { return A('bayar.ajukan', { idPaket: sel, voucher: vc ? vc.kode : $('#vk').value, mime: bukti ? bukti.mime : '', bukti: bukti ? bukti.b64 : '' }).then(function (d) { U.toast(d.status === 'Disetujui' ? 'Paket aktif! 🎉' : 'Bukti terkirim. Menunggu verifikasi ✅', 'ok'); return A('me', {}).then(function (m) { App.setMe(m); history.replaceState(null, '', '#/akun?tab=bayar'); App.routes.akun([], { tab: 'bayar' }); }); }); });
      };
    }, function (e) { $('#tc').innerHTML = U.empty('📡', e.message); });
  }
  function tabAkun() {
    var m = S.me;
    $('#tc').innerHTML = '<div class="card"><label class="f">Nama lengkap</label><input id="an" value="' + esc(m.nama) + '"><label class="f">Nama panggilan (tampil di papan peringkat)</label><input id="ap" maxlength="20" value="' + esc(m.panggilan) + '"><label class="f">Email (untuk masuk)</label><input value="' + esc(m.email) + '" disabled><label class="f">No. WhatsApp</label><input id="aw" type="tel" value="' + esc(m.wa) + '"><label class="row sp mt" style="flex-wrap:nowrap"><span>Mode disabilitas sensorik (130 menit)</span><input type="checkbox" id="ad" ' + (m.disabilitas ? 'checked' : '') + '></label><button class="btn btn-y btn-w mt2" id="as">Simpan Profil</button></div>' +
      '<div class="card mt"><h3>Ganti Kata Sandi</h3><label class="f">Kata sandi lama</label><input type="password" id="sl" autocomplete="current-password"><label class="f">Kata sandi baru (min. 8, huruf + angka)</label><input type="password" id="sb" autocomplete="new-password"><button class="btn btn-o btn-w mt" id="ss">Ganti Kata Sandi</button></div>' +
      '<button class="btn btn-o btn-w mt2" data-act="keluar">🚪 Keluar</button>' + (App.isAdmin() ? '<a class="btn btn-b btn-w mt" href="#/admin">🛠️ Panel Admin</a>' : '');
    $('#as').onclick = function () { U.busy(this, function () { return A('akun.simpan', { nama: $('#an').value, panggilan: $('#ap').value, wa: $('#aw').value, disabilitas: $('#ad').checked }).then(function (me) { App.setMe(me); API.bersihCache(); U.toast('Profil disimpan ✅', 'ok'); }); }); };
    $('#ss').onclick = function () { U.busy(this, function () { return A('auth.gantiSandi', { lama: $('#sl').value, baru: $('#sb').value }).then(function (d) { API.setSesi(d.token, d.me); S.me = d.me; $('#sl').value = $('#sb').value = ''; U.toast('Kata sandi diperbarui ✅', 'ok'); }); }); };
  }
})();
