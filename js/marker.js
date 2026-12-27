/* Nhận dạng thẻ marker vuông và tính vị trí, hướng của thẻ so với camera.
 * Không dùng thư viện ngoài. Ảnh chỉ được xử lí trên máy, không gửi đi đâu.
 * Các bước: ngưỡng thích nghi -> vùng tối liên thông -> bao lồi -> tứ giác
 *           -> tinh chỉnh cạnh -> đọc ô mã -> tính tư thế.
 */
(function (root) {
  // Phần lõi 4x4 (1 = trắng, 0 = đen), bao quanh là viền đen dày 1 ô
  const MAU = ['1101', '0010', '1000', '0110'];
  const BITS = MAU.join('').split('').map(Number);
  const N = 6;

  function giaiHe(a, b) { // Gauss có chọn trụ
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j;
      if (Math.abs(a[p][i]) < 1e-14) return null;
      [a[i], a[p]] = [a[p], a[i]]; [b[i], b[p]] = [b[p], b[i]];
      for (let j = i + 1; j < n; j++) {
        const f = a[j][i] / a[i][i];
        for (let k = i; k < n; k++) a[j][k] -= f * a[i][k];
        b[j] -= f * b[i];
      }
    }
    const x = new Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let s = b[i];
      for (let k = i + 1; k < n; k++) s -= a[i][k] * x[k];
      x[i] = s / a[i][i];
    }
    return x;
  }

  function homography(src, dst) {
    const a = [], b = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = dst[i];
      a.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      a.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    const h = giaiHe(a, b);
    return h && [...h, 1];
  }
  const chieu = (h, x, y) => {
    const w = h[6] * x + h[7] * y + h[8];
    return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
  };

  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  function dienTich(p) {
    let s = 0;
    for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; }
    return s / 2;
  }
  function baoLoi(pts) {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const nua = ds => {
      const h = [];
      for (const p of ds) { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }
      h.pop(); return h;
    };
    return nua(pts).concat(nua(pts.slice().reverse()));
  }

  class BoNhanDang {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.g = new Uint8Array(w * h);
      this.sum = new Uint32Array((w + 1) * (h + 1));
      this.toi = new Uint8Array(w * h);
      this.stack = new Int32Array(w * h);
    }

    // rgba: dữ liệu ImageData; f: tiêu cự theo pixel; size: cạnh hình vuông đen
    tim(rgba, f, size) {
      const { w, h, g, sum, toi, stack } = this;
      for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
      const W = w + 1;
      for (let y = 0; y < h; y++) {
        let s = 0;
        for (let x = 0; x < w; x++) { s += g[y * w + x]; sum[(y + 1) * W + x + 1] = sum[y * W + x + 1] + s; }
      }
      const R = Math.max(8, w >> 4);
      for (let y = 0; y < h; y++) {
        const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
        for (let x = 0; x < w; x++) {
          const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1);
          const s = sum[y1 * W + x1] - sum[y0 * W + x1] - sum[y1 * W + x0] + sum[y0 * W + x0];
          toi[y * w + x] = (g[y * w + x] + 6) * (x1 - x0) * (y1 - y0) < s * 0.93 ? 1 : 0;
        }
      }
      let best = null;
      for (let s0 = 0; s0 < toi.length; s0++) {
        if (toi[s0] !== 1) continue;
        // Loang vùng tối, giữ điểm mép trái và phải của mỗi hàng
        let top = 0, minX = w, maxX = 0, minY = h, maxY = 0;
        const lo = new Map(), hi = new Map();
        stack[top++] = s0; toi[s0] = 2;
        while (top) {
          const p = stack[--top], x = p % w, y = (p / w) | 0;
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
          const a = lo.get(y), b = hi.get(y);
          if (a === undefined || x < a) lo.set(y, x);
          if (b === undefined || x > b) hi.set(y, x);
          if (x > 0 && toi[p - 1] === 1) { toi[p - 1] = 2; stack[top++] = p - 1; }
          if (x < w - 1 && toi[p + 1] === 1) { toi[p + 1] = 2; stack[top++] = p + 1; }
          if (y > 0 && toi[p - w] === 1) { toi[p - w] = 2; stack[top++] = p - w; }
          if (y < h - 1 && toi[p + w] === 1) { toi[p + w] = 2; stack[top++] = p + w; }
        }
        if (maxX - minX < 18 || maxY - minY < 12) continue;
        if (minX < 1 || minY < 1 || maxX > w - 2 || maxY > h - 2) continue;
        const pts = [];
        for (const [y, x] of lo) pts.push([x, y]);
        for (const [y, x] of hi) pts.push([x, y]);
        const hull = baoLoi(pts);
        if (hull.length < 4) continue;
        const dt = Math.abs(dienTich(hull));
        const q = hull.slice();
        while (q.length > 4) {
          let k = 0, m = Infinity;
          for (let i = 0; i < q.length; i++) {
            const c = Math.abs(cross(q[(i + q.length - 1) % q.length], q[i], q[(i + 1) % q.length]));
            if (c < m) { m = c; k = i; }
          }
          q.splice(k, 1);
        }
        if (dt < 200 || Math.abs(dienTich(q)) < 0.86 * dt) continue;
        if (dienTich(q) < 0) q.reverse(); // chiều kim đồng hồ trên ảnh
        const goc = this.tinhChinh(q);
        const kq = goc && this.docMa(goc);
        if (kq && (!best || dt > best.dt)) best = { goc: kq, dt };
      }
      if (!best) return null;
      const tuThe = this.tinhTuThe(best.goc, f, size);
      return tuThe && { goc: best.goc, ...tuThe };
    }

    mau(x, y) {
      const { w, h, g } = this;
      x = Math.max(0, Math.min(w - 1.001, x)); y = Math.max(0, Math.min(h - 1.001, y));
      const i = x | 0, j = y | 0, a = x - i, b = y - j, p = j * w + i;
      return (g[p] * (1 - a) + g[p + 1] * a) * (1 - b) + (g[p + w] * (1 - a) + g[p + w + 1] * a) * b;
    }

    // Dò cạnh dưới mức pixel rồi giao các đường thẳng khớp được
    tinhChinh(q) {
      const lines = [];
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4];
        const len = Math.hypot(bx - ax, by - ay);
        if (len < 8) return null;
        const nx = (by - ay) / len, ny = -(bx - ax) / len; // hướng ra ngoài
        const P = [];
        for (let k = 0; k < 16; k++) {
          const t = 0.1 + 0.8 * k / 15, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
          const G = [];
          for (let d = -3; d <= 3; d += 0.5) G.push(this.mau(x + nx * (d + 0.75), y + ny * (d + 0.75)) - this.mau(x + nx * (d - 0.75), y + ny * (d - 0.75)));
          let m = 0;
          for (let j = 1; j < G.length; j++) if (G[j] > G[m]) m = j;
          if (G[m] < 12) continue;
          let d = -3 + m * 0.5;
          if (m > 0 && m < G.length - 1) { const c = G[m - 1] - 2 * G[m] + G[m + 1]; if (c < 0) d += 0.25 * (G[m - 1] - G[m + 1]) / c; }
          P.push([x + nx * d, y + ny * d]);
        }
        if (P.length < 8) return null;
        const khop = ds => {
          let mx = 0, my = 0; for (const p of ds) { mx += p[0]; my += p[1]; } mx /= ds.length; my /= ds.length;
          let xx = 0, xy = 0, yy = 0;
          for (const p of ds) { const dx = p[0] - mx, dy = p[1] - my; xx += dx * dx; xy += dx * dy; yy += dy * dy; }
          const an = 0.5 * Math.atan2(2 * xy, xx - yy), a = -Math.sin(an), b = Math.cos(an);
          return [a, b, a * mx + b * my];
        };
        let l = khop(P);
        const tot = P.filter(p => Math.abs(l[0] * p[0] + l[1] * p[1] - l[2]) < 1);
        if (tot.length >= 6) l = khop(tot);
        lines.push(l);
      }
      const out = [];
      for (let i = 0; i < 4; i++) {
        const l = lines[(i + 3) % 4], m = lines[i], d = l[0] * m[1] - l[1] * m[0];
        if (Math.abs(d) < 1e-3) return null;
        const p = [(l[2] * m[1] - l[1] * m[2]) / d, (l[0] * m[2] - l[2] * m[0]) / d];
        if (Math.hypot(p[0] - q[i][0], p[1] - q[i][1]) > 8) return null;
        out.push(p);
      }
      return out;
    }

    // Trả về 4 góc theo thứ tự trên-trái, trên-phải, dưới-phải, dưới-trái của thẻ
    docMa(q) {
      const H = homography([[0, 0], [N, 0], [N, N], [0, N]], q);
      if (!H) return null;
      const v = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        let s = 0;
        for (const dx of [0.3, 0.5, 0.7]) for (const dy of [0.3, 0.5, 0.7]) { const p = chieu(H, c + dx, r + dy); s += this.mau(p[0], p[1]); }
        v.push(s / 9);
      }
      const mn = Math.min(...v), mx = Math.max(...v);
      if (mx - mn < 30) return null;
      const T = (mn + mx) / 2, bit = (r, c) => v[r * N + c] > T ? 1 : 0;
      let loi = 0;
      for (let i = 0; i < N; i++) loi += bit(0, i) + bit(N - 1, i) + (i && i < N - 1 ? bit(i, 0) + bit(i, N - 1) : 0);
      if (loi > 1) return null;
      for (let k = 0; k < 4; k++) {
        let sai = 0;
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
          let y = r, x = c; // xoay mẫu k lần 90 độ
          for (let j = 0; j < k; j++) [y, x] = [x, 3 - y];
          if (bit(y + 1, x + 1) !== BITS[r * 4 + c]) sai++;
        }
        if (sai <= 1) return [0, 1, 2, 3].map(i => q[(i + k) % 4]);
      }
      return null;
    }

    // Kết quả: R (3 cột trục của thẻ) và t trong hệ camera x phải, y xuống, z ra trước
    tinhTuThe(goc, f, size) {
      const s = size / 2, obj = [[-s, s], [s, s], [s, -s], [-s, -s]];
      const im = goc.map(p => [(p[0] - this.w / 2) / f, (p[1] - this.h / 2) / f]);
      const H = homography(obj, im);
      if (!H) return null;
      let a = [H[0], H[3], H[6]], b = [H[1], H[4], H[7]], t = [H[2], H[5], H[8]];
      const nm = v => Math.hypot(...v), k = 2 / (nm(a) + nm(b));
      if (!isFinite(k)) return null;
      t = t.map(x => x * k); a = a.map(x => x * k); b = b.map(x => x * k);
      const na = nm(a); a = a.map(x => x / na);
      const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      b = b.map((x, i) => x - d * a[i]); const nb = nm(b); b = b.map(x => x / nb);
      const cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      let R = [a, b, cr(a, b)]; // R[cột][hàng]
      const quay = (R, w) => { // Rodrigues, nhân bên trái
        const th = nm(w); if (th < 1e-12) return R;
        const u = w.map(x => x / th), c = Math.cos(th), S = Math.sin(th);
        return R.map(v => { const x = cr(u, v), e = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; return v.map((q, i) => q * c + x[i] * S + u[i] * e * (1 - c)); });
      };
      const du = (R, t) => {
        const o = [];
        obj.forEach(([X, Y], i) => {
          const p = [0, 1, 2].map(j => R[0][j] * X + R[1][j] * Y + t[j]);
          o.push(p[0] / p[2] - im[i][0], p[1] / p[2] - im[i][1]);
        });
        return o;
      };
      const cp = o => o.reduce((q, x) => q + x * x, 0);
      let e = du(R, t), lam = 1e-4;
      for (let it = 0; it < 12; it++) { // Levenberg–Marquardt trên sai số chiếu
        const J = [], eps = 1e-6;
        for (let j = 0; j < 6; j++) {
          const w = [0, 0, 0], T = t.slice();
          if (j < 3) w[j] = eps; else T[j - 3] += eps * t[2];
          const e2 = du(quay(R, w), T);
          J.push(e2.map((x, i) => (x - e[i]) / eps));
        }
        const M = J.map((r, i) => J.map((c, j) => r.reduce((q, x, n) => q + x * c[n], 0) * (i === j ? 1 + lam : 1)));
        const x = giaiHe(M, J.map(r => -r.reduce((q, v, n) => q + v * e[n], 0)));
        if (!x) break;
        const R2 = quay(R, x.slice(0, 3)), t2 = t.map((v, i) => v + x[i + 3] * t[2]), e2 = du(R2, t2);
        if (cp(e2) < cp(e)) { const nho = cp(e) - cp(e2) < 1e-14; R = R2; t = t2; e = e2; lam /= 5; if (nho) break; }
        else lam *= 10;
      }
      return t[2] > 0 ? { R, t, saiSo: Math.sqrt(cp(e) / 4) * f } : null;
    }
  }

  function svg(canh) { // canh: cạnh hình vuông đen (mm)
    const o = canh / N;
    let s = `<rect width="${canh}" height="${canh}" fill="#000"/>`;
    BITS.forEach((b, i) => { if (b) s += `<rect x="${(1 + i % 4) * o}" y="${(1 + (i >> 2)) * o}" width="${o + 0.02}" height="${o + 0.02}" fill="#fff"/>`; });
    return s;
  }

  const api = { BoNhanDang, BITS, N, svg, homography, chieu };
  if (typeof module !== 'undefined') module.exports = api; else root.Marker = api;
})(this);
