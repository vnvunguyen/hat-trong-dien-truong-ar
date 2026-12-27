/* Mô hình 3D: súng phóng hạt, hai bản phẳng tích điện, màn huỳnh quang.
 * Kích thước thật tính bằng mét, trục y hướng lên, bàn ở y = 0.
 */
(function () {
  const { D, MAN } = VatLi, YC = 0.115, RONG = 0.07, DAY = 0.004;
  const MAU = { duong: '#e0293e', am: '#2f74ff', E: '#c98a00', v: '#00a878', F: '#ff6a00', hat: { e: '#39a0ff', p: '#ff4d5e', a: '#ff9d2e', b: '#b08d64', x: '#b76bff' } };

  function tao(THREE) {
    const goc = new THREE.Group(), bo = new THREE.Group(); goc.add(bo);
    const std = (color, metalness, roughness, o) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...o });
    const phang = (color, o) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o });
    const kimDac = std('#c3cad1', 0.9, 0.3), den = std('#22282e', 0.1, 0.55), su = std('#f1ece1', 0, 0.35), dong = std('#c8923e', 0.95, 0.3);
    const them = (geo, mat, x = 0, y = 0, z = 0, cha = bo, bong = true) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = bong; cha.add(m); return m;
    };
    const hop = (a, b, c) => new THREE.BoxGeometry(a, b, c), tru = (a, b, h, n = 32) => new THREE.CylinderGeometry(a, b, h, n);

    /* Nhãn chữ luôn quay về phía người xem */
    function nhan(chu, mau, cao = 0.013) {
      const c = document.createElement('canvas'), g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, toneMapped: false })); s.renderOrder = 20;
      const f = '600 60px "Be Vietnam Pro","Segoe UI",sans-serif', f2 = f.replace('60px', '40px'), [chinh, duoi = ''] = chu.split('|'); // sau dấu | là chỉ số dưới
      g.font = f; const w1 = g.measureText(chinh).width; g.font = f2; const w2 = g.measureText(duoi).width;
      c.width = Math.ceil(w1 + w2) + 44; c.height = 92; g.textBaseline = 'middle';
      g.fillStyle = '#fffffff2'; g.beginPath(); g.roundRect(2, 2, c.width - 4, 88, 22); g.fill(); g.fillStyle = mau; g.font = f; g.fillText(chinh, 22, 47); g.font = f2; g.fillText(duoi, 22 + w1, 62);
      s.scale.set(cao * c.width / 92, cao, 1); bo.add(s); return s;
    }
    /* Mũi tên vectơ: đuôi ở gốc nhóm, hướng theo +y trước khi xoay */
    const oTru = tru(1, 1, 1, 12).translate(0, 0.5, 0), oNon = new THREE.ConeGeometry(1, 1, 16).translate(0, 0.5, 0), OY = new THREE.Vector3(0, 1, 0), h1 = new THREE.Vector3();
    function muiTen(mau, r, chu, cha = bo) {
      const n = new THREE.Group(), m = phang(mau), a = new THREE.Mesh(oTru, m), b = new THREE.Mesh(oNon, m); n.add(a, b); cha.add(n);
      const s = chu && nhan(chu, mau);
      return { n, dat(x, y, dx, dy, hien = true, z = 0, ne = 0) {
        const l = Math.hypot(dx, dy), ok = hien && l > r * 5; n.visible = ok; if (s) s.visible = ok; if (!ok) return;
        const c = Math.min(l * 0.45, r * 7); n.position.set(x, y, z); n.quaternion.setFromUnitVectors(OY, h1.set(dx / l, dy / l, 0));
        a.scale.set(r, l - c, r); b.scale.set(r * 2.9, c, r * 2.9); b.position.y = l - c;
        if (s) s.position.set(x + dx * (1 + 0.011 / l), y + dy * (1 + 0.011 / l) + ne, z);
      } };
    }

    /* Đế và bản tụ */
    const de = them(hop(1, 0.008, 0.11), den, 0, 0.004);
    const kimTrong = std('#c3cad1', 0.5, 0.3, { transparent: true, opacity: 0.42, depthWrite: false }); // bản trên trong mờ để nhìn từ trên vẫn thấy hạt
    const ban = [1, -1].map(s => {
      const kim = s > 0 ? kimTrong : kimDac;
      const n = new THREE.Group(); bo.add(n);
      const dac = them(hop(1, DAY, RONG), kim, 0, 0, 0, n), lo = new THREE.Group(); n.add(lo);
      // Bản có lỗ để hạt chuyển động dọc đường sức chui qua: ghép từ bốn tấm
      const R = 0.005, tam = [1, -1].map(k => them(hop(1, DAY, RONG), kim, 0, 0, 0, lo)), hep = [1, -1].map(k => them(hop(2 * R, DAY, RONG / 2 - R), kim, 0, 0, k * (RONG / 4 + R / 2), lo));
      const dau = Array.from({ length: 10 }, () => {
        const d = new THREE.Group(), m = phang(MAU.duong); d.add(new THREE.Mesh(hop(0.007, 0.0018, 0.001), m), new THREE.Mesh(hop(0.0018, 0.007, 0.001), m)); n.add(d);
        const o = d.clone(); o.position.z = -1; n.add(o); return { d, o, m };
      });
      const cot = them(tru(0.004, 0.004, 1, 20), su, 0, 0, -RONG / 2 - 0.006, n), kep = them(hop(0.014, 0.008, 0.018), su, 0, 0, -RONG / 2 - 0.003, n);
      return { s, n, dac, lo, tam, hep, dau, cot, kep, R };
    });

    /* Đường sức: số đường tăng theo độ lớn E */
    const duong = Array.from({ length: 22 }, () => muiTen(MAU.E, 0.00055)), nE = nhan('E', MAU.E);

    /* Súng phóng hạt */
    const sung = new THREE.Group(); bo.add(sung);
    them(tru(0.011, 0.011, 0.044), den, 0, -0.036, 0, sung); them(tru(0.0115, 0.0115, 0.004), dong, 0, -0.03, 0, sung); them(tru(0.0115, 0.0115, 0.004), dong, 0, -0.046, 0, sung);
    them(tru(0.0035, 0.008, 0.012), dong, 0, -0.008, 0, sung);
    const coSung = them(tru(0.005, 0.007, 1, 24), den);

    /* Màn huỳnh quang có thước chia milimét, số đo cm */
    const man = new THREE.Group(); bo.add(man);
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 1280; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    veMan(cv.getContext('2d'), 640, 1280, []);
    const RM = MAN, mMan = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.93, toneMapped: false });
    for (const k of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(RM, 2 * MAN), mMan); m.rotation.y = k * Math.PI / 2; m.position.set(k * 0.0008, 0, 0); man.add(m); }
    for (const k of [-1, 1]) { them(hop(0.004, 2 * MAN + 0.008, 0.004), den, 0, 0, k * (RM / 2 + 0.002), man); them(hop(0.004, 0.004, RM + 0.008), den, 0, k * (MAN + 0.002), 0, man); }
    const chanMan = them(hop(0.012, YC - MAN, 0.03), den);
    const dich = new THREE.Group(); man.add(dich);
    { const m = phang('#ff2fa0', { side: THREE.DoubleSide }); for (const r of [0.0035, 0.007]) { const v = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0013, 8, 40), m); v.rotation.y = Math.PI / 2; dich.add(v); } }

    /* Hạt, vectơ, vết */
    const hat = them(new THREE.SphereGeometry(0.0038, 24, 16), phang('#fff'), 0, 0, 0, bo, false);
    const cg = document.createElement('canvas'); cg.width = cg.height = 64; { const g = cg.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, '#fffc'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
    const quang = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cg), transparent: true, depthWrite: false, toneMapped: false })); quang.scale.setScalar(0.022); hat.add(quang);
    const vV = muiTen(MAU.v, 0.0009, 'v'), vX = muiTen('#0f8f8a', 0.0006, 'v|x'), vY = muiTen('#0f8f8a', 0.0006, 'v|y'), vF = muiTen(MAU.F, 0.0009, 'F'), vP = muiTen('#8a6a45', 0.0009, 'P');
    const vet = []; // {n, ong, nut, kq}
    const oNut = new THREE.SphereGeometry(0.0021, 14, 10), CAT = 160;
    function themVet(kq, loai) {
      const P = [], N = 220; for (let i = 0; i <= N; i++) { const c = VatLi.tai(kq, kq.T * i / N); P.push(new THREE.Vector3(c.x, YC + c.y, 0)); }
      const cong = new THREE.CatmullRomCurve3(P); cong.getPointAt = cong.getPoint; cong.getTangentAt = (t, o) => { const c = VatLi.tai(kq, kq.T * Math.min(1, Math.max(0, t))); return (o || new THREE.Vector3()).set(c.vx, c.vy || (c.vx ? 0 : 1), 0).normalize(); };
      const m = phang(MAU.hat[loai], { transparent: true }), n = new THREE.Group(), ong = new THREE.Mesh(new THREE.TubeGeometry(cong, CAT, 0.0009, 8), m); n.add(ong); bo.add(n);
      const nut = []; const m2 = phang('#fff', { transparent: true }), vien = phang('#111820', { transparent: true, side: THREE.BackSide });
      for (let i = 0; i <= 8; i++) { const t = kq.tNhip * i; if (t > kq.tTruong * 1.0001) break; const c = VatLi.tai(kq, t), q = new THREE.Mesh(oNut, m2), w = new THREE.Mesh(oNut, vien); w.scale.setScalar(1.25); q.add(w); q.position.set(c.x, YC + c.y, 0); n.add(q); nut.push({ q, t }); }
      let cham = null; if (kq.ket === 'man') { cham = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 16, 12), m); cham.position.set(kq.p.L + D, YC + kq.Y, 0); n.add(cham); }
      const v = { n, ong, nut, cham, kq, mat: [m, m2, vien] }; vet.push(v); return v;
    }
    function xoaVet(v) { const i = vet.indexOf(v); if (i < 0) return; vet.splice(i, 1); bo.remove(v.n); v.ong.geometry.dispose(); v.mat.forEach(m => m.dispose()); }

    let cu = '';
    /* Dựng lại hình học khi thông số đổi. p: thông số phóng, loai: mã hạt */
    function datThongSo(p, loai, hien) {
      const { U, d, L, kieu } = p, k = [U, d, L, kieu, p.goc, loai, hien.E, p.v0].join(); if (k === cu) return; cu = k;
      const doc = kieu === 'doc', E = Math.abs(U) / d; bo.position.x = doc ? -L / 2 : -(L + D) / 2;
      const trai = -0.06, phai = doc ? L + 0.02 : L + D + 0.02; de.scale.x = phai - trai; de.position.x = (phai + trai) / 2;
      const soDau = U ? Math.min(10, 2 + Math.round(Math.abs(U) / 65)) : 0;
      for (const b of ban) {
        const y = YC + b.s * (d / 2 + DAY / 2); b.n.position.set(L / 2, y, 0); b.dac.visible = !doc; b.lo.visible = doc; b.dac.scale.x = L;
        b.tam.forEach((t, i) => { const w = L / 2 - b.R; t.scale.x = w; t.position.x = (i ? -1 : 1) * (b.R + w / 2); });
        b.cot.scale.y = y; b.cot.position.set(b.s * L * 0.3, -y / 2, -RONG / 2 - 0.006); b.kep.position.x = b.s * L * 0.3;
        const duongKhong = U * b.s > 0;
        b.dau.forEach(({ d: a, o, m }, i) => {
          a.visible = o.visible = i < soDau; m.color.set(duongKhong ? MAU.duong : MAU.am); const x = (i + 0.5 - soDau / 2) * L / Math.max(1, soDau);
          for (const [g, z] of [[a, 1], [o, -1]]) { g.position.set(x, b.s * 0.0055, z * (RONG / 2 + 0.0006)); g.children[1].visible = duongKhong; }
        });
      }
      const m = hien.E && U ? Math.max(3, Math.min(11, Math.round(2 + 9 * Math.sqrt(E / 25000)))) : 0;
      duong.forEach((g, i) => { const c = i % 11, z = i < 11 ? 0.024 : -0.024; const x = (c + 0.5) * L / (m || 1), s = U > 0 ? 1 : -1; g.dat(x, YC + s * (d / 2 - 0.001), 0, -s * (d - 0.002), c < m, z); });
      nE.visible = m > 0; nE.position.set(L + 0.009, YC, 0.024);
      const a = doc ? Math.PI / 2 : kieu === 'xien' ? p.goc : 0, x0 = doc ? L / 2 : 0, y0 = doc ? -d / 2 - DAY : kieu === 'xien' ? -d / 2 + 0.002 : 0;
      sung.position.set(x0 - Math.cos(a) * 0.002, YC + y0 - Math.sin(a) * 0.002, 0); sung.rotation.z = a - Math.PI / 2; sung.scale.setScalar(doc ? Math.min(1, (YC - d / 2 - 0.016) / 0.06) : 1);
      const cx = x0 - Math.cos(a) * 0.036, cy = YC + y0 - (doc ? 0.057 * sung.scale.y : Math.sin(a) * 0.036); coSung.visible = cy > 0.009; coSung.scale.y = Math.max(0.01, cy); coSung.position.set(cx, cy / 2, 0);
      man.visible = chanMan.visible = !doc; man.position.set(L + D, YC, 0); chanMan.position.set(L + D, (YC - MAN) / 2, 0);
    }

    /* Trạng thái tức thời. c: kết quả VatLi.tai; v: vết đang vẽ, tl: phần đã đi 0..1 */
    function capNhat(p, loai, c, v, tl, hien) {
      if (tl >= 1 && p.kieu !== 'doc') hien = { ...hien, v: false, tp: false, F: false }; // đã chạm màn hoặc bản
      const y = YC + c.y; hat.position.set(c.x, y, 0); hat.material.color.set(MAU.hat[loai]); quang.material.color.set(MAU.hat[loai]);
      const kv = 0.03 / (p.hat.dv * p.hat.v[3]), cap = (a, b) => { const l = Math.hypot(a, b) * kv, k = l > 0.075 ? 0.075 / l : 1; return [a * kv * k, b * kv * k]; };
      const [vx, vy] = cap(c.vx, c.vy); vV.dat(c.x, y, vx, vy, hien.v); const tp = hien.tp && Math.abs(vx) > 1e-4; vX.dat(c.x, y, vx, 0, tp, 0, vy > 0 ? -0.013 : 0.013); vY.dat(c.x, y, 0, vy, tp);
      const F = -p.hat.q * p.U / p.d, F0 = p.hat.g ? p.hat.m * p.hat.g * 1.3 : Math.abs(p.hat.q) * 5000, l = F ? Math.sign(F) * Math.min(0.045, Math.max(0.006, 0.024 * Math.sqrt(Math.abs(F) / F0))) : 0;
      // Hạt bụi: F và P vẽ cùng tỉ lệ để so sánh được
      const tuyen = p.hat.g ? 0.02 / (p.hat.m * p.hat.g) : 0, z = 0;
      vF.dat(c.x + (p.kieu === 'doc' ? 0.013 : 0), y, 0, tuyen ? Math.max(-0.05, Math.min(0.05, F * tuyen)) : l, hien.F && c.trong, z); vP.dat(c.x + (p.kieu === 'doc' ? -0.013 : 0), y, 0, -0.02, !!tuyen && hien.F, z);
      for (const o of vet) {
        const dang = o === v, k = dang ? tl : 1; o.ong.geometry.setDrawRange(0, Math.floor(CAT * k) * 48);
        for (const q of o.nut) q.q.visible = hien.nhip && q.t <= o.kq.T * k + 1e-20; if (o.cham) o.cham.visible = k >= 1;
        o.mat.forEach(m => m.opacity = dang ? 1 : 0.42);
      }
    }
    return { goc, bo, dich, datThongSo, capNhat, themVet, xoaVet, vet, YC };
  }

  /* Vẽ mặt màn nhìn thẳng. diem: [{Y, mau, mo}], dich: Y của đích */
  function veMan(g, w, h, diem, dich) {
    const tl = h / (2 * MAN), y = v => h / 2 - v * tl; g.fillStyle = '#e4f3e4'; g.fillRect(0, 0, w, h);
    g.textBaseline = 'middle'; g.textAlign = 'right'; g.font = `600 ${h * 0.036}px "Be Vietnam Pro","Segoe UI",sans-serif`;
    for (let i = -80; i <= 80; i++) {
      const v = i / 1000, cm = i % 10 === 0, nua = i % 5 === 0; g.strokeStyle = cm ? '#16402a' : '#4d7a5e'; g.lineWidth = h * (cm ? 0.0022 : 0.0011);
      if (cm) { g.globalAlpha = 0.25; g.beginPath(); g.moveTo(0, y(v)); g.lineTo(w, y(v)); g.stroke(); g.globalAlpha = 1; }
      const l = w * (cm ? 0.13 : nua ? 0.095 : 0.06); g.beginPath(); g.moveTo(w * 0.62, y(v)); g.lineTo(w * 0.62 + l, y(v)); g.stroke();
      if (cm && Math.abs(i) < 80) { g.fillStyle = '#16402a'; g.fillText(String(i / 10).replace('-', '−'), w * 0.95, y(v)); }
    }
    g.strokeStyle = '#16402a'; g.lineWidth = h * 0.003; g.beginPath(); g.moveTo(w * 0.62, 0); g.lineTo(w * 0.62, h); g.stroke();
    g.setLineDash([h * 0.015, h * 0.01]); g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w * 0.62, h / 2); g.stroke(); g.setLineDash([]);
    if (dich != null) { g.strokeStyle = '#d0107a'; g.lineWidth = h * 0.006; for (const r of [0.0035, 0.007]) { g.beginPath(); g.arc(w / 2, y(dich), r * tl, 0, 7); g.stroke(); } }
    for (const p of diem) { g.globalAlpha = p.mo; g.fillStyle = p.mau; g.beginPath(); g.arc(w / 2, y(p.Y), 0.0017 * tl, 0, 7); g.fill(); g.fillRect(w / 2, y(p.Y) - h * 0.0012, w * 0.12, h * 0.0024); g.globalAlpha = 1; }
  }
  window.MoHinh = { tao, MAU, veMan };
})();
