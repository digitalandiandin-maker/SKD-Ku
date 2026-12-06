/* SKD-Ku — app.js: router hash (SPA), shell, landing, auth, beranda, materi, latihan per topik */
(function () {
  var $ = U.$, $$ = U.$$, esc = U.esc, A = API.api, S = API.S, APP = $('#app');
  var App = window.App = { routes: {}, PUB: null, timers: [] };
  var BAG = { TWK: { n: 'Tes Wawasan Kebangsaan', c: 'sec-twk', e: '🏛️', maks: 150 }, TIU: { n: 'Tes Intelegensia Umum', c: 'sec-tiu', e: '🧠', maks: 175 }, TKP: { n: 'Tes Karakteristik Pribadi', c: 'sec-tkp', e: '🤝', maks: 225 } };
  var LENC = { sim1: ['🎯', 'Simulasi Pertama'], lulus: ['✅', 'Lulus Ambang'], streak7: ['🔥', '7 Hari Streak'], lat100: ['💯', '100 Soal Latihan'] };
  App.BAG = BAG; App.LENC = LENC;
  var NAV = [['beranda', '🏠', 'Beranda'], ['latihan', '✏️', 'Latihan'], ['simulasi', '🎯', 'Simulasi'], ['progres', '📈', 'Progres'], ['akun', '👤', 'Akun']];
  var NAVADM = [['admin', '📊', 'Dashboard'], ['admin/soal', '🗂️', 'Bank Soal'], ['admin/bayar', '💳', 'Pembayaran'], ['admin/pengguna', '👥', 'Pengguna'], ['admin/wa', '💬', 'WhatsApp'], ['admin/crm', '📇', 'CRM Kontak'], ['admin/materi', '📚', 'Materi & Paket'], ['admin/migrasi', '🔄', 'Migrasi & Backup'], ['admin/log', '🧾', 'Log Aktivitas']];

  App.timer = function (id) { App.timers.push(id); return id; };
  function bersihTimer() { App.timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); App.timers = []; }
  App.isAdmin = function () { return S.me && S.me.peran === 'admin'; };
  App.sesiHabis = function () { U.toast('Sesi berakhir. Silakan masuk lagi.', 'warn'); location.hash = '#/masuk'; };
  App.home = function () { return App.isAdmin() ? '#/admin' : '#/beranda'; };
  App.setMe = function (me) { S.me = me; API.setSesi(S.token, me); };
  App.cekBayar = function () {   // badge pembayaran admin
    if (!App.isAdmin()) return Promise.resolve(0);
    return A('adm.dashboard', {}).then(function (d) { var n = $('#bdg'); if (n) { n.textContent = d.menungguTotal || ''; n.classList.toggle('hide', !d.menungguTotal); } return d.menungguTotal; }, function () { return 0; });
  };

  // ---------- shell ----------
  App.shellP = function (aktif, html, opt) {
    opt = opt || {};
    var m = S.me;
    var sb = NAV.concat([['materi', '📚', 'Materi']]).map(function (n) { return '<a href="#/' + n[0] + '" class="' + (aktif === n[0] ? 'on' : '') + '"><b>' + n[1] + '</b> ' + n[2] + '</a>'; }).join('');
    var bn = NAV.map(function (n) { return '<a href="#/' + n[0] + '" class="' + (aktif === n[0] || (aktif === 'materi' && n[0] === 'latihan') ? 'on' : '') + '"><b>' + n[1] + '</b>' + n[2] + '</a>'; }).join('');
    APP.innerHTML = '<header class="top"><a class="logo" href="#/beranda"><i>🦉</i> SKD-Ku</a><div class="row"><span class="streak" title="Streak belajar">🔥 ' + (m.streak || 0) + ' hari</span><span class="pill ' + (m.paket === 'Premium' ? 'y' : '') + '">' + (m.paket === 'Premium' ? '⭐ Premium' : 'Gratis') + '</span></div></header>' +
      '<div class="app"><aside class="sb">' + sb + '</aside><main class="main"><div class="in" id="pg">' + html + '</div></main></div><nav class="bn">' + bn + '</nav>';
  };
  App.shellA = function (aktif, judul, html, aksi) {
    var sb = NAVADM.map(function (n) { return '<a href="#/' + n[0] + '" class="' + (aktif === n[0] ? 'on' : '') + '"><b>' + n[1] + '</b> ' + n[2] + (n[0] === 'admin/bayar' ? '<span id="bdg" class="badge-n hide"></span>' : '') + '</a>'; }).join('') + '<a href="#/beranda" style="margin-top:auto"><b>🎓</b> Tampilan Peserta</a><a href="#" data-act="keluar"><b>🚪</b> Keluar</a>';
    APP.innerHTML = '<header class="top"><div class="row"><button class="btn btn-t burger" data-act="drawer" aria-label="Menu">☰</button><a class="logo" href="#/admin"><i>🦉</i> Admin</a></div><div class="row"><span class="sm mut">' + esc(S.me.nama) + '</span></div></header>' +
      '<div class="app"><aside class="sb adm">' + sb + '</aside><main class="main"><div class="in"><div class="row sp mb"><h2>' + esc(judul) + '</h2><div class="row">' + (aksi || '') + '</div></div><div id="pg">' + html + '</div></div></main></div>';
    App.cekBayar();
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]'); if (!a) return;
    var k = a.dataset.act;
    if (k === 'keluar') { e.preventDefault(); A('auth.keluar', {}, { diam: true }).catch(function () {}); API.setSesi('', null); API.bersihCache(); location.hash = '#/'; }
    if (k === 'drawer') { var d = document.createElement('div'); d.className = 'drawer'; d.innerHTML = '<aside class="sb adm">' + $('.sb.adm').innerHTML + '</aside>'; d.onclick = function () { d.remove(); }; document.body.appendChild(d); }
    if (k === 'scroll') { var t = document.getElementById(a.dataset.to); if (t) t.scrollIntoView({ behavior: 'smooth' }); }
    if (k === 'back') history.back();
  });
  App.upgrade = function () { location.hash = '#/akun?tab=paket'; };

  // ---------- router ----------
  function route() {
    bersihTimer(); window.onbeforeunload = null;
    var h = location.hash || '#/', path = h.split('?')[0].replace(/^#\/?/, ''), p = path.split('/'), key = p[0];
    var umum = { '': 1, masuk: 1 };
    if (!umum[key] && !S.token) { location.hash = '#/masuk'; return; }
    if (key === 'admin') { if (!App.isAdmin()) { location.hash = '#/beranda'; return; } key = p[1] ? 'admin/' + p[1] : 'admin'; }
    var fn = App.routes[key];
    if (!fn) { location.hash = S.token ? App.home() : '#/'; return; }
    window.scrollTo(0, 0);
    try { fn(p, U.q(h)); } catch (e) { console.error(e); APP.innerHTML = '<div class="wrap">' + U.empty('😵', 'Terjadi kesalahan tampilan.', '<a class="btn btn-y mt" href="#/">Kembali</a>') + '</div>'; }
    var b = $('#boot'); if (b) b.remove();
  }
  window.addEventListener('hashchange', route);
  function paksaGanti() {
    if (!S.me || !S.me.wajibGanti) return;
    var m = U.modal('<h3>🔐 Ganti Kata Sandi</h3><p class="sm mut mt">Demi keamanan, buat kata sandi baru sebelum melanjutkan.</p><label class="f">Kata sandi saat ini</label><input type="password" id="gl" autocomplete="current-password"><label class="f">Kata sandi baru (min. 8, huruf + angka)</label><input type="password" id="gb" autocomplete="new-password"><div class="bar mt" style="height:8px"><i id="gk" style="width:0"></i></div><button class="btn btn-y btn-w mt2" id="gs">Simpan Kata Sandi Baru</button><button class="btn btn-t btn-w mt" id="gx">Keluar</button>', { kunci: true });
    $('#gb', m.el).oninput = function () { var v = this.value, sc = (v.length >= 8) + /[A-Z]/.test(v) + /\d/.test(v) + /[^A-Za-z0-9]/.test(v); $('#gk', m.el).style.cssText = 'width:' + sc * 25 + '%;background:' + ['#F43F5E', '#F43F5E', '#F59E0B', '#22C55E', '#22C55E'][sc]; };
    $('#gx', m.el).onclick = function () { m.close(); A('auth.keluar', {}, { diam: true }).catch(function () {}); API.setSesi('', null); location.hash = '#/'; };
    $('#gs', m.el).onclick = function () { var b = this; U.busy(b, function () { return A('auth.gantiSandi', { lama: $('#gl', m.el).value, baru: $('#gb', m.el).value }).then(function (d) { API.setSesi(d.token, d.me); S.me = d.me; m.close(); U.toast('Kata sandi diperbarui ✅', 'ok'); route(); }); }); };
  }
  App.paksaGanti = paksaGanti;

  // ---------- LANDING ----------
  App.routes[''] = function () {
    var p = App.PUB || { setting: {}, paket: [], komposisi: {} }, s = p.setting || {}, masuk = !!S.token;
    var fit = [['📝', 'y', 'Simulasi CAT & Pembahasan', '110 soal, timer ala CAT BKN, skor otomatis.'], ['✏️', 'b', 'Latihan per Topik', 'Pilih subtopik yang ingin diasah.'], ['📈', 'g', 'Analisis Topik Lemah', 'Tahu persis bagian yang perlu diperkuat.'], ['🎯', 'r', 'Cek Ambang Batas', 'Skor langsung dibandingkan ambang batas.'], ['🔥', 'o', 'Streak & Lencana', 'Belajar jadi kebiasaan yang menyenangkan.'], ['🏆', 'p', 'Papan Peringkat', 'Bandingkan skor dengan peserta lain.']];
    APP.innerHTML = '<header class="top"><a class="logo" href="#/"><i>🦉</i> SKD-Ku</a><div class="row">' + (masuk ? '<a class="btn btn-y btn-s" href="' + App.home() + '">Buka Aplikasi</a>' : '<a class="btn btn-o btn-s" href="#/masuk">Masuk</a><a class="btn btn-y btn-s" href="#/masuk?t=daftar">Daftar</a>') + '</div></header><div class="wrap">' +
      '<section class="hero"><div><span class="pill y">🎉 Sesuai SKD 2026</span><h1 class="mt">Lolos <span class="hl">SKD CPNS 2026</span> dengan Latihan yang Seru</h1><p class="mt">Latihan per topik, simulasi CAT 110 soal, dan analisis ambang batas otomatis — langsung dari HP-mu.</p><div class="hero-btn"><a class="btn btn-y btn-l" href="' + (masuk ? '#/simulasi' : '#/masuk?t=daftar') + '">Coba Simulasi Gratis</a><button class="btn btn-o btn-l" data-act="scroll" data-to="paket">Lihat Paket</button></div></div><div class="mascot" aria-hidden="true">🦉</div></section>' +
      '<section class="g3 mt"><div class="card c"><div class="ic y">📋</div><h3 class="mt">110 Soal</h3></div><div class="card c"><div class="ic b">⏱️</div><h3 class="mt">100 Menit</h3></div><div class="card c"><div class="ic g">🏆</div><h3 class="mt">Skor Maks 550</h3></div></section>' +
      '<h2 class="mt2 mb">Kenapa SKD-Ku?</h2><section class="g2 m3">' + fit.map(function (f) { return '<div class="card lift row" style="flex-wrap:nowrap"><span class="ic ' + f[1] + '">' + f[0] + '</span><div><h4>' + f[2] + '</h4><p class="sm mut">' + f[3] + '</p></div></div>'; }).join('') + '</section>' +
      '<h2 class="mt2 mb">Struktur SKD 2026</h2><section class="g3">' + [['TWK', 30, s.ambang_twk], ['TIU', 35, s.ambang_tiu], ['TKP', 45, s.ambang_tkp]].map(function (x) { var b = BAG[x[0]]; return '<div class="card ' + b.c + '" style="border-top:6px solid var(--c)"><span class="tag">' + x[0] + '</span><h3 class="mt">' + x[1] + ' soal</h3><p class="sm mut">' + b.n + '</p><p class="mt"><span class="pill ok">Ambang batas ' + (x[2] || '-') + '</span></p></div>'; }).join('') + '</section>' +
      '<p class="sm mut mt">Sumber struktur: Kepmenpan RB No. 674 Tahun 2026 (Bagian F). Periksa pembaruan resmi di jdih.menpan.go.id.</p>' +
      '<h2 class="mt2 mb" id="paket">Paket Langganan</h2><section class="g3 m3"><div class="card"><h3>Gratis</h3><p class="price">Rp 0</p><ul class="sm mt" style="padding-left:18px"><li>10 soal latihan / hari</li><li>1 simulasi mini / hari</li><li>Materi dasar</li></ul><a class="btn btn-o btn-w mt" href="#/masuk?t=daftar">Mulai Gratis</a></div>' +
      (p.paket || []).map(function (k, i) { return '<div class="card" style="' + (i === 0 ? 'border:3px solid var(--y);position:relative' : '') + '">' + (i === 0 ? '<span class="pill y ribbon">⭐ Terpopuler</span>' : '') + '<h3>' + esc(k.nama) + '</h3><p class="price">' + U.rp(k.harga) + '</p><p class="sm mut">' + k.hari + ' hari</p><ul class="sm mt" style="padding-left:18px">' + k.fitur.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul><a class="btn ' + (i === 0 ? 'btn-y' : 'btn-b') + ' btn-w mt" href="#/masuk?t=daftar">Pilih</a></div>'; }).join('') + '</section>' +
      '<footer class="mt2 c sm mut" style="padding:24px 0">© ' + (s.tahun || '2026') + ' ' + esc(s.nama_app || 'SKD-Ku') + ' · ' + (s.wa_admin ? '<a href="https://wa.me/' + esc(String(s.wa_admin).replace(/^0/, '62')) + '" target="_blank" rel="noopener">Hubungi admin via WhatsApp</a>' : 'Latihan SKD CPNS') + '</footer></div>';
  };

  // ---------- AUTH ----------
  App.routes.masuk = function (p, q) {
    if (S.token && S.me) { location.hash = App.home(); return; }
    var daftar = q.t === 'daftar', s = (App.PUB && App.PUB.setting) || {};
    APP.innerHTML = '<div class="wrap" style="max-width:460px;padding-top:28px"><div class="c"><div style="font-size:64px">🦉</div><a class="logo" style="justify-content:center" href="#/"><i>🦉</i> SKD-Ku</a></div>' +
      '<div class="card mt"><div class="tabs mb"><button class="' + (daftar ? '' : 'on') + '" data-t="masuk">Masuk</button><button class="' + (daftar ? 'on' : '') + '" data-t="daftar">Daftar</button></div>' +
      '<form id="fm" class="' + (daftar ? 'hide' : '') + '"><label class="f">Email</label><input type="email" id="me" placeholder="nama@email.com" autocomplete="username" required><label class="f">Kata sandi</label><input type="password" id="mp" placeholder="••••••••" autocomplete="current-password" required><div class="r sm mt"><a href="#" id="lupa">Lupa sandi?</a></div><button class="btn btn-y btn-w mt" type="submit">Masuk</button></form>' +
      '<form id="fd" class="' + (daftar ? '' : 'hide') + '"><label class="f">Nama lengkap</label><input id="dn" placeholder="Rina Putri" autocomplete="name" required><label class="f">Email</label><input type="email" id="de" placeholder="rina@email.com" autocomplete="email" required><label class="f">No. WhatsApp</label><input type="tel" id="dw" placeholder="0812-3456-7890" autocomplete="tel" required><label class="f">Kata sandi (min. 8, huruf + angka)</label><input type="password" id="dp" autocomplete="new-password" required><label class="row mt sm" style="flex-wrap:nowrap"><input type="checkbox" id="dd"> <span>Mode disabilitas sensorik (waktu 130 menit)</span></label><button class="btn btn-y btn-w mt" type="submit">Daftar Gratis</button></form></div>' +
      '<p class="c sm mut mt"><a href="#/">← Kembali</a> · <a href="#" id="dr" class="mut">Akses darurat admin</a></p></div>';
    $$('[data-t]').forEach(function (b) { b.onclick = function () { var d = b.dataset.t === 'daftar'; $$('[data-t]').forEach(function (x) { x.classList.toggle('on', x === b); }); $('#fm').classList.toggle('hide', d); $('#fd').classList.toggle('hide', !d); }; });
    var sukses = function (d) { API.setSesi(d.token, d.me); S.me = d.me; API.bersihCache(); U.toast('Selamat datang, ' + d.me.panggilan + '! 🎉', 'ok'); location.hash = App.home(); setTimeout(paksaGanti, 100); };
    $('#fm').onsubmit = function (e) { e.preventDefault(); U.busy($('button[type=submit]', this), function () { return A('auth.masuk', { email: $('#me').value, password: $('#mp').value }).then(sukses); }); };
    $('#fd').onsubmit = function (e) { e.preventDefault(); U.busy($('button[type=submit]', this), function () { return A('auth.daftar', { nama: $('#dn').value, email: $('#de').value, wa: $('#dw').value, password: $('#dp').value, disabilitas: $('#dd').checked }).then(sukses); }); };
    $('#lupa').onclick = function (e) { e.preventDefault(); if (s.wa_admin) window.open('https://wa.me/' + String(s.wa_admin).replace(/^0/, '62') + '?text=' + encodeURIComponent('Halo admin SKD-Ku, saya lupa kata sandi akun saya.'), '_blank'); else U.toast('Hubungi admin untuk mereset kata sandi.', 'warn'); };
    $('#dr').onclick = function (e) {
      e.preventDefault(); var m = U.modal('<h3>🛠️ Akses Darurat Admin</h3><p class="sm mut">Dipakai hanya bila semua akun admin terkunci.</p><form id="fx"><label class="f">Nama pengguna</label><input id="xu" autocomplete="off"><label class="f">Kata sandi</label><input type="password" id="xp" autocomplete="off"><button class="btn btn-y btn-w mt" type="submit">Masuk</button></form>');
      $('#fx', m.el).onsubmit = function (ev) { ev.preventDefault(); U.busy($('button', this), function () { return A('auth.darurat', { username: $('#xu', m.el).value, password: $('#xp', m.el).value }).then(function (d) { m.close(); sukses(d); }); }); };
    };
  };

  // ---------- BERANDA ----------
  function skorKartu(t, amb) {
    if (!t) return '<div class="card y c"><div style="font-size:48px">🎯</div><h3 class="mt">Belum ada skor</h3><p class="sm mut">Kerjakan simulasi pertamamu untuk melihat posisi terhadap ambang batas.</p></div>';
    var bar = function (k, v) { var b = BAG[k], pct = Math.min(100, v / b.maks * 100), ok = v >= amb[k]; return '<div class="row" style="flex-wrap:nowrap;margin:6px 0"><span class="b" style="width:38px">' + k + '</span><div class="bar ' + (ok ? 'ok' : 'bad') + ' grow"><i style="width:' + pct + '%"></i><u style="left:' + (amb[k] / b.maks * 100) + '%" title="Ambang ' + amb[k] + '"></u></div><span class="sm nowrap" style="width:62px;text-align:right">' + v + '/' + b.maks + '</span></div>'; };
    return '<div class="card y"><div class="row sp"><span class="xs b mut">SKOR TERAKHIR · ' + U.tgl(t.tgl) + '</span>' + (t.jenis === 'Penuh' ? '<span class="pill ' + (t.lulus ? 'ok' : 'bad') + '">' + (t.lulus ? '✅ LULUS' : 'BELUM LULUS') + '</span>' : '<span class="pill b">Mini</span>') + '</div><div class="big mt">' + t.total + ' <span class="sm mut">/ 550</span></div><div class="mt">' + bar('TWK', t.twk) + bar('TIU', t.tiu) + bar('TKP', t.tkp) + '</div><a class="btn btn-t sm" href="#/hasil/' + esc(t.id) + '">Lihat detail →</a></div>';
  }
  App.routes.beranda = function () {
    App.shellP('beranda', U.sk(3));
    var tampil = function (d) {
      S.me = d.me; API.setSesi(S.token, d.me); var m = d.me;
      var lw = (d.terlemah || []).map(function (x) { return '<div class="card row sp" style="padding:12px 16px"><span><span class="tag ' + BAG[x.b].c + '">' + x.b + '</span> <b>' + esc(x.s) + '</b> <span class="pill bad">' + x.akurasi + '%</span></span><a class="btn btn-b btn-s" href="#/latihan?b=' + x.b + '&s=' + encodeURIComponent(x.s) + '">Latihan</a></div>'; }).join('') || '<p class="sm mut">Selesaikan beberapa latihan untuk melihat topik yang perlu diperkuat.</p>';
      var le = Object.keys(LENC).map(function (k) { var on = m.lencana.indexOf(k) > -1; return '<div class="card c" style="padding:12px;min-width:104px;' + (on ? '' : 'filter:grayscale(1);opacity:.55') + '"><div style="font-size:30px">' + LENC[k][0] + '</div><div class="xs b">' + LENC[k][1] + '</div></div>'; }).join('');
      var paket = m.paket === 'Premium' ? '<div class="card row sp" style="background:var(--b2);border-color:var(--b)"><span>⭐ <b>Premium</b> aktif sampai <b>' + U.tgl(m.aktifSampai) + '</b></span><a class="btn btn-t sm" href="#/akun?tab=paket">Perpanjang</a></div>' : '<div class="card row sp" style="background:var(--b2);border-color:var(--b)"><span>🔓 Akun <b>Gratis</b> · sisa kuota latihan hari ini: <b>' + m.kuotaSisa + '</b> soal</span><a class="btn btn-b btn-s" href="#/akun?tab=paket">Upgrade</a></div>';
      $('#pg').innerHTML = '<div class="row sp"><div><h1>Halo, ' + esc(m.panggilan) + '! 👋</h1><p class="mut">Siap latihan SKD hari ini?</p></div><span class="streak">🔥 ' + m.streak + ' hari</span></div><div class="col mt">' + skorKartu(d.terakhir, d.ambang) +
        '<div class="g2"><a class="btn btn-y btn-l" href="#/simulasi">🎯 Mulai Simulasi CAT</a><a class="btn btn-b btn-l" href="#/latihan">✏️ Latihan Cepat</a></div><h3 class="mt">Topik Terlemah</h3>' + lw + '<h3 class="mt">Lencana</h3><div class="row" style="overflow-x:auto;flex-wrap:nowrap;padding-bottom:6px">' + le + '</div>' + paket +
        '<a class="card lift row" href="#/materi" style="flex-wrap:nowrap"><span class="ic p">📚</span><div><h4>Materi & Tips SKD 2026</h4><p class="sm mut">Ringkasan TWK, TIU, dan TKP sesuai indikator terbaru.</p></div></a></div>';
    };
    API.swr('beranda', {}, tampil, function (e) { $('#pg').innerHTML = U.empty('📡', e.message, '<button class="btn btn-y mt" onclick="location.reload()">Coba lagi</button>'); });
    setTimeout(paksaGanti, 200);
  };

  // ---------- MATERI ----------
  App.routes.materi = function (p, q) {
    App.shellP('materi', '<h1>📚 Materi SKD 2026</h1><div class="tabs mt mb" id="tb"></div><div id="ls">' + U.sk(4) + '</div>');
    var tab = BAG[q.b] ? q.b : 'TWK', data = [];
    var gambar = function () {
      $('#tb').innerHTML = Object.keys(BAG).map(function (k) { return '<button class="' + (k === tab ? 'on' : '') + '" data-k="' + k + '">' + k + '</button>'; }).join('');
      $$('#tb button').forEach(function (b) { b.onclick = function () { tab = b.dataset.k; gambar(); }; });
      var rows = data.filter(function (m) { return m.b === tab; });
      $('#ls').innerHTML = rows.map(function (m, i) {
        return '<details class="card mb" ' + (i === 0 && !m.terkunci ? 'open' : '') + ' style="padding:0"><summary class="row sp" style="padding:14px 18px;cursor:pointer;list-style:none"><span class="b pop">' + (i + 1) + '. ' + esc(m.judul) + '</span><span>' + (m.terkunci ? '🔒' : '▾') + '</span></summary><div style="padding:0 18px 16px">' +
          (m.terkunci ? '<p class="sm mut">Materi ini khusus Premium.</p><button class="btn btn-y btn-s mt" data-act="x" onclick="App.upgrade()">Upgrade ke Premium</button>' : '<p>' + U.nl(m.ringkasan) + '</p>' + (m.tips ? '<div class="callout mt">💡 <b>Tips:</b> ' + esc(m.tips) + '</div>' : '') + '<a class="btn btn-b btn-s mt" href="#/latihan?b=' + m.b + '&s=' + encodeURIComponent(m.judul.replace(/ \(.*/, '')) + '">Latihan topik ini</a>') + '</div></details>';
      }).join('') || U.empty('📭', 'Belum ada materi.');
    };
    API.swr('materi.list', {}, function (d) { data = d; gambar(); }, function (e) { $('#ls').innerHTML = U.empty('📡', e.message); });
  };

  // ---------- LATIHAN PER TOPIK ----------
  var LT = null;
  App.routes.latihan = function (p, q) {
    LT = null; var m = S.me, sub = (App.PUB && App.PUB.subtopik) || {};
    var b0 = BAG[q.b] ? q.b : 'TWK';
    var subOpt = function (b, pil) { return '<option value="">Semua subtopik</option>' + (sub[b] || []).map(function (s) { return '<option ' + (s === pil ? 'selected' : '') + '>' + esc(s) + '</option>'; }).join(''); };
    App.shellP('latihan', '<h1>✏️ Latihan per Topik</h1><div class="card mt"><div class="callout mb ' + (m.paket === 'Premium' ? 'hide' : '') + '" id="kt">Sisa kuota gratis hari ini: <b>' + m.kuotaSisa + ' soal</b></div><label class="f">Bagian</label><select id="lb">' + Object.keys(BAG).map(function (k) { return '<option value="' + k + '" ' + (k === b0 ? 'selected' : '') + '>' + k + ' — ' + BAG[k].n + '</option>'; }).join('') + '</select><label class="f">Subtopik</label><select id="ls">' + subOpt(b0, q.s) + '</select><label class="f">Jumlah soal</label><div class="tabs" id="lj"><button class="on" data-j="10">10 soal</button><button data-j="20">20 soal</button></div><button class="btn btn-y btn-w btn-l mt2" id="lm">Mulai</button></div><div id="lq"></div>');
    var jml = 10; $('#lb').onchange = function () { $('#ls').innerHTML = subOpt(this.value); };
    $$('#lj button').forEach(function (b) { b.onclick = function () { jml = +b.dataset.j; $$('#lj button').forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
    $('#lm').onclick = function () {
      U.busy(this, function () {
        return A('latihan.mulai', { bagian: $('#lb').value, subtopik: $('#ls').value, jumlah: jml }).then(function (d) {
          LT = { soal: d.soal, i: 0, benar: 0, poin: 0, prem: d.premium, jawab: 0, sel: '' }; S.me.kuotaSisa = d.kuotaSisa; App.setMe(S.me); $('.card.mt').classList.add('hide'); tanya();
        }, function (e) { throw e; });
      }).then(function () { }, function () { });
    };
  };
  function tanya() {
    var s = LT.soal[LT.i], n = LT.soal.length; LT.sel = ''; LT.done = false;
    $('#lq').innerHTML = '<div class="card mt"><div class="row sp"><span class="tag ' + BAG[s.b].c + '">' + s.b + ' · ' + esc(s.s) + '</span><span class="b">' + (LT.i + 1) + '/' + n + '</span></div><div class="bar mt"><i style="width:' + (LT.i / n * 100) + '%"></i></div><p class="mt b" style="font-size:17px">' + U.nl(s.q) + '</p>' + (s.g ? '<p class="mt"><img class="qimg" src="' + U.gambarSoal(s.g) + '" alt="Gambar soal" loading="lazy"></p>' : '') +
      '<div class="col mt" id="lo">' + s.o.map(function (o) { return '<button class="opt" data-k="' + o.k + '"><span class="lt">' + o.k + '</span><span>' + esc(o.t) + '</span></button>'; }).join('') + '</div><button class="btn btn-y btn-w mt" id="lj2" disabled>Jawab</button><div id="lf"></div></div>';
    $$('#lo .opt').forEach(function (b) { b.onclick = function () { if (LT.done) return; LT.sel = b.dataset.k; $$('#lo .opt').forEach(function (x) { x.classList.toggle('sel', x === b); }); $('#lj2').disabled = false; }; });
    $('#lj2').onclick = function () {
      var btn = this; U.busy(btn, function () {
        return A('latihan.jawab', { soalId: s.id, jawaban: LT.sel }).then(function (r) {
          LT.done = true; LT.jawab++; LT.poin += r.poin; if (r.benar) LT.benar++;
          $$('#lo .opt').forEach(function (x) { var k = x.dataset.k; x.disabled = true; if (k === r.kunci) x.classList.add('right'); if (k === LT.sel && !r.benar && k !== r.kunci) x.classList.add('wrong'); if (r.bobot && r.bobot[k] !== undefined) x.insertAdjacentHTML('beforeend', '<span class="pill y" style="margin-left:auto">+' + r.bobot[k] + '</span>'); });
          var tkp = s.b === 'TKP';
          $('#lf').innerHTML = '<div class="fb mt ' + (r.benar ? 'ok' : 'bad') + '">' + (r.benar ? '✅ Tepat! +' + r.poin + ' poin' : (tkp ? '👍 Jawabanmu bernilai ' + r.poin + ' dari 5 poin. Pilihan terbaik: ' + r.kunci : '❌ Kurang tepat. Kunci: ' + r.kunci)) + '</div>' +
            (r.terkunci ? '<div class="card dash mt row sp"><span class="sm">🔒 Pembahasan khusus Premium</span><button class="btn btn-b btn-s" onclick="App.upgrade()">Upgrade</button></div>' : '<div class="callout mt">📖 <b>Pembahasan:</b> ' + (r.pembahasan ? U.nl(r.pembahasan) : '<i>belum tersedia</i>') + '</div>') +
            '<button class="btn btn-o btn-w mt" id="ln">' + (LT.i + 1 < LT.soal.length ? 'Lanjut →' : 'Lihat Ringkasan') + '</button>';
          btn.classList.add('hide'); $('#ln').onclick = function () { LT.i++; if (LT.i < LT.soal.length) tanya(); else ringkas(); };
        });
      });
    };
  }
  function ringkas() {
    var n = LT.soal.length, pct = Math.round(LT.benar / n * 100);
    $('#lq').innerHTML = '<div class="card y c mt"><div style="font-size:64px">' + (pct >= 70 ? '🎉' : pct >= 50 ? '👍' : '💪') + '</div><h2>Latihan selesai!</h2><div class="big mt">' + LT.benar + '/' + n + '</div><p class="mut">benar · ' + LT.poin + ' poin</p><p class="mt">' + (pct >= 70 ? 'Mantap! Pertahankan.' : 'Terus berlatih — setiap soal membuatmu lebih siap.') + '</p><div class="g2 mt"><button class="btn btn-y" onclick="location.reload()">Latihan lagi</button><a class="btn btn-b" href="#/progres">Lihat progres</a></div></div>';
  }

  // ---------- BOOT ----------
  function boot() {
    API.warm();
    var lanjut = function () { route(); if (S.token && S.me) setTimeout(paksaGanti, 300); var b = $('#boot'); if (b) setTimeout(function () { b.remove(); }, 400); };
    if (!API.ok()) { APP.innerHTML = '<div class="wrap" style="max-width:520px;padding-top:40px"><div class="card" style="border:3px solid var(--bad)"><h2>⚙️ Backend belum terhubung</h2><p class="mt">Isi <b>GAS_URL</b> di <code>js/config.js</code> dengan URL <code>/exec</code> dari Apps Script, lalu <code>git add . && git commit -m "isi GAS_URL" && git push</code>.</p></div></div>'; var b = $('#boot'); if (b) b.remove(); return; }
    var pk = null; try { pk = JSON.parse(localStorage.getItem('skdku_pub') || 'null'); } catch (e) {}
    if (pk) { App.PUB = pk; }
    A('pub', {}, { diam: true }).then(function (d) { App.PUB = d; try { localStorage.setItem('skdku_pub', JSON.stringify(d)); } catch (e) {} if (!pk) lanjut(); else if ((location.hash || '#/') === '#/' || location.hash === '#/masuk') route(); }, function (e) { if (!pk) { APP.innerHTML = '<div class="wrap">' + U.empty('📡', e.message, '<button class="btn btn-y mt" onclick="location.reload()">Coba lagi</button>') + '</div>'; var b = $('#boot'); if (b) b.remove(); } });
    if (pk) lanjut();
    if (S.token) A('me', {}, { diam: true }).then(function (m) { S.me = m; API.setSesi(S.token, m); }, function () {});
  }
  App.route = route;
  window.addEventListener('load', boot);
})();
