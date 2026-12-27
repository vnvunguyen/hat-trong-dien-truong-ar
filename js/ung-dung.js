/* Điều khiển thí nghiệm, bảng số liệu, đồ thị và thử thách. */
(function () {
  const $ = id => document.getElementById(id), { HAT, UNG_VIEN, D, MAN, e: DT } = VatLi, RAD = Math.PI / 180;
  const so = (x, n = 1) => x.toLocaleString('vi-VN', { minimumFractionDigits: n, maximumFractionDigits: n }).replace('-', '−');
  const MU = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }, mu = n => String(n).replace(/./g, c => MU[c]);
  function kh(x, n = 2) { // dạng a·10ⁿ
    if (!x) return '0'; let m = Math.floor(Math.log10(Math.abs(x))), a = x / 10 ** m;
    if (Math.abs(+a.toFixed(n)) >= 10) { a /= 10; m++; }
    return m >= -2 && m <= 3 ? so(x, Math.max(0, n - m)) : so(a, n) + '·10' + mu(m);
  }
  let henBao;
  function bao(chu, nut, viec) {
    const b = $('bao'); b.textContent = chu;
    if (nut) { const n = document.createElement('button'); n.textContent = nut; n.onclick = () => { viec(); b.classList.remove('hien'); }; b.append(n); }
    b.classList.add('hien'); clearTimeout(henBao); henBao = setTimeout(() => b.classList.remove('hien'), nut ? 8000 : 5000);
  }
  if (!window.THREE) { $('goiY').textContent = 'Không tải được thư viện 3D. Hãy tải lại trang.'; return; }

  /* ---------- Trạng thái ---------- */
  let kieu = 'vuong', kq = null, vet = null, t = 0, chay = false, daBao = false, thach = null, san = null;
  const hien = {};
  const loai = () => $('hat').value, hat = () => HAT[loai()];
  const p = () => ({ hat: hat(), kieu, U: +$('U').value, d: $('d').value / 100, L: $('L').value / 100, v0: $('v0').value * hat().dv, goc: $('goc').value * RAD });
  const tocDo = (v, h, n = 2) => !v ? '0 m/s' : h.mu ? so(v / h.dv, n) + '·10' + mu(h.mu) + ' m/s' : so(v, n) + ' m/s';
  for (const [k, h] of Object.entries(HAT)) $('hat').add(new Option(h.ten, k));
  $('chonX').add(new Option('Chọn…', '')); UNG_VIEN.forEach((u, i) => $('chonX').add(new Option(`${u.ten} (q/m = ${kh(u.q / u.m)} C/kg)`, i)));
  function boX() { const u = UNG_VIEN[Math.floor(Math.random() * UNG_VIEN.length)]; HAT.x.q = u.q; HAT.x.m = u.m; HAT.x.dung = UNG_VIEN.indexOf(u); HAT.x.lan = (HAT.x.lan || 0) + 1; $('chonX').value = ''; }
  boX();

  function nhanThanh() {
    const h = hat(); $('vU').textContent = so(+$('U').value, 0) + ' V'; $('vv0').textContent = tocDo($('v0').value * h.dv, h);
    $('vd').textContent = so(+$('d').value) + ' cm'; $('vL').textContent = $('L').value + ' cm'; $('vgoc').textContent = $('goc').value + '°';
    $('hgoc').hidden = kieu !== 'xien'; $('khoiMan').hidden = kieu === 'doc'; $('doanX').hidden = loai() !== 'x' || !!thach;
    $('nX').textContent = kieu === 'doc' ? 'Cách bản dưới' : 'Quãng ngang x'; $('nY').textContent = kieu === 'doc' ? 'Điện áp đã qua' : 'Độ lệch y';
  }
  function thanhV0() { const h = hat(), [a, b, c, m] = h.v, r = $('v0'); r.min = kieu === 'doc' ? 0 : a; r.max = b; r.step = c; r.value = m; }
  function hetVet() { san && san.mh.vet.slice().forEach(san.mh.xoaVet); vet = null; }
  function sanSang(xoaHet) { // thông số đổi: đưa hạt về miệng súng
    if (vet && (!hien.giu || t < kq.T)) san.mh.xoaVet(vet);
    if (xoaHet) hetVet();
    vet = kq = null; t = 0; chay = daBao = false; nhanThanh(); nutChoi(); ketQua(); veMan();
  }
  function nutChoi() {
    $('phong').textContent = thach ? 'Bắn' : 'Phóng hạt'; $('dung').disabled = $('tua').disabled = !kq || !kq.T; const het = kq && t >= kq.T;
    $('dung').textContent = !kq || chay ? 'Tạm dừng' : het ? 'Xem lại' : 'Chạy tiếp'; if (!kq) $('tua').value = 0;
  }
  function phongHat() {
    if (vet) { if (!hien.giu || t < kq.T) san.mh.xoaVet(vet); vet = null; }
    const q = p(); kq = VatLi.phong(q); t = 0; daBao = false; chay = kq.T > 0;
    if (kq.T) {
      kq.tNhip = (kieu === 'doc' ? kq.tTruong : q.L / kq.vx) / 8;
      kq.cham = Math.min(q.hat.cham, 9 / kq.T); // không để một lần chiếu dài quá 9 giây
      vet = san.mh.themVet(kq, loai()); vet.loai = loai(); while (san.mh.vet.length > 6) san.mh.xoaVet(san.mh.vet[0]);
    } else xong();
    nutChoi(); ketQua(); veMan();
  }
  function xong() {
    if (daBao) return; daBao = true; ketQua(); veMan(); if (!$('t-dt').hidden) veDoThi();
    if (!thach || thach.xong) return;
    thach.lan++;
    if (kq.ket === 'man' && Math.abs(kq.Y - thach.Y) < 0.0015) { thach.xong = true; bao(`Trúng đích sau ${thach.lan} lần bắn!`, 'Đích mới', dichMoi); }
    else bao(kq.ket === 'man' ? `Chưa trúng: hạt chạm màn tại Y = ${so(kq.Y * 100, 2)} cm.` : 'Hạt không tới màn. Thử lại với U khác.');
  }

  /* ---------- Kết quả lần phóng ---------- */
  function ketQua() {
    const o = $('ketqua'), q = p(), h = q.hat, d = [];
    const E = Math.abs(q.U) / q.d;
    if (thach) d.push(`Thử thách: chỉnh U để hạt trúng đích tại Y = ${so(thach.Y * 100, 2)} cm`, `Đã bắn ${thach.lan} lần. Hãy thử tính U trước khi bắn.`);
    if (!kq || t < kq.T) { if (!thach) d.push(!kq ? 'Đoán xem hạt sẽ đi thế nào, rồi bấm Phóng hạt' : 'Hạt đang chuyển động…'); d.push(`E = |U|/d = ${kh(E)} V/m${q.U ? ', hướng ' + (q.U > 0 ? 'xuống' : 'lên') : ''}`); }
    else {
      const c = kq.ra, ten = { man: 'Hạt bay ra khỏi điện trường và chạm màn', truot: 'Hạt ra khỏi điện trường nhưng lệch khỏi màn', banTren: 'Hạt đập vào bản trên', banDuoi: 'Hạt đập vào bản dưới', loTren: 'Hạt đi hết khoảng giữa hai bản và ra ở lỗ trên', quayLai: 'Hạt bị hãm, dừng lại rồi quay về bản dưới', dungYen: 'Hạt không rời được bản dưới' };
      d.push(ten[kq.ket]); d.push(`E = ${kh(E)} V/m${h.an ? '' : `; a = ${kh(Math.abs(kq.ay))} m/s²${Math.abs(kq.ay) > 1e-9 ? (kq.ay > 0 ? ', hướng lên' : ', hướng xuống') : ''}`}`);
      if (kieu === 'doc') {
        const J = x => h.g ? kh(x) + ' J' : so(x / DT, 0) + ' eV', w = v => h.m * v * v / 2;
        if (kq.ket === 'loTren') { d.push(`v₀ = ${tocDo(q.v0, h)}; ra với v = ${tocDo(c.vy, h)}`); if (!h.an) d.push(`Động năng: ${J(w(q.v0))} → ${J(w(c.vy))}`, `Công của lực điện qU′ = ${J(-h.q * q.U)}` + (h.g ? `; công của trọng lực ${J(-h.m * h.g * q.d)}` : '')); }
        if (kq.ket === 'quayLai') d.push(`Đi xa nhất ${so(kq.cao * 100, 2)} cm tính từ bản dưới, tại đó v = 0`);
      } else if (kq.ket === 'man' || kq.ket === 'truot') {
        d.push(`Ra khỏi bản sau t = ${so(kq.tTruong / h.dvT, 2)} ${h.tenT}, tại y = ${so(c.y * 100, 2)} cm, lệch góc ${so(Math.atan2(c.vy, c.vx) / RAD)}°`);
      } else d.push(`Chạm bản tại x = ${so(c.x * 100, 2)} cm sau t = ${so(kq.tTruong / h.dvT, 2)} ${h.tenT}`);
    }
    o.replaceChildren(...d.map(x => { const n = document.createElement('p'); n.textContent = x; return n; }));
    $('ghi').disabled = !!thach || !(kq && t >= kq.T && kq.ket === 'man' && kieu === 'vuong');
  }
  function veMan() {
    const D2 = san ? san.mh.vet.filter(v => v.kq.ket === 'man' && (v !== vet || t >= v.kq.T)).map(v => ({ Y: v.kq.Y, mau: MoHinh.MAU.hat[v.loai], mo: v === vet ? 1 : 0.4 })) : [];
    MoHinh.veMan($('manNhin').getContext('2d'), 320, 640, D2, thach && thach.Y);
    if (san) { san.mh.dich.visible = !!thach; if (thach) san.mh.dich.position.y = thach.Y; }
  }

  /* ---------- Thử thách ---------- */
  function dichMoi() {
    const ds = ['e', 'p', 'a']; let q, k;
    do {
      const l = ds[Math.floor(Math.random() * 3)], h = HAT[l], [a, b, c] = h.v; $('hat').value = l; kieu = 'vuong'; thanhV0();
      $('v0').value = a + (b - a) * (0.35 + 0.4 * Math.random()); $('d').value = 3 + Math.floor(Math.random() * 5) * 0.5; $('L').value = 8 + Math.floor(Math.random() * 5);
      const U = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.floor(Math.random() * 40)) * 10; q = p(); q.U = U; k = VatLi.phong(q);
    } while (k.ket !== 'man' || Math.abs(k.Y) < 0.012 || Math.abs(k.Y) > MAN * 0.9);
    thach = { Y: k.Y, lan: 0, xong: false }; $('U').value = 0; khoa(); sanSang(true);
  }
  function khoa() { const on = !!thach; for (const i of ['hat', 'v0', 'd', 'L']) $(i).disabled = on; document.querySelectorAll('#kieu button').forEach(b => { b.disabled = on; b.setAttribute('aria-pressed', b.dataset.k === kieu); }); $('thach').textContent = on ? 'Dừng thử thách' : 'Thử thách bắn trúng đích'; }
  $('thach').onclick = () => { if (thach) { thach = null; khoa(); sanSang(true); } else { dichMoi(); bao('Các thông số đã khoá, chỉ được đổi U. Mỗi lần bắn đều được tính.'); } };

  /* ---------- Nút và thanh trượt ---------- */
  $('hat').onchange = () => { thanhV0(); sanSang(); };
  for (const i of ['U', 'v0']) $(i).oninput = () => sanSang();
  for (const i of ['d', 'L', 'goc']) $(i).oninput = () => sanSang(i !== 'goc');
  $('kieu').onclick = e => { const k = e.target.dataset.k; if (!k || k === kieu) return; kieu = k; khoa(); const v = +$('v0').value; thanhV0(); $('v0').value = v; sanSang(true); };
  $('phong').onclick = phongHat;
  $('dung').onclick = () => { if (!kq) return; if (t >= kq.T) { t = 0; chay = true; } else chay = !chay; nutChoi(); };
  $('tua').oninput = e => { if (!kq) return; chay = false; t = kq.T * e.target.value / 1000; if (t >= kq.T) xong(); ketQua(); nutChoi(); };
  for (const [i, k] of [['hv', 'v'], ['htp', 'tp'], ['hF', 'F'], ['hE', 'E'], ['hnhip', 'nhip'], ['giu', 'giu']]) { const f = () => { hien[k] = $(i).checked; if (k === 'giu' && !hien.giu && san) { san.mh.vet.filter(v => v !== vet).forEach(san.mh.xoaVet); veMan(); } }; $(i).onchange = f; f(); }
  $('moiX').onclick = () => { boX(); sanSang(true); bao('Đã đổi sang một hạt X khác.'); };
  $('kiemX').onclick = () => { const v = $('chonX').value; if (v === '') return bao('Hãy chọn một hạt.'); bao(+v === HAT.x.dung ? `Đúng. Hạt X là ${UNG_VIEN[v].ten}.` : 'Chưa đúng. Đo thêm vài lần và tính lại q/m.'); };
  document.querySelectorAll('#the button').forEach(b => b.onclick = () => {
    document.querySelectorAll('#the button').forEach(x => { x.setAttribute('aria-selected', x === b); $('t-' + x.dataset.t).hidden = x !== b; });
    if (b.dataset.t === 'dt') veDoThi();
  });

  /* ---------- Số liệu ---------- */
  const KHOA = 'hat-trong-dien-truong'; let ds = [];
  try { ds = JSON.parse(localStorage.getItem(KHOA)) || []; } catch (e) { }
  const luu = () => { try { localStorage.setItem(KHOA, JSON.stringify(ds)); } catch (e) { } };
  const tenHat = d => d.ten || HAT[d.hat].kh, coTi = d => d.hat !== 'b' && d.U && d.Y;
  $('ghi').onclick = () => {
    const q = p(), sai = $('saiSo').checked, Y = sai ? Math.round((kq.Y + (Math.random() - 0.5) * 0.0005) * 2000) / 2000 : kq.Y;
    ds.push({ hat: loai(), ten: loai() === 'x' ? 'X' + HAT.x.lan : '', U: q.U, d: q.d, L: q.L, v0: q.v0, Y, xong: !$('tuTinh').checked });
    luu(); veBang(); bao(`Đã ghi lần đo ${ds.length}: U = ${so(q.U, 0)} V, Y = ${so(Y * 100, 2)} cm`);
  };
  function veBang() {
    const tb = $('bangSo').tBodies[0]; tb.textContent = ''; $('trong').hidden = ds.length > 0; $('csv').disabled = $('xoa').disabled = !ds.length;
    ds.forEach((d, i) => {
      const tr = tb.insertRow(); for (const x of [i + 1, tenHat(d), so(d.U, 0), `${so(d.d * 100)} | ${so(d.L * 100, 0)}`, kh(d.v0), so(d.Y * 100, 2)]) tr.insertCell().textContent = x;
      const c = tr.insertCell();
      if (!coTi(d)) { c.textContent = '–'; c.title = d.hat === 'b' ? 'Hạt bụi còn chịu trọng lực nên không dùng công thức này' : 'Cần U và Y khác 0'; }
      else if (d.xong) c.textContent = kh(VatLi.tiSo(d));
      else {
        const m = Math.floor(Math.log10(Math.abs(VatLi.tiSo(d)))), n = document.createElement('input'); n.type = 'text'; n.inputMode = 'text'; n.placeholder = '?'; n.setAttribute('aria-label', `q/m lần đo ${i + 1}, tính theo 10 mũ ${m} C/kg`);
        n.onchange = () => {
          const v = parseFloat(n.value.replace(',', '.').replace('−', '-')); if (isNaN(v)) return;
          if (Math.abs(v * 10 ** m / VatLi.tiSo(d) - 1) <= 0.05) { d.xong = true; luu(); veBang(); bao('Đúng. q/m = ' + kh(VatLi.tiSo(d)) + ' C/kg'); }
          else { n.classList.add('sai'); bao(Math.abs(-v * 10 ** m / VatLi.tiSo(d) - 1) <= 0.05 ? 'Độ lớn đúng nhưng sai dấu. Xem lại chiều lệch và dấu của U.' : 'Chưa đúng. Kiểm tra đổi cm ra m và bình phương v₀.'); }
        }; c.append(n, ' ·10' + mu(m));
      }
      const x = document.createElement('button'); x.textContent = '×'; x.setAttribute('aria-label', 'Xoá lần đo ' + (i + 1));
      x.onclick = () => { const cu = ds.slice(); ds.splice(i, 1); luu(); veBang(); bao('Đã xoá một lần đo.', 'Hoàn tác', () => { ds = cu; luu(); veBang(); }); };
      tr.insertCell().append(x);
    });
    if (!$('t-dt').hidden) veDoThi();
  }
  $('xoa').onclick = () => { const cu = ds; ds = []; luu(); veBang(); bao('Đã xoá toàn bộ số liệu.', 'Hoàn tác', () => { ds = cu; luu(); veBang(); }); };
  $('csv').onclick = () => {
    const f = (x, n) => x.toFixed(n).replace('.', ','), s = x => x.toExponential(3).replace('.', ',');
    const c = '\ufeffLần;Hạt;U (V);d (cm);L (cm);v0 (m/s);Y (cm);q/m (C/kg)\r\n' + ds.map((d, i) => [i + 1, tenHat(d), d.U, f(d.d * 100, 1), f(d.L * 100, 0), s(d.v0), f(d.Y * 100, 2), coTi(d) && d.xong ? s(VatLi.tiSo(d)) : ''].join(';')).join('\r\n');
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([c], { type: 'text/csv' })); a.href = u; a.download = 'so-lieu-hat-trong-dien-truong.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
  };

  /* ---------- Đồ thị ---------- */
  let dt = 'y';
  $('loai').onclick = e => { if (!e.target.dataset.g) return; dt = e.target.dataset.g; document.querySelectorAll('#loai button').forEach(b => b.setAttribute('aria-pressed', b === e.target)); veDoThi(); };
  function veDoThi() {
    const svg = $('do'), W = svg.clientWidth, H = 290; if (!W) return;
    let P = [], duong = [], nx = '', nX, nY = 'Y (cm)', mau = '#e07000', kep = null, tenK = '';
    if (dt === 'y' || dt === 'x2') {
      nX = dt === 'y' ? 'x (cm)' : 'x² (cm²)'; nY = 'y (cm)';
      if (!kq || !kq.T) nx = 'Hãy phóng hạt để vẽ quỹ đạo giữa hai bản.';
      else if (kieu === 'doc') nx = 'Khi v₀ song song với đường sức, quỹ đạo là đường thẳng đứng. Chọn Vuông góc hoặc Xiên góc để vẽ đồ thị này.';
      else {
        const X = x => dt === 'y' ? x * 100 : x * x * 1e4;
        for (let i = 0; i <= 80; i++) { const c = VatLi.tai(kq, kq.tTruong * i / 80); duong.push([X(c.x), c.y * 100]); }
        for (let i = 0; i <= 8; i++) if (kq.tNhip * i <= kq.tTruong * 1.0001) { const c = VatLi.tai(kq, kq.tNhip * i); P.push([X(c.x), c.y * 100]); }
        kep = [0, X(kq.p.L), -kq.p.d * 50, kq.p.d * 50];
        nx = !kq.ay ? 'Hợp lực bằng 0 nên quỹ đạo là đường thẳng.' : kieu === 'xien' ? (dt === 'y' ? 'Quỹ đạo là một phần của parabol, giống chuyển động ném xiên.' : 'Vì v₀ có thành phần theo y nên y không tỉ lệ với x². Hãy chọn Vuông góc.') : dt === 'y' ? 'Quỹ đạo là một nhánh parabol có đỉnh tại điểm hạt đi vào. Các chấm cách nhau những khoảng thời gian bằng nhau.' : 'Các điểm nằm trên đường thẳng qua gốc: y tỉ lệ với x², vậy quỹ đạo là parabol.';
      }
    } else {
      const cuoi = ds[ds.length - 1], cung = (d, ...k) => k.every(i => Math.abs(d[i] - cuoi[i]) < 1e-9 * Math.max(1, Math.abs(cuoi[i]))), cungHat = d => tenHat(d) === tenHat(cuoi);
      if (cuoi) { mau = MoHinh.MAU.hat[cuoi.hat]; tenK = cuoi.hat === 'x' ? 'hạt ' + tenHat(cuoi) : HAT[cuoi.hat].ten.toLowerCase(); }
      if (dt === 'U') { nX = 'U (V)'; P = cuoi ? ds.filter(d => cungHat(d) && cung(d, 'd', 'L', 'v0')).map(d => [d.U, d.Y * 100]) : []; }
      else if (dt === 'v') { const m = cuoi ? 2 * HAT[cuoi.hat].mu : 14; nX = m ? `1/v₀² (10${mu(-m)} s²/m²)` : '1/v₀² (s²/m²)'; P = cuoi ? ds.filter(d => cungHat(d) && cung(d, 'd', 'L', 'U')).map(d => [10 ** m / d.v0 ** 2, d.Y * 100]) : []; }
      else {
        P = cuoi && cuoi.hat !== 'b' ? ds.filter(d => cungHat(d) && d.xong && coTi(d)).map(d => [VatLi.heSo(d), d.Y]) : [];
        const m = P.length ? Math.floor(Math.log10(Math.max(...P.map(q => Math.abs(q[0]))))) : 0; kep = P.length ? { m } : null; P = P.map(q => [q[0] / 10 ** m, q[1] * 100]); nX = `−U·L·(L/2 + D)/(d·v₀²) (10${mu(m)} kg·m/C)`;
      }
      const khac = new Set(P.map(q => q[0])).size, bui = cuoi && cuoi.hat === 'b';
      if (khac > 1) {
        const [a, b] = dt === 'U' && bui ? VatLi.hoiQuy(P) : [VatLi.hoiQuyQuaGoc(P), 0], xs = [0, ...P.map(q => q[0])], x1 = Math.min(...xs), x2 = Math.max(...xs); duong = [[x1, a * x1 + b], [x2, a * x2 + b]];
        if (dt === 'k') { const r = a / 100 / 10 ** kep.m, h = HAT[cuoi.hat]; nx = `q/m = ${kh(r)} C/kg (${tenK}, từ ${P.length} lần đo).` + (cuoi.hat === 'x' ? ' So với bảng ở tab Thí nghiệm để nhận ra hạt X.' : ` Giá trị trong bảng: ${kh(h.q / h.m)} C/kg, lệch ${so(Math.abs(r / (h.q / h.m) - 1) * 100)}%.`); }
        else nx = dt === 'U' ? (bui ? 'Y phụ thuộc bậc nhất vào U. Đường thẳng không qua gốc vì hạt bụi còn chịu trọng lực.' : 'Các điểm nằm gần một đường thẳng qua gốc: Y tỉ lệ với U.') : 'Các điểm nằm gần một đường thẳng qua gốc: Y tỉ lệ nghịch với v₀².';
      } else nx = !cuoi ? 'Chưa có số đo. Phóng hạt với v₀ vuông góc rồi bấm Ghi số đo ở tab Thí nghiệm.' : dt === 'U' ? 'Cần ít nhất hai lần đo cùng hạt, cùng d, L, v₀ nhưng U khác nhau.' : dt === 'v' ? 'Cần ít nhất hai lần đo cùng hạt, cùng d, L, U nhưng v₀ khác nhau.' : bui ? 'Hạt bụi còn chịu trọng lực nên không dùng cách này. Hãy đo với electron, proton, alpha hoặc hạt X.' : 'Cần ít nhất hai lần đo khác nhau của cùng một hạt' + ($('tuTinh').checked ? ', đã tính đúng q/m ở tab Số liệu.' : '.');
      if (!Array.isArray(kep)) kep = null;
    }
    $('nx').textContent = nx;
    const xs = [0, ...P.map(q => q[0])], ys = [0, ...P.map(q => q[1])]; let [x1, x2, y1, y2] = kep || [Math.min(...xs) * 1.12, Math.max(...xs) * 1.12, Math.min(...ys) * 1.15, Math.max(...ys) * 1.15];
    if (x2 - x1 < 1e-12) x2 = x1 + 1; if (y2 - y1 < 1e-12) y2 = y1 + 1; if (kep) { y1 *= 1.1; y2 *= 1.1; }
    const nac = m => { const q = 10 ** Math.floor(Math.log10(m / 4)); return [1, 2, 5, 10].map(x => x * q).find(x => m / x <= 5.5); }, sl = b => Math.max(0, -Math.floor(Math.log10(b) + 1e-9));
    const L0 = 48, T0 = 26, B0 = H - 42, X = v => L0 + (v - x1) / (x2 - x1) * (W - L0 - 16), Y = v => B0 - (v - y1) / (y2 - y1) * (B0 - T0); let s = '';
    if (P.length) {
      const a = nac(x2 - x1), b = nac(y2 - y1);
      for (let i = Math.ceil(x1 / a - 1e-9); i * a <= x2 * (1 + 1e-9); i++) s += `<path d="M${X(i * a)} ${T0}V${B0}" stroke="#e4eaeb"/><text x="${X(i * a)}" y="${B0 + 17}" text-anchor="middle">${so(i * a + 0, sl(a))}</text>`;
      for (let i = Math.ceil(y1 / b - 1e-9); i * b <= y2 * (1 + 1e-9); i++) s += `<path d="M${L0} ${Y(i * b)}H${W - 16}" stroke="#e4eaeb"/><text x="${L0 - 6}" y="${Y(i * b) + 4}" text-anchor="end">${so(i * b + 0, sl(b))}</text>`;
      if (kep) for (const [y, c] of [[kep[3], 'bản trên'], [kep[2], 'bản dưới']]) s += `<path d="M${X(kep[0])} ${Y(y)}H${X(kep[1])}" stroke="#7b8a92" stroke-width="4"/><text x="${W - 20}" y="${Y(y) + (y > 0 ? 17 : -8)}" text-anchor="end" style="fill:#5f5a68">${c}</text>`;
    }
    const tr0 = P.length ? Y(0) : B0, tr1 = P.length ? X(0) : L0;
    s += `<path d="M${L0} ${tr0}H${W - 12}M${tr1} ${T0 - 6}V${B0}" stroke="#1d1b22" stroke-width="1.5"/><text x="8" y="13" font-weight="600">${nY}</text><text x="${W - 12}" y="${H - 5}" text-anchor="end" font-weight="600">${nX}</text>`;
    if (duong.length) s += `<path d="${duong.map((q, i) => (i ? 'L' : 'M') + X(q[0]) + ' ' + Y(q[1])).join('')}" fill="none" stroke="#0b6a6f" stroke-width="2.5"/>`;
    s += P.map(q => `<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="5" fill="${mau}" stroke="#fff" stroke-width="1.5"/>`).join(''); svg.innerHTML = s;
  }
  new ResizeObserver(() => $('t-dt').hidden || veDoThi()).observe($('do'));

  /* ---------- Vòng lặp ---------- */
  const chu = (i, c) => { if ($(i).textContent !== c) $(i).textContent = c; };
  function moiKhung(giay) {
    if (!san) return; const q = p(), h = q.hat;
    if (kq && chay) { t = Math.min(kq.T, t + giay * +$('nhanh').value / kq.cham); $('tua').value = 1000 * t / kq.T; if (t >= kq.T) { chay = false; xong(); nutChoi(); } }
    const k = kq || VatLi.phong(q), c = VatLi.tai(k, kq ? t : 0);
    san.mh.datThongSo(q, loai(), hien); san.mh.capNhat(q, loai(), c, vet, kq && kq.T ? t / kq.T : 0, hien);
    chu('oT', so(c.t / h.dvT, 2) + ' ' + h.tenT); const qua = Math.min(q.d, Math.max(0, c.y + q.d / 2));
    chu('oX', kieu === 'doc' ? so((c.y + q.d / 2) * 100, 2) + ' cm' : so(c.x * 100, 2) + ' cm');
    chu('oY', kieu === 'doc' ? so(Math.abs(q.U) * qua / q.d, 0) + ' V' : so(c.y * 100, 2) + ' cm'); chu('oV', tocDo(Math.hypot(c.vx, c.vy), h));
    chu('cham', kq && kq.T ? `Chiếu chậm ${kh(kq.cham / +$('nhanh').value, 1)} lần` : 'Sẵn sàng phóng');
  }
  function batDau() { san = San.tao({ dung3D: MoHinh.tao, bao, moiKhung }); sanSang(true); }
  thanhV0(); nhanThanh(); veBang(); khoa();
  const cho = document.fonts ? Promise.race([document.fonts.load('600 60px "Be Vietnam Pro"', 'Fvxy'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  cho.catch(() => { }).then(batDau); // chờ phông để nhãn 3D vẽ đúng chữ, tối đa 1,5 giây
  window.ThiNghiem = { trangThai: () => ({ kq, t, chay, thach, ds }) };
})();
