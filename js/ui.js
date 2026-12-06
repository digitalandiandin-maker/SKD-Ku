/* SKD-Ku — helper UI (tanpa dependensi): escape, toast, modal, grafik SVG, kompres gambar, unduh CSV/Excel */
(function () {
  var U = {};
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  U.nl = function (s) { return U.esc(s).replace(/\n/g, '<br>'); };
  U.rp = function (n) { return 'Rp ' + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  U.tgl = function (ms, jam) { if (!ms) return '-'; var d = new Date(ms + (new Date().getTimezoneOffset() + 540) * 60000); var s = d.getDate() + ' ' + BLN[d.getMonth()] + ' ' + d.getFullYear(); return jam ? s + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) : s; };
  U.tglPendek = function (ms) { var d = new Date(ms + (new Date().getTimezoneOffset() + 540) * 60000); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); };
  U.mmss = function (s) { s = Math.max(0, Math.floor(s)); var m = Math.floor(s / 60); return ('0' + m).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); };
  U.q = function (hash) { var i = hash.indexOf('?'), o = {}; if (i < 0) return o; hash.slice(i + 1).split('&').forEach(function (p) { var kv = p.split('='); if (kv[0]) o[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); }); return o; };

  U.toast = function (msg, tipe) {
    var el = document.createElement('div'); el.className = 'toast ' + (tipe || ''); el.textContent = msg; U.$('#toasts').appendChild(el);
    setTimeout(function () { el.remove(); }, tipe === 'bad' ? 5500 : 3200);
  };
  U.err = function (e) { U.toast((e && e.message) || 'Terjadi kesalahan.', 'bad'); };
  U.modal = function (html, o) {
    o = o || {}; var ov = document.createElement('div'); ov.className = 'ov';
    ov.innerHTML = '<div class="md ' + (o.w ? 'w' : '') + '" role="dialog" aria-modal="true">' + html + '</div>'; document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', esc); if (o.onClose) o.onClose(); };
    var esc = function (e) { if (e.key === 'Escape' && !o.kunci) close(); };
    document.addEventListener('keydown', esc);
    if (!o.kunci) ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    U.$$('[data-x]', ov).forEach(function (b) { b.addEventListener('click', close); });
    return { el: ov.firstChild, ov: ov, close: close };
  };
  U.ask = function (msg, o) {
    o = o || {};
    return new Promise(function (res) {
      var m = U.modal('<h3>' + U.esc(o.judul || 'Konfirmasi') + '</h3><p class="mt">' + U.nl(msg) + '</p><div class="row mt2" style="justify-content:flex-end"><button class="btn btn-o" data-n>' + U.esc(o.batal || 'Batal') + '</button><button class="btn ' + (o.bahaya ? 'btn-r' : 'btn-y') + '" data-y>' + U.esc(o.ya || 'Ya') + '</button></div>', { kunci: true });
      m.el.querySelector('[data-y]').onclick = function () { m.close(); res(true); }; m.el.querySelector('[data-n]').onclick = function () { m.close(); res(false); };
    });
  };
  U.busy = function (btn, fn) {
    if (btn.disabled) return Promise.resolve(); var h = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    return Promise.resolve().then(fn).then(function (r) { btn.disabled = false; btn.innerHTML = h; return r; }, function (e) { btn.disabled = false; btn.innerHTML = h; U.err(e); });
  };
  U.sk = function (n) { var s = ''; for (var i = 0; i < (n || 3); i++) s += '<div class="sk" style="height:70px;margin-bottom:12px"></div>'; return s; };
  U.empty = function (e, t, extra) { return '<div class="empty"><div class="e">' + e + '</div><p class="b">' + t + '</p>' + (extra || '') + '</div>'; };

  // ---------- grafik SVG ----------
  U.line = function (pts, o) {
    o = o || {}; var W = 340, H = o.h || 150, P = 28, n = pts.length;
    if (!n) return U.empty('📈', 'Belum ada data');
    var max = o.max || Math.max.apply(null, pts.map(function (p) { return p.v; }).concat([1])), min = 0;
    var x = function (i) { return n === 1 ? W / 2 : P + i * (W - P - 10) / (n - 1); }, y = function (v) { return H - 22 - (v - min) / (max - min) * (H - 36); };
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(p.v).toFixed(1); }).join(' ');
    var g = '';
    [0, .5, 1].forEach(function (f) { var v = Math.round(max * f); g += '<line x1="' + P + '" x2="' + (W - 6) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#F1E3B8" stroke-dasharray="3 3"/><text x="2" y="' + (y(v) + 4) + '">' + v + '</text>'; });
    (o.ref || []).forEach(function (r) { g += '<line x1="' + P + '" x2="' + (W - 6) + '" y1="' + y(r) + '" y2="' + y(r) + '" stroke="#22C55E" stroke-width="1.5"/><text x="' + (W - 40) + '" y="' + (y(r) - 3) + '" style="fill:#16A34A">ambang</text>'; });
    var dots = pts.map(function (p, i) { return '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="4.5" fill="#FFC93C" stroke="#2563EB" stroke-width="2"><title>' + U.esc(p.l) + ': ' + p.v + '</title></circle>'; }).join('');
    var step = Math.ceil(n / 6), lab = pts.map(function (p, i) { return i % step === 0 || i === n - 1 ? '<text x="' + x(i) + '" y="' + (H - 4) + '" text-anchor="middle">' + U.esc(p.l) + '</text>' : ''; }).join('');
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img">' + g + '<path d="' + d + '" fill="none" stroke="#2563EB" stroke-width="3" stroke-linejoin="round"/>' + dots + lab + '</svg>';
  };
  U.barH = function (items) {   // [{l, v(0..100), n}]
    if (!items.length) return U.empty('📊', 'Belum ada data');
    return items.map(function (it) {
      var c = it.v >= 70 ? 'var(--ok)' : it.v >= 50 ? 'var(--warn)' : 'var(--bad)';
      return '<div style="margin:8px 0"><div class="row sp sm"><span class="b">' + U.esc(it.l) + '</span><span class="mut">' + it.v + '%' + (it.n ? ' · ' + it.n + ' soal' : '') + '</span></div><div class="bar"><i style="width:' + Math.max(2, it.v) + '%;background:' + c + '"></i></div></div>';
    }).join('');
  };
  U.radar = function (items) {   // [{s, akurasi}]
    var n = items.length; if (n < 3) return U.barH(items.map(function (i) { return { l: i.s, v: i.akurasi }; }));
    var C = 110, R = 78, pt = function (i, f) { var a = -Math.PI / 2 + 2 * Math.PI * i / n; return [C + R * f * Math.cos(a), C + R * f * Math.sin(a)]; }, g = '';
    [.25, .5, .75, 1].forEach(function (f) { g += '<polygon points="' + items.map(function (_, i) { return pt(i, f).join(','); }).join(' ') + '" fill="none" stroke="#F1E3B8"/>'; });
    var poly = items.map(function (it, i) { return pt(i, Math.max(.04, it.akurasi / 100)).join(','); }).join(' ');
    var lab = items.map(function (it, i) { var p = pt(i, 1.2); return '<text x="' + p[0] + '" y="' + p[1] + '" text-anchor="middle" style="font-size:9px">' + U.esc(it.s.length > 14 ? it.s.slice(0, 13) + '…' : it.s) + '</text>'; }).join('');
    return '<svg class="chart" viewBox="0 0 220 220" style="max-width:340px;margin:auto">' + g + '<polygon points="' + poly + '" fill="rgba(37,99,235,.25)" stroke="#2563EB" stroke-width="2.5"/>' + lab + '</svg>';
  };
  U.donut = function (items) {   // [{l, v, c}]
    var tot = items.reduce(function (a, i) { return a + i.v; }, 0), acc = 0;
    if (!tot) return U.empty('🍩', 'Belum ada data');
    var seg = items.map(function (i) { var a = acc / tot * 100; acc += i.v; return i.c + ' ' + a + '% ' + (acc / tot * 100) + '%'; }).join(',');
    return '<div class="row" style="justify-content:center;gap:18px"><div style="width:130px;height:130px;border-radius:50%;background:conic-gradient(' + seg + ');display:grid;place-items:center"><div style="width:80px;height:80px;border-radius:50%;background:#fff;display:grid;place-items:center" class="b pop">' + tot + '</div></div><div class="col sm">' + items.map(function (i) { return '<span><i style="display:inline-block;width:12px;height:12px;border-radius:4px;background:' + i.c + ';margin-right:6px"></i>' + U.esc(i.l) + ': <b>' + i.v + '</b></span>'; }).join('') + '</div></div>';
  };

  // ---------- gambar & berkas ----------
  U.kompres = function (file, maxW, q) {
    return new Promise(function (res, rej) {
      if (!file || file.type.indexOf('image/') !== 0) return rej(new Error('Pilih berkas gambar (JPG/PNG).'));
      var fr = new FileReader(); fr.onerror = function () { rej(new Error('Gagal membaca gambar.')); };
      fr.onload = function () {
        var im = new Image(); im.onerror = function () { rej(new Error('Gambar tidak dapat dibuka.')); };
        im.onload = function () {
          var s = Math.min(1, (maxW || 1280) / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); var u = c.toDataURL('image/jpeg', q || .8); res({ b64: u.split(',')[1], mime: 'image/jpeg', url: u });
        }; im.src = fr.result;
      }; fr.readAsDataURL(file);
    });
  };
  U.csv = function (nama, rows) {
    var t = rows.map(function (r) { return r.map(function (c) { c = String(c === null || c === undefined ? '' : c); return /[",\n;]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv;charset=utf-8' })); a.download = nama; document.body.appendChild(a); a.click(); a.remove();
  };
  U.parseCSV = function (txt) {
    var rows = [], row = [], cur = '', q = false; txt = txt.replace(/^\ufeff/, '');
    var delim = (txt.split('\n')[0].match(/;/g) || []).length > (txt.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    for (var i = 0; i < txt.length; i++) {
      var ch = txt[i];
      if (q) { if (ch === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true; else if (ch === delim) { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += ch;
    }
    if (cur || row.length) { row.push(cur.replace(/\r$/, '')); rows.push(row); }
    return rows.filter(function (r) { return r.join('').trim() !== ''; });
  };
  var xlsxP = null;
  U.muatXLSX = function () {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return xlsxP || (xlsxP = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = function () { res(window.XLSX); }; s.onerror = function () { xlsxP = null; rej(new Error('Pustaka Excel gagal dimuat. Periksa internet.')); }; document.head.appendChild(s); }));
  };
  U.xlsx = function (nama, rows, sheet) { return U.muatXLSX().then(function (X) { var ws = X.utils.aoa_to_sheet(rows), wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, sheet || 'Data'); X.writeFile(wb, nama); }); };
  U.bacaTabel = function (file) {   // CSV / XLSX → array of objects (header = baris 1)
    var ext = file.name.split('.').pop().toLowerCase();
    var jadi = function (rows) { var h = rows[0].map(function (x) { return String(x).trim(); }); return rows.slice(1).map(function (r) { var o = {}; h.forEach(function (k, i) { if (k) o[k] = r[i] === undefined ? '' : r[i]; }); return o; }); };
    if (ext === 'csv' || ext === 'txt') return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(jadi(U.parseCSV(String(fr.result)))); }; fr.onerror = rej; fr.readAsText(file); });
    return U.muatXLSX().then(function (X) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { var wb = X.read(fr.result, { type: 'array' }), ws = wb.Sheets[wb.SheetNames[0]]; res(jadi(X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }))); }; fr.onerror = rej; fr.readAsArrayBuffer(file); }); });
  };
  U.gambarSoal = function (id) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w1000'; };
  U.debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms || 300); }; };
  window.U = U;
})();
