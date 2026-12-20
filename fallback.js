// Non-WebGL viewer with the subset of the Pannellum API the tour uses.
// Shows the same partial-equirect image as a flat, draggable, zoomable picture.
function FlatViewer(el, c) {
  const img = new Image(), hs = [], ev = {};
  let yaw = c.yaw, pitch = c.pitch, hfov = c.hfov, minH = c.minHfov, maxH = c.maxHfov, anim = null, dead = false;
  el.style.overflow = 'hidden'; el.style.background = '#0c0d0f'; el.style.touchAction = 'none';
  img.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;pointer-events:none;-webkit-user-drag:none';
  el.appendChild(img);
  const emit = (n, a) => (ev[n] || []).forEach(f => f(a));
  (c.hotSpots || []).forEach(h => {
    const d = document.createElement('div');
    d.className = 'pnlm-hotspot-base ' + h.cssClass; d.style.position = 'absolute'; d.style.left = d.style.top = '0';
    h.createTooltipFunc && h.createTooltipFunc(d);
    d.addEventListener('click', e => h.clickHandlerFunc(e));
    el.appendChild(d); hs.push({ h, d });
  });
  const W = () => el.clientWidth || innerWidth, H = () => el.clientHeight || innerHeight;
  const vfov = () => hfov * H() / W();
  function clamp() {
    hfov = Math.min(maxH, Math.max(minH, hfov));
    const hy = Math.max(0, c.maxYaw - hfov / 2), hp = vfov() / 2;
    yaw = Math.min(hy, Math.max(-hy, yaw));
    const lo = c.minPitch + hp, hi = c.maxPitch - hp;
    pitch = lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, pitch));
  }
  function draw() {
    if (dead) return; clamp();
    const k = W() / hfov, top = c.vOffset + c.vaov / 2;
    const x = W() / 2 - (yaw + c.haov / 2) * k, y = H() / 2 - (top - pitch) * k;
    if (img.naturalWidth) {
      const s = (c.haov * k) / img.naturalWidth;
      img.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    }
    hs.forEach(({ h, d }) => { d.style.transform = `translate(${W() / 2 + (h.yaw - yaw) * k}px,${H() / 2 - (h.pitch - pitch) * k}px)`; });
  }
  function tween(ty, tp, th, ms) {
    if (anim) cancelAnimationFrame(anim);
    const y0 = yaw, p0 = pitch, h0 = hfov, t0 = performance.now();
    const step = t => { const q = Math.min(1, (t - t0) / (ms || 1)), e = q < .5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2;
      yaw = y0 + (ty - y0) * e; pitch = p0 + (tp - p0) * e; hfov = h0 + (th - h0) * e; draw(); if (q < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  // drag, pinch, wheel
  const pts = new Map(); let last = null, pinch = 0;
  el.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); last = e; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } });
  el.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) { hfov *= pinch / d; draw(); } pinch = d; return; }
    const k = W() / hfov; yaw -= (e.clientX - last.clientX) / k; pitch += (e.clientY - last.clientY) / k; last = e; draw();
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (pts.size === 1) last = [...pts.values()][0]; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); hfov *= e.deltaY > 0 ? 1.1 : 0.9; draw(); }, { passive: false });
  const ro = window.ResizeObserver ? new ResizeObserver(draw) : { observe() { addEventListener('resize', draw); }, disconnect() { removeEventListener('resize', draw); } }; ro.observe(el);
  img.onload = () => { draw(); emit('load'); };
  img.onerror = () => emit('error', 'Image failed to load');
  img.src = c.panorama;
  return {
    on(n, f) { (ev[n] = ev[n] || []).push(f); return this; },
    getYaw: () => yaw, getPitch: () => pitch, getHfov: () => hfov,
    setYaw(v, ms) { tween(v, pitch, hfov, ms); return this; },
    setHfov(v, ms) { tween(yaw, pitch, v, ms); return this; },
    lookAt(p, y, h, ms) { tween(y, p, h, ms); return this; },
    setHfovBounds(b) { minH = b[0]; maxH = b[1]; draw(); return this; },
    mouseEventToCoords(e) { const r = el.getBoundingClientRect(), k = W() / hfov; return [pitch - (e.clientY - r.top - H() / 2) / k, yaw + (e.clientX - r.left - W() / 2) / k]; },
    destroy() { dead = true; ro.disconnect(); if (anim) cancelAnimationFrame(anim); el.innerHTML = ''; }
  };
}

// Can this browser really draw a WebP photo through WebGL? Draw one and read a pixel back.
function webglWorks(src) {
  return new Promise(res => {
    let gl;
    try { const cv = document.createElement('canvas'); cv.width = cv.height = 4; gl = cv.getContext('webgl', { preserveDrawingBuffer: true }) || cv.getContext('experimental-webgl', { preserveDrawingBuffer: true }); } catch (e) {}
    if (!gl) return res(false);
    const im = new Image();
    im.onerror = () => res(true); // image problem, not WebGL: let the normal error path handle it
    im.onload = () => {
      try {
        const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
        const p = gl.createProgram();
        gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}'));
        gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision highp float;uniform sampler2D t;varying vec2 v;void main(){gl_FragColor=texture2D(t,v);}'));
        gl.linkProgram(p); gl.useProgram(p);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        const px = new Uint8Array(64); gl.readPixels(0, 0, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let sum = 0; for (let i = 0; i < 64; i += 4) sum += px[i] + px[i + 1] + px[i + 2];
        const ok = gl.getError() === 0 && sum > 0;
        const lose = gl.getExtension('WEBGL_lose_context'); lose && lose.loseContext();
        res(ok);
      } catch (e) { res(false); }
    };
    im.src = src;
  });
}
