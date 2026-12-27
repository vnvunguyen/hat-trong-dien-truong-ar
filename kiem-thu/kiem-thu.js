// Chạy: node kiem-thu/kiem-thu.js
const V = require('../js/vat-li.js'), M = require('../js/marker.js'), assert = require('assert');
const { HAT, D, e } = V, gan = (a, b, s = 1e-6, n = '') => assert(Math.abs(a - b) <= s * Math.max(Math.abs(a), Math.abs(b), 1e-15), `${n}: ${a} khác ${b}`);
let n = 0; const ca = (ten, f) => { f(); n++; console.log('đạt:', ten); };
const goc = { hat: HAT.e, kieu: 'vuong', U: 200, d: 0.04, L: 0.1, v0: 2e7, goc: 0 };

ca('chiều lệch theo dấu điện tích và dấu U', () => {
  for (const [h, U, s] of [['e', 200, 1], ['e', -200, -1], ['p', 200, -1], ['p', -200, 1], ['a', 200, -1]])
    assert.equal(Math.sign(V.phong({ ...goc, hat: HAT[h], U, v0: HAT[h].dv * HAT[h].v[3] }).ra.y), s, h + U);
});
ca('công thức h, tan góc lệch, Y trong SGK', () => {
  const k = V.phong(goc), a = 1.602e-19 * 200 / (9.109e-31 * 0.04), h = a * 0.01 / (2 * 4e14);
  gan(k.ra.y, h); gan(k.ra.vy / k.ra.vx, 2 * h / 0.1); gan(k.Y, 2 * h / 0.1 * (0.05 + D)); assert.equal(k.ket, 'man');
});
ca('y tỉ lệ với x² (1 : 4 : 9 : 16)', () => {
  const k = V.phong(goc), y = [1, 2, 3, 4].map(i => V.tai(k, k.tTruong * i / 4).y); y.forEach((v, i) => gan(v / y[0], (i + 1) ** 2));
});
ca('so với tích phân số từng bước, mọi hạt và mọi kiểu phóng', () => {
  let dem = 0;
  for (const id in HAT) for (const kieu of ['vuong', 'xien', 'doc']) for (const U of [-500, -130, 0, 90, 500]) for (const kv of [0.3, 0.7, 1]) for (const d of [0.02, 0.08]) {
    const hat = HAT[id], p = { hat, kieu, U, d, L: 0.1, v0: hat.dv * hat.v[1] * kv, goc: 0.8 }, k = V.phong(p);
    const N = 20000, dt = k.T / N; let { x0: x, y0: y, vx, vy } = k;
    for (let i = 0; i < N; i++) { // điện trường chỉ có giữa hai bản
      const tr = x < p.L && Math.abs(y) <= d / 2 + 1e-12, a = (tr ? -hat.q * U / d / hat.m : 0) - (hat.g || 0);
      x += vx * dt; y += vy * dt + a * dt * dt / 2; vy += a * dt;
    }
    const c = V.tai(k, k.T); assert(Math.hypot(c.x - x, c.y - y) < 2e-4, [id, kieu, U, kv, d, k.ket, c.x - x, c.y - y].join(' ')); dem++;
  }
  assert.equal(dem, 5 * 3 * 5 * 3 * 2);
});
ca('hạt không xuyên qua bản', () => {
  for (const U of [-500, 500]) for (const goc2 of [0.2, 0.9, 1.3]) for (const kieu of ['vuong', 'xien']) {
    const p = { ...goc, U, kieu, goc: goc2, d: 0.03 }, k = V.phong(p);
    for (let i = 0; i <= 200; i++) { const c = V.tai(k, k.T * i / 200); if (c.x < p.L) assert(Math.abs(c.y) <= p.d / 2 + 1e-9); }
  }
});
ca('dọc đường sức: định lí động năng ½mv² − ½mv₀² = eU', () => {
  const k = V.phong({ ...goc, kieu: 'doc', v0: 0, U: 300 }); assert.equal(k.ket, 'loTren'); gan(9.109e-31 * k.ra.vy ** 2 / 2, e * 300);
  const k2 = V.phong({ ...goc, kieu: 'doc', v0: 1.5e7, U: -300 }); gan(9.109e-31 * (1.5e7 ** 2 - k2.ra.vy ** 2) / 2, e * 300);
});
ca('dọc đường sức: bị hãm thì dừng rồi quay lại với tốc độ cũ', () => {
  const k = V.phong({ ...goc, kieu: 'doc', v0: 1e7, U: -500 }); assert.equal(k.ket, 'quayLai'); gan(k.ra.vy, -1e7);
  gan(k.cao, 9.109e-31 * 1e14 / 2 / (e * 500) * 0.04);
  assert.equal(V.phong({ ...goc, kieu: 'doc', v0: 0, U: -500 }).ket, 'dungYen');
});
ca('hạt bụi cân bằng khi qE = mg', () => {
  const k = V.phong({ ...goc, hat: HAT.b, U: -392, v0: 2 }); assert(Math.abs(k.ay) < 1e-9); assert(Math.abs(k.ra.y) < 1e-9);
});
ca('suy ngược q/m từ Y', () => { for (const id of ['e', 'p', 'a']) { const h = HAT[id], p = { ...goc, hat: h, U: 120, v0: h.dv * h.v[3] }; gan(V.tiSo({ ...p, Y: V.phong(p).Y }), h.q / h.m); } });
ca('hồi quy', () => { const [a, b] = V.hoiQuy([[0, 1], [1, 3], [2, 5]]); gan(a, 2); gan(b, 1); gan(V.hoiQuyQuaGoc([[1, 2], [2, 4]]), 2); });
ca('nhận dạng thẻ marker và tính tư thế', () => {
  const w = 480, h = 360, f = 408, rgba = new Uint8ClampedArray(w * h * 4), c = Math.cos(0.7), s = Math.sin(0.7);
  // thẻ nghiêng 0,7 rad quanh trục x, tâm ở (0,02; 0,01; 0,5)
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    const dx = (u + .5 - w / 2) / f, dy = (v + .5 - h / 2) / f; // X = (x, -y·c, y·s) + t
    const T = [0.02, 0.01, 0.5], z = (T[2] * c + T[1] * s) / (c + dy * s), X = dx * z - T[0], Y = Math.abs(s) > .1 ? (z - T[2]) / s : 0;
    let g = 170; if (Math.abs(X) < .065 && Math.abs(Y) < .065) g = 235;
    if (Math.abs(X) < .05 && Math.abs(Y) < .05) { const i = Math.floor((X + .05) * 60), j = Math.floor((.05 - Y) * 60); g = i > 0 && i < 5 && j > 0 && j < 5 && M.BITS[(j - 1) * 4 + i - 1] ? 235 : 20; }
    rgba.set([g, g, g, 255], (v * w + u) * 4);
  }
  const k = new M.BoNhanDang(w, h).tim(rgba, f, 0.1); assert(k, 'không thấy thẻ');
  assert(Math.hypot(k.t[0] - .02, k.t[1] - .01, k.t[2] - .5) < .008, k.t.join()); 
});
console.log(`\n${n} mục đạt`);
