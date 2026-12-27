/* Vật lí: hạt mang điện chuyển động giữa hai bản phẳng song song.
 * Gốc toạ độ ở mép trái, chính giữa hai bản; x dọc theo bản, y hướng lên. Đơn vị SI.
 * U = V(bản trên) − V(bản dưới), nên khi U > 0 thì vectơ E hướng xuống.
 * Lời giải là các đoạn chuyển động có gia tốc không đổi, tính chính xác, không tích phân số.
 */
(function (root) {
  const e = 1.602e-19, G = 9.8, D = 0.1, MAN = 0.08, BAY = 0.045; // D: từ mép bản đến màn; MAN: nửa chiều cao màn
  const u = 1.6605e-27;
  // cham: số lần làm chậm khi chiếu; dv: đơn vị của v0 trên thanh trượt
  const nang = { dv: 1e5, mu: 5, v: [2, 12, 0.1, 5], cham: 8e6, dvT: 1e-6, tenT: 'µs' };
  const HAT = {
    e: { ten: 'Electron', kh: 'e⁻', q: -e, m: 9.109e-31, dv: 1e7, mu: 7, v: [0.5, 4, 0.1, 2], cham: 3e8, dvT: 1e-9, tenT: 'ns' },
    p: { ten: 'Proton', kh: 'p', q: e, m: 1.6726e-27, ...nang },
    a: { ten: 'Hạt alpha', kh: 'α', q: 2 * e, m: 6.6447e-27, ...nang },
    b: { ten: 'Hạt bụi (có trọng lực)', kh: 'bụi', q: 1e-13, m: 1e-10, g: G, dv: 1, mu: 0, v: [0.5, 3, 0.05, 2], cham: 16, dvT: 1e-3, tenT: 'ms' },
    x: { ten: 'Hạt X (chưa biết)', kh: 'X', q: e, m: 2.0136 * u, an: true, ...nang }
  };
  const UNG_VIEN = [
    { ten: 'Proton ¹H⁺', q: e, m: 1.6726e-27 }, { ten: 'Deuteron ²H⁺', q: e, m: 2.0136 * u },
    { ten: 'Triton ³H⁺', q: e, m: 3.0155 * u }, { ten: 'Ion ⁷Li⁺', q: e, m: 7.0155 * u }
  ];

  // Thời điểm dương nhỏ nhất để v·t + a·t²/2 = s
  function thoiDiem(a, v, s, min) {
    const r = [];
    if (Math.abs(a) < 1e-300) { if (v) r.push(s / v); }
    else {
      const del = v * v + 2 * a * s; if (del < 0) return Infinity;
      const k = -(v + (v < 0 ? -1 : 1) * Math.sqrt(del));
      r.push(k / a); if (k) r.push(-2 * s / k);
    }
    return Math.min(Infinity, ...r.filter(t => t > min));
  }

  const giaToc = p => -p.hat.q * p.U / (p.hat.m * p.d) - (p.hat.g || 0);

  /* p: {hat, kieu: 'vuong' | 'xien' | 'doc', U, d, L, v0, goc (rad)} */
  function phong(p) {
    const { hat, kieu, d, L, v0 } = p, g = hat.g || 0, ay = giaToc(p);
    const x0 = kieu === 'doc' ? L / 2 : 0, y0 = kieu === 'doc' ? -d / 2 : kieu === 'xien' ? -d / 2 + 0.002 : 0;
    const goc = kieu === 'doc' ? Math.PI / 2 : kieu === 'xien' ? p.goc : 0;
    const vx = kieu === 'doc' ? 0 : v0 * Math.cos(goc), vy = v0 * Math.sin(goc);
    const kq = { p: { ...p }, ay, x0, y0, vx, vy, doan: [], ket: '', T: 0 };
    if (!v0 && ay <= 0) { kq.ket = 'dungYen'; kq.doan.push({ t: 0, x: x0, y: y0, vx: 0, vy: 0, a: 0 }); return kq; }
    kq.doan.push({ t: 0, x: x0, y: y0, vx, vy, a: ay });
    const min = 1e-9 * d / Math.max(v0, Math.sqrt(Math.abs(ay) * d));
    const tR = vx > 0 ? L / vx : Infinity;
    const tTren = thoiDiem(ay, vy, d / 2 - y0, min), tDuoi = thoiDiem(ay, vy, -d / 2 - y0, min);
    const t1 = Math.min(tR, tTren, tDuoi), c = tai(kq, t1);
    kq.tTruong = t1; kq.ra = c;
    if (kieu === 'doc') {
      if (tDuoi < tTren) { kq.ket = 'quayLai'; kq.T = t1; kq.cao = y0 - vy * vy / (2 * ay) + d / 2; return kq; }
      kq.ket = 'loTren'; c.y = d / 2;
      kq.doan.push({ t: t1, x: c.x, y: c.y, vx: 0, vy: c.vy, a: -g });
      kq.T = t1 + Math.min(thoiDiem(-g, c.vy, BAY, 0), g ? c.vy / g : Infinity);
      return kq;
    }
    if (t1 < tR) { kq.ket = tTren < tDuoi ? 'banTren' : 'banDuoi'; kq.T = t1; return kq; }
    kq.doan.push({ t: t1, x: L, y: c.y, vx, vy: c.vy, a: -g });
    const t2 = D / vx; kq.T = t1 + t2; kq.Y = c.y + c.vy * t2 - g * t2 * t2 / 2;
    kq.ket = Math.abs(kq.Y) <= MAN ? 'man' : 'truot';
    return kq;
  }

  function tai(kq, t) {
    let s = kq.doan[0]; for (const o of kq.doan) if (t > o.t) s = o;
    const k = t - s.t;
    return { t, x: s.x + s.vx * k, y: s.y + s.vy * k + s.a * k * k / 2, vx: s.vx, vy: s.vy + s.a * k, a: s.a, trong: s === kq.doan[0] };
  }

  // Tỉ số q/m suy từ độ lệch Y trên màn khi v0 vuông góc với đường sức (bỏ qua trọng lực)
  const heSo = r => -r.U * r.L * (r.L / 2 + D) / (r.d * r.v0 * r.v0); // Y = (q/m)·heSo
  const tiSo = r => r.Y / heSo(r);

  const hoiQuyQuaGoc = P => P.reduce((s, p) => s + p[0] * p[1], 0) / P.reduce((s, p) => s + p[0] * p[0], 0);
  function hoiQuy(P) {
    const n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, my = P.reduce((s, p) => s + p[1], 0) / n;
    const xx = P.reduce((s, p) => s + (p[0] - mx) ** 2, 0), a = xx ? P.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / xx : 0;
    return [a, my - a * mx];
  }

  const api = { e, G, D, MAN, HAT, UNG_VIEN, phong, tai, giaToc, heSo, tiSo, hoiQuy, hoiQuyQuaGoc };
  if (typeof module !== 'undefined') module.exports = api; else root.VatLi = api;
})(this);
