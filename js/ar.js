/* Sân khấu: cảnh three.js, xoay và phóng, AR thẻ marker (camera) và AR mặt bàn (WebXR).
 * San.tao({ tao, bao, moiKhung }) trả về { mh, datLaiCam }.
 */
(function () {
  const $ = id => document.getElementById(id), RAD = Math.PI / 180;
  function tao({ dung3D, bao, moiKhung }) {
    const san = $('san'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.01, 20);
    const ren = new THREE.WebGLRenderer({ canvas: $('canh'), antialias: true, alpha: true });
    ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.setClearColor(0, 0);
    ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
    ren.toneMapping = THREE.ACESFilmicToneMapping; ren.xr.enabled = true;
    { // ánh sáng phòng để kim loại có phản chiếu
      const p = new THREE.Scene(); p.background = new THREE.Color('#aeb8be');
      const den = (x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); p.add(m); };
      den(0, 5, 0, 5, 5, 6); den(5, 2, 2, 2, 4, 5); den(-5, 1.5, 1, 1.5, 4, 3); den(0, -4, 0, 9, 9, 0.25);
      const g = new THREE.PMREMGenerator(ren); scene.environment = g.fromScene(p, 0.03).texture; g.dispose();
    }
    const neo = new THREE.Group(), xoay = new THREE.Group(); // neo: vị trí trong thế giới; xoay: dựng đứng và tỉ lệ
    neo.add(xoay); scene.add(neo);
    const mh = dung3D(THREE); xoay.add(mh.goc);
    const mt = new THREE.DirectionalLight('#fff', 2); mt.position.set(-0.25, 0.9, 0.45); mt.castShadow = true;
    mt.shadow.mapSize.set(1024, 1024); Object.assign(mt.shadow.camera, { left: -.35, right: .35, top: .35, bottom: -.3, near: .1, far: 2.5 }); mt.shadow.bias = -0.0005; mt.shadow.radius = 4;
    xoay.add(mt, mt.target);
    const bong = new THREE.Mesh(new THREE.CircleGeometry(0.4, 64), new THREE.ShadowMaterial({ opacity: 0.28 })); bong.rotation.x = -Math.PI / 2; bong.receiveShadow = true; xoay.add(bong);
    const ban = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 96), new THREE.MeshStandardMaterial({ color: '#25323a', roughness: 0.8 })); ban.position.y = -0.0075; ban.receiveShadow = true; xoay.add(ban);
    const dich = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#19c8c0' })); dich.matrixAutoUpdate = false; dich.visible = false; scene.add(dich);

    let cheDo = '3d', tiLe = 1;
    const quy = { a: -0.32, b: 0.2, d: 0.57 }; // góc quay, góc nâng, khoảng cách
    function datCam() {
      const w = san.clientWidth, h = san.clientHeight, dx = quy.d * Math.max(1, 1.15 * h / w), ngam = w < 700 ? 0.12 : 0.09; // màn hẹp có bảng số ở trên nên hạ mô hình xuống
      cam.fov = 35; cam.aspect = w / h; cam.near = 0.01; cam.far = 20;
      cam.position.set(Math.sin(quy.a) * Math.cos(quy.b) * dx, 0.09 + Math.sin(quy.b) * dx, Math.cos(quy.a) * Math.cos(quy.b) * dx);
      cam.lookAt(0, ngam, 0); cam.updateProjectionMatrix();
    }
    function co() {
      if (ren.xr.isPresenting) return;
      const w = san.clientWidth, h = san.clientHeight; if (!w || !h) return;
      ren.setSize(w, h, false); if (cheDo === '3d') datCam(); else if (cheDo === 'the') camVideo();
    }
    new ResizeObserver(co).observe(san);
    function datTiLe(t) { tiLe = Math.max(0.2, Math.min(4, t)); xoay.scale.setScalar(tiLe); }
    function phong(k) { if (cheDo === '3d') { quy.d = Math.max(0.2, Math.min(1.8, quy.d / k)); datCam(); } else datTiLe(tiLe * k); }

    const tro = new Map(); let chum = 0;
    $('canh').addEventListener('pointerdown', e => {
      $('canh').setPointerCapture(e.pointerId); tro.set(e.pointerId, [e.clientX, e.clientY]);
      if (tro.size === 2) { const [a, b] = [...tro.values()]; chum = Math.hypot(a[0] - b[0], a[1] - b[1]); }
    });
    $('canh').addEventListener('pointermove', e => {
      const p = tro.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; tro.set(e.pointerId, [e.clientX, e.clientY]);
      if (tro.size === 2) { const [a, b] = [...tro.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (chum) phong(d / chum); chum = d; }
      else if (cheDo === '3d') { quy.a -= dx * 0.008; quy.b = Math.max(0.02, Math.min(1.53, quy.b + dy * 0.006)); datCam(); }
      else if (cheDo === 'ban') xoay.rotation.y += dx * 0.01;
    });
    for (const t of ['pointerup', 'pointercancel']) $('canh').addEventListener(t, e => { tro.delete(e.pointerId); chum = 0; });
    $('canh').addEventListener('wheel', e => { e.preventDefault(); phong(Math.exp(-e.deltaY * 0.001)); }, { passive: false });
    $('to').onclick = () => phong(1.2); $('nho').onclick = () => phong(1 / 1.2);
    $('gap').onclick = () => { const g = $('app').classList.toggle('gap'); $('gap').textContent = g ? 'Hiện bảng' : 'Ẩn bảng'; $('gap').setAttribute('aria-expanded', !g); };

    /* ---------- AR thẻ marker ---------- */
    const video = $('video'), CANH_THE = 0.1; let luong = null, bo = null, cvx = null, thayLuc = 0, coThe = false, dung = false, khung = -1, luot = 0;
    let dsCam = [], camSo = -1;
    const tieuCu = (w, h) => 0.85 * Math.max(w, h);
    function camVideo() {
      const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return;
      const w = san.clientWidth, h = san.clientHeight, s = Math.max(w / vw, h / vh);
      cam.fov = 2 * Math.atan(h / (2 * s * tieuCu(vw, vh))) / RAD; cam.aspect = w / h; cam.position.set(0, 0, 0); cam.quaternion.identity(); cam.updateProjectionMatrix();
    }
    function tatCam() { luong && luong.getTracks().forEach(t => t.stop()); luong = null; video.srcObject = null; }
    async function moCam(id) {
      const n = ++luot; tatCam();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { name: 'KhongAnToan' };
      const l = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 960 }, ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: 'environment' } }) } });
      if (n !== luot || cheDo !== 'the') { l.getTracks().forEach(t => t.stop()); return; }
      luong = l; video.srcObject = l; await video.play(); camVideo();
      dsCam = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      camSo = dsCam.findIndex(d => d.deviceId === l.getVideoTracks()[0].getSettings().deviceId);
      $('doiCam').hidden = cheDo !== 'the' || dsCam.length < 2;
    }
    $('doiCam').onclick = () => { camSo = (camSo + 1) % dsCam.length; coThe = false; moCam(dsCam[camSo].deviceId).catch(loiCam); };
    function loiCam(e) {
      if (cheDo !== 'the') return; // người dùng đã thoát AR trong lúc camera đang mở
      const c = { NotAllowedError: 'Trình duyệt chưa được phép dùng camera. Hãy cấp quyền ở biểu tượng cạnh thanh địa chỉ.', NotFoundError: 'Không tìm thấy camera trên máy này.', NotReadableError: 'Camera đang được ứng dụng khác sử dụng.', KhongAnToan: 'Trình duyệt chỉ cho dùng camera khi trang mở bằng địa chỉ https://' };
      chuyen('3d'); bao(c[e.name] || 'Không mở được camera (' + (e.name || e) + ').');
    }
    $('xoayThe').onclick = () => { dung = !dung; huongThe(); };
    // Thẻ nằm trên bàn: trục đứng của mô hình trùng pháp tuyến thẻ. Thẻ cầm đứng: trùng cạnh dọc của thẻ
    function huongThe() { $('xoayThe').textContent = dung ? 'Đặt nằm mô hình' : 'Dựng đứng mô hình'; xoay.rotation.x = dung ? 0 : Math.PI / 2; xoay.position.set(0, dung ? -0.05 : 0, 0); }

    const vM = new THREE.Matrix4(), vP = new THREE.Vector3(), vQ = new THREE.Quaternion(), vS = new THREE.Vector3();
    function doThe(now) {
      const vw = video.videoWidth, vh = video.videoHeight; if (!vw || video.readyState < 2) return;
      if (video.currentTime !== khung) {
        khung = video.currentTime;
        const k = 480 / Math.max(vw, vh), w = Math.round(vw * k), h = Math.round(vh * k);
        if (!bo || bo.w !== w || bo.h !== h) { const c = document.createElement('canvas'); c.width = w; c.height = h; cvx = c.getContext('2d', { willReadFrequently: true }); bo = new Marker.BoNhanDang(w, h); camVideo(); }
        cvx.drawImage(video, 0, 0, w, h);
        const kq = bo.tim(cvx.getImageData(0, 0, w, h).data, tieuCu(w, h), CANH_THE);
        if (kq) {
          const { R, t } = kq; // đổi từ hệ y xuống, z ra trước sang hệ của three.js
          vM.set(R[0][0], R[1][0], R[2][0], t[0], -R[0][1], -R[1][1], -R[2][1], -t[1], -R[0][2], -R[1][2], -R[2][2], -t[2], 0, 0, 0, 1);
          vM.decompose(vP, vQ, vS);
          const lech = vP.distanceTo(neo.position) / t[2], goc = vQ.angleTo(neo.quaternion);
          const a = !coThe || lech > 0.3 ? 1 : Math.min(1, 0.25 + lech * 12 + goc * 1.5);
          neo.position.lerp(vP, a); neo.quaternion.slerp(vQ, a); coThe = true; thayLuc = now;
        }
      }
      if (now - thayLuc > 600) coThe = false;
      neo.visible = coThe; goiY(coThe ? '' : 'Đưa trọn thẻ marker vào khung hình, đủ sáng và không bị che viền trắng');
    }
    function goiY(t) { if ($('goiY').textContent !== t) $('goiY').textContent = t; }

    /* ---------- AR mặt bàn (WebXR) ---------- */
    let phien = null, nguon = null, daDat = false;
    async function moXR() {
      if (!navigator.xr || !(await navigator.xr.isSessionSupported('immersive-ar').catch(() => false))) {
        bao(isSecureContext ? 'Máy này không hỗ trợ AR mặt bàn (cần Android có ARCore và Chrome). Hãy dùng AR thẻ marker.' : 'AR mặt bàn cần trang mở bằng địa chỉ https://'); return;
      }
      let s;
      try { s = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: $('app') } }); }
      catch (e) { bao('Không mở được AR mặt bàn. Hãy cập nhật ứng dụng Google Play Services for AR.'); return; }
      chuyen('ban'); phien = s; daDat = false; neo.visible = false; document.body.classList.add('xr');
      s.addEventListener('end', () => { phien = nguon = null; dich.visible = false; document.body.classList.remove('xr'); if (cheDo === 'ban') chuyen('3d'); });
      s.addEventListener('select', () => {
        if (daDat || !dich.visible) return;
        neo.position.setFromMatrixPosition(dich.matrix); const c = ren.xr.getCamera().position;
        neo.rotation.set(0, Math.atan2(c.x - neo.position.x, c.z - neo.position.z), 0); neo.visible = daDat = true; dich.visible = false;
      });
      try {
        ren.xr.setReferenceSpaceType('local'); await ren.xr.setSession(s);
        nguon = await s.requestHitTestSource({ space: await s.requestReferenceSpace('viewer') });
      } catch (e) { s.end().catch(() => { }); bao('Không khởi động được AR mặt bàn trên máy này.'); }
    }
    for (const e of [document.querySelector('header'), $('bang'), $('nutAR'), $('choi'), $('bao')]) e.addEventListener('beforexrselect', ev => ev.preventDefault());
    $('datLai').onclick = () => { daDat = false; neo.visible = false; };
    $('thoatAR').onclick = () => chuyen('3d');

    function chuyen(m) {
      if (cheDo === 'the' && m !== 'the') { luot++; tatCam(); }
      cheDo = m; if (m !== 'ban' && phien) phien.end();
      document.querySelectorAll('#cheDo button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
      document.body.classList.toggle('cam', m === 'the');
      ban.visible = m === '3d'; goiY('');
      $('xoayThe').hidden = m !== 'the'; if (m !== 'the') $('doiCam').hidden = true; $('datLai').hidden = m !== 'ban'; $('thoatAR').hidden = m === '3d';
      neo.position.set(0, 0, 0); neo.quaternion.identity(); xoay.rotation.set(0, 0, 0); xoay.position.set(0, 0, 0); neo.visible = m === '3d'; coThe = false;
      datTiLe(m === 'the' ? 0.6 : 1); if (m === '3d') co(); if (m === 'the') huongThe();
    }
    document.querySelectorAll('#cheDo button').forEach(b => b.onclick = () => {
      const m = b.dataset.m; if (m === cheDo) return;
      if (m === 'ban') moXR(); else { chuyen(m); if (m === 'the') { goiY('Đang mở camera…'); moCam().catch(loiCam); } }
    });

    let truoc = 0;
    ren.setAnimationLoop((now, frame) => {
      const dt = Math.min(0.05, (now - truoc) / 1000 || 0); truoc = now;
      if (cheDo === 'the') doThe(now);
      if (frame && phien) {
        if (!daDat && nguon) {
          const h = frame.getHitTestResults(nguon)[0], p = h && h.getPose(ren.xr.getReferenceSpace());
          dich.visible = !!p; if (p) dich.matrix.fromArray(p.transform.matrix);
        }
        goiY(daDat ? '' : dich.visible ? 'Chạm vào màn hình để đặt mô hình tại vòng tròn' : 'Rê máy chậm quanh mặt bàn để tìm mặt phẳng');
      }
      moiKhung(dt); ren.render(scene, cam);
    });
    chuyen('3d');
    return { mh };
  }
  window.San = { tao };
})();
