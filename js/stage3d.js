/* Tea Encyclopedia — 3D stage.
   The landing scene and the step-by-step brewing scenes, drawn like the rest of the site: flat, three-tone
   shading in the Meiji-label inks, with ink outlines, on the paper of the page. Three.js is loaded only when a
   scene is shown. window.TeaStage.mount(host, name, ctx) returns { step(id), replay(), dispose(), ready }. */
(function () {
  "use strict";

  const THREE_URL = "https://unpkg.com/three@0.168.0/build/three.module.min.js";
  let threeP = null;
  const loadThree = () => threeP || (threeP = import(THREE_URL));

  const C = {
    paper: 0xf3ecdc, cream: 0xf6eddb, ink: 0x2a2118, ink2: 0x5a4b38, indigo: 0x1f2a44, vermilion: 0xb8432f,
    oxblood: 0x7a2a1d, gold: 0xa8893f, clay: 0x9a4a2b, iron: 0x3a3029, bamboo: 0xd8c08a, wood: 0x6b4428,
    silver: 0xcfc8b8, celadon: 0xb9c9b0, glass: 0xe9efe9, lacquer: 0x2b1712,
  };
  // Liquor colours by kind of tea, and water
  const LIQ = { water: 0xdbe7e8, green: 0xc4ba58, yellow: 0xd3b24c, white: 0xe0c487, oolong: 0xc98b30, black: 0x93401a, dark: 0x55260f, herbal: 0xb4472b, matcha: 0x84a13a, mint: 0x9a6a1f };
  const LEAF = { green: [0x4f6a2c, 0x7d9a3c], yellow: [0x7a7a30, 0xa9a24a], white: [0x9c977c, 0xb7b08a], oolong: [0x2f4a2a, 0x58763a], black: [0x2b1a12, 0x6a3a1c], dark: [0x2a1a10, 0x4a2a16], herbal: [0x8a3a22, 0xa04a2a], matcha: [0x4f6a2c, 0x7d9a3c], mint: [0x2f4a2a, 0x58763a] };

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2);
  const seg = (t, a, b) => ease(clamp((t - a) / (b - a)));
  const lerp = (a, b, k) => a + (b - a) * k;
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  // ---------- Painted textures (canvas) ----------
  function canvasTex(T, w, h, draw, repeatX = 1) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.set(repeatX, 1); t.anisotropy = 4;
    return t;
  }
  const hex = (n) => "#" + n.toString(16).padStart(6, "0");
  // Blue-and-white band of seigaiha waves (Meiji export porcelain); v runs up the profile
  function texSeigaiha(T, ground, inkC, from, to) {
    return canvasTex(T, 512, 256, (g, w, h) => {
      g.fillStyle = hex(ground); g.fillRect(0, 0, w, h);
      const y0 = h * (1 - to), y1 = h * (1 - from);
      g.fillStyle = hex(inkC); g.fillRect(0, y0 - 6, w, 3); g.fillRect(0, y1 + 3, w, 3);
      g.save(); g.beginPath(); g.rect(0, y0, w, y1 - y0); g.clip();
      g.strokeStyle = hex(inkC); g.lineWidth = 2.2;
      const r = 18;
      for (let row = 0, y = y0 - r; y < y1 + r * 2; row++, y += r * 0.55) {
        for (let x = (row % 2) * r - r; x < w + r * 2; x += r * 2) {
          for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x, y + r, r - k * 5.5, Math.PI, 0); g.fillStyle = hex(ground); g.fill(); g.stroke(); }
        }
      }
      g.restore();
    }, 3);
  }
  function texBands(T, ground, inkC, bands) {
    return canvasTex(T, 256, 256, (g, w, h) => {
      g.fillStyle = hex(ground); g.fillRect(0, 0, w, h); g.fillStyle = hex(inkC);
      bands.forEach(([v, th]) => g.fillRect(0, h * (1 - v) - th / 2, w, th));
    });
  }
  function texSpeckle(T, ground, dot, n, seed) {
    const r = rng(seed);
    return canvasTex(T, 256, 256, (g, w, h) => {
      g.fillStyle = hex(ground); g.fillRect(0, 0, w, h); g.fillStyle = dot;
      for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + r() * 0.5; g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 1.6, 0, 7); g.fill(); }
    }, 2);
  }
  function texRaku(T) { // black raku glaze with an oxblood run from the rim
    const r = rng(7);
    return canvasTex(T, 256, 256, (g, w, h) => {
      g.fillStyle = hex(C.ink); g.fillRect(0, 0, w, h);
      g.fillStyle = hex(C.oxblood);
      for (let x = 0; x < w; x += 6) { const d = 30 + r() * 70; g.globalAlpha = 0.55 + r() * 0.3; g.fillRect(x, 0, 6, d); g.beginPath(); g.arc(x + 3, d, 3, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.fillStyle = "#4a3a2c"; g.fillRect(0, h - 20, w, 20);
    }, 2);
  }
  function texHobnail(T) { // arare dots of a cast-iron kettle
    return canvasTex(T, 256, 256, (g, w, h) => {
      g.fillStyle = hex(C.iron); g.fillRect(0, 0, w, h); g.fillStyle = "#56483c";
      for (let y = 40; y < 200; y += 12) for (let x = (y / 12 % 2) * 6; x < w; x += 12) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); }
    }, 3);
  }
  function texSoft(T) { // soft round blot for steam and shadows
    return canvasTex(T, 128, 128, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.55, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    });
  }
  // A liquid surface: a little darker in the middle (depth), a pale meniscus at the rim
  function texLiquid(T) {
    return canvasTex(T, 256, 256, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, "#b9b9b9"); gr.addColorStop(0.72, "#e4e4e4"); gr.addColorStop(0.9, "#ffffff"); gr.addColorStop(0.95, "#fbfbfb"); gr.addColorStop(1, "#d8d8d8");
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    });
  }
  // The glint of the light on the surface (added as emission)
  function texGlint(T) {
    return canvasTex(T, 256, 256, (g, w) => {
      g.fillStyle = "#000"; g.fillRect(0, 0, w, w);
      g.save(); g.translate(w * 0.36, w * 0.33); g.rotate(-0.6); g.scale(1, 0.42);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.2);
      gr.addColorStop(0, "#fff"); gr.addColorStop(0.45, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, w * 0.2, 0, 7); g.fill(); g.restore();
      g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, w / 2, w * 0.455, 3.6, 5.2); g.stroke();
    });
  }
  function texFroth(T) {
    const r = rng(11);
    return canvasTex(T, 256, 256, (g, w, h) => {
      g.fillStyle = "#b5c96a"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "#cfdc8c" : "#9fb54e"; g.beginPath(); g.arc(r() * w, r() * h, 0.8 + r() * 2.4, 0, 7); g.fill(); }
    });
  }

  // ---------- The stage ----------
  async function mount(host, name, ctx = {}) {
    const T = await loadThree();
    const SC = SCENES[name];
    if (!SC || !host.isConnected) return null;
    const still = reduced();

    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, stencil: true, powerPreference: "low-power" }); }
    catch { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.localClippingEnabled = true; // liquid in clear glass is cut level
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.className = "stage-canvas";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(28, 1, 0.1, 80);
    scene.add(new T.HemisphereLight(0xfff6e4, 0x8a7a60, 1.6));
    const sun = new T.DirectionalLight(0xffffff, 2.4); sun.position.set(-3, 6, 4); scene.add(sun);

    // Three tones only, like a print run of three inks
    const grad = new T.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, T.RedFormat);
    grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;
    const mats = new Map();
    const toon = (color, o = {}) => {
      const key = JSON.stringify([color, o.map ? o.map.uuid : 0, o.opacity, o.side]);
      if (!mats.has(key)) mats.set(key, new T.MeshToonMaterial({ color, gradientMap: grad, map: o.map || null, transparent: o.opacity != null, opacity: o.opacity ?? 1, side: o.side ?? T.FrontSide, depthWrite: o.opacity == null || o.opacity > 0.7 }));
      return mats.get(key);
    };
    const flat = (color, o = {}) => new T.MeshBasicMaterial({ color, transparent: o.opacity != null, opacity: o.opacity ?? 1, side: o.side ?? T.FrontSide, map: o.map || null, depthWrite: o.depthWrite ?? true });
    const outlineMats = new Map();
    const outlineMat = (w) => {
      if (!outlineMats.has(w)) outlineMats.set(w, new T.ShaderMaterial({
        uniforms: { w: { value: w }, c: { value: new T.Color(C.ink) } }, side: T.BackSide,
        vertexShader: "uniform float w; void main(){ vec3 p = position + normal * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
        fragmentShader: "uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }",
      }));
      return outlineMats.get(w);
    };
    const mesh = (geo, mat, line = 0.016) => {
      const m = new T.Mesh(geo, mat);
      if (line) { const o = new T.Mesh(geo, outlineMat(line)); o.raycast = () => {}; m.add(o); }
      return m;
    };
    const soft = texSoft(T);

    // ----- Geometry helpers -----
    const V2 = (r, y) => new T.Vector2(Math.max(0, r), y);
    // A vessel wall: outer profile from the foot to the rim, then back down inside
    function shellPts(outer, wall) {
      const inner = outer.slice(1).reverse().map(([r, y]) => [Math.max(0.001, r - wall), Math.max(wall, y)]);
      inner[inner.length - 1][1] = wall;
      const pts = [...outer, ...inner, [0, wall]];
      return { pts: pts.map(([r, y]) => V2(r, y)), inner: inner.slice().reverse() };
    }
    const lathe = (pts, seg = 40) => new T.LatheGeometry(pts.map((p) => (p.isVector2 ? p : V2(p[0], p[1]))), seg);
    const tube = (pts, r, seg = 24, rs = 10) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), seg, r, rs, false);

    // ----- Actors: groups that ease toward a target pose -----
    const actors = [];
    function actor(obj, x = 0, y = 0, z = 0, shadow = 0) {
      obj.rotation.order = "YZX";
      obj.position.set(x, y, z);
      obj.userData.home = { p: [x, y, z], r: [0, 0, 0], s: 1 };
      obj.userData.tp = [x, y, z]; obj.userData.tr = [0, 0, 0]; obj.userData.ts = 1;
      if (shadow) {
        const sh = new T.Mesh(new T.CircleGeometry(shadow, 32), flat(C.ink, { opacity: 0.16, depthWrite: false, map: soft }));
        sh.rotation.x = -Math.PI / 2; sh.renderOrder = -1; scene.add(sh);
        obj.userData.shadow = sh; obj.userData.shadowR = shadow;
      }
      scene.add(obj); actors.push(obj);
      return obj;
    }
    // Lids: `key` 0 = on the vessel (moving with it; `key`Ajar tilts it open as a strainer), 1 = resting on the table
    const lids = [];
    function lid(v, key, rest) {
      const l = v.userData.lid; l.userData.onP = l.position.clone();
      lids.push({ l, key, rest: new T.Vector3(...rest) }); set(key, 0); set(key + "Ajar", 0);
    }
    const qOn = new T.Quaternion(), qOff = new T.Quaternion(), wOn = new T.Vector3(), eL = new T.Euler();
    function updLids() {
      lids.forEach(({ l, key, rest }) => {
        const off = clamp(cur[key] || 0), aj = clamp(cur[key + "Ajar"] || 0), par = l.parent;
        par.updateWorldMatrix(true, false);
        wOn.copy(l.userData.onP).add(tmpV.set(0.035 * aj, 0.012 * aj, 0)); par.localToWorld(wOn);
        wOn.lerp(rest, off); wOn.y += Math.sin(off * Math.PI) * 0.3;
        l.position.copy(par.worldToLocal(wOn));
        qOn.setFromEuler(eL.set(0, 0, -0.16 * aj));
        par.getWorldQuaternion(qOff); qOff.invert();
        l.quaternion.slerpQuaternions(qOn, qOff, off);
        l.updateMatrixWorld(true);
      });
    }
    const go = (a, p, r, s) => { if (p) a.userData.tp = p.slice(); if (r) a.userData.tr = r.slice(); if (s != null) a.userData.ts = s; };
    const home = (a) => go(a, a.userData.home.p, a.userData.home.r, a.userData.home.s);

    // ----- Scalars that ease toward targets (levels, steam, leaves...) -----
    const v = {}, cur = {};
    const set = (k, x) => { v[k] = x; if (!(k in cur)) cur[k] = x; };

    // ----- Vessels with liquid -----
    function vessel(outer, wall, mat, o = {}) {
      const g = new T.Group();
      const { pts, inner } = shellPts(outer, wall);
      const body = mesh(lathe(pts, o.seg || 44), mat, o.line ?? 0.014);
      if (o.glass) { // clear glass: lit from within a little, so the far wall's inside doesn't turn smoky grey
        body.material = toon(C.glass, { opacity: 0.28, side: T.DoubleSide }).clone();
        body.material.emissive.setHex(0xb8c2bd); body.material.emissiveIntensity = 0.55; body.material.opacity = 0.22; body.renderOrder = 2;
        // the ink outline is the far side of an enlarged shell, which would show through clear glass as a dark lining:
        // the glass marks its own shape in the stencil and the outline is drawn only outside it, as a contour
        Object.assign(body.material, { stencilWrite: true, stencilRef: 1, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp });
        const line = body.children.find((c) => c.material && c.material.type === "ShaderMaterial");
        if (line) {
          line.material = line.material.clone();
          Object.assign(line.material, { transparent: true, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.KeepStencilOp });
          line.renderOrder = 2.5;
        }
      }
      g.add(body);
      g.userData.inner = inner; // [[r, y]] from the bottom up
      const yb = inner[0][1], yt = inner[inner.length - 1][1];
      g.userData.innerTop = yt; g.userData.innerBot = yb;
      g.userData.levelY = (l) => lerp(yb + 0.004, yt - 0.01, clamp(l));
      g.userData.rAt = (y) => {
        for (let i = 1; i < inner.length; i++) if (y <= inner[i][1]) { const [r0, y0] = inner[i - 1], [r1, y1] = inner[i]; return lerp(r0, r1, clamp((y - y0) / (y1 - y0 || 1))); }
        return inner[inner.length - 1][0];
      };
      // liquid: a surface that stays level, plus a body for glass vessels
      const surf = new T.Mesh(new T.RingGeometry(0, 1, 48, 8), new T.MeshToonMaterial({
        color: o.liquor ?? LIQ.water, gradientMap: grad, map: liqMap, emissive: 0xffffff, emissiveMap: glintMap, emissiveIntensity: 0.32,
        transparent: !!o.glass, opacity: o.glass ? 0.85 : 1, side: T.DoubleSide,
      }));
      surf.userData.base = Float32Array.from(surf.geometry.attributes.position.array);
      surf.rotation.x = -Math.PI / 2; surf.visible = false; surf.renderOrder = 1; surf.userData.noHit = true;
      const sw = new T.Group(); sw.add(surf); g.add(sw);
      g.userData.surf = surf; g.userData.sw = sw;
      if (o.glass) {
        const lb = new T.Mesh(new T.BufferGeometry(), new T.MeshToonMaterial({ color: o.liquor ?? LIQ.water, gradientMap: grad, transparent: true, opacity: 0.9 })); lb.visible = false;
        lb.renderOrder = 3; // drawn after the glass, so the pale glass does not wash the tea out
        g.add(lb); g.userData.lbody = lb; g.userData.lastL = -1;
      }
      g.userData.rimY = outer[outer.length - 1][1];
      g.userData.key = o.key;
      if (o.key) { set(o.key, 0); set(o.key + "C", 0); }
      vessels.push(g);
      return g;
    }
    const vessels = [];
    const liqMap = texLiquid(T), glintMap = texGlint(T);
    const tmpQ = new T.Quaternion(), tmpV = new T.Vector3(), tmpV2 = new T.Vector3();
    const liqA = new T.Color(), liqB = new T.Color();
    function updVessel(g, time) {
      const k = g.userData.key; if (!k) return;
      const l = cur[k], mix = cur[k + "C"] || 0;
      const surf = g.userData.surf, y = g.userData.levelY(l);
      surf.visible = l > 0.01;
      if (!surf.visible) { if (g.userData.lbody) g.userData.lbody.visible = false; return; }
      liqA.setHex(g.userData.c0 ?? LIQ.water); liqB.setHex(g.userData.c1 ?? LIQ.water);
      surf.material.color.copy(liqA).lerp(liqB, clamp(mix));
      const body = liqA.copy(surf.material.color); // the liquid below; a foamy top only tints the surface
      if (g.userData.foam != null) surf.material.color.lerp(liqB.setHex(g.userData.foam), clamp(cur[k + "F"] || 0) * 0.85);
      // keep the surface level while the vessel tilts
      g.userData.sw.position.set(0, y, 0);
      g.getWorldQuaternion(tmpQ);
      // when tilted, a level surface meets the wall higher on one side and lower on the other: keep it inside both
      const up = tmpV.set(0, 1, 0).applyQuaternion(tmpQ), cs = Math.max(0.05, up.y), sn = Math.sqrt(Math.max(0, 1 - cs * cs));
      g.userData.sw.quaternion.copy(tmpQ.invert());
      const r0 = g.userData.rAt(y); let r = r0;
      for (let it = 0; it < 6; it++) r = Math.min(r0, Math.min(g.userData.rAt(y + r * sn), g.userData.rAt(y - r * sn)) / cs);
      // and it can't rise over the rim or sink through the bottom: tipped far, the liquid is pouring out, so show less of it
      if (sn > 0.02) r = Math.min(r, (g.userData.innerTop - 0.006 - y) / sn, (y - g.userData.innerBot) / sn);
      // check the whole edge (a pot's belly and shoulder curve differently all round) and shrink until it fits
      if (sn > 0.02) for (let it = 0; it < 10; it++) {
        let ok = true;
        for (let a = 0; a < 16 && ok; a++) {
          const q = tmpV2.set(Math.cos(a / 16 * Math.PI * 2) * r, 0, -Math.sin(a / 16 * Math.PI * 2) * r).applyQuaternion(g.userData.sw.quaternion);
          const yy = y + q.y;
          if (yy > g.userData.innerTop - 0.004 || yy < g.userData.innerBot || Math.hypot(q.x, q.z) > g.userData.rAt(yy) - 0.004) ok = false;
        }
        if (ok) break;
        r *= 0.88;
      }
      if (r < 0.3 * r0 && sn > 0.3) { surf.visible = false; if (g.userData.lbody) g.userData.lbody.visible = false; return; }
      r *= sn > 0.05 ? 0.96 : 1;
      // inside a lidded pot tipped to pour, the surface can't be seen: hide it rather than let it touch the wall
      if (g.userData.lid && !g.userData.lbody && sn > 0.4) { surf.visible = false; return; }
      surf.scale.setScalar(Math.max(0.001, r));
      // ripples spreading from where a stream lands, and a slow settling sway; flat again when still
      const u = g.userData;
      u.agit = lerp(u.agit || 0, u.agitT || 0, u.agitT ? 0.2 : 0.035);
      const pos = surf.geometry.attributes.position, base = surf.userData.base;
      if (u.agit > 0.004) {
        const ix = u.impX || 0, iy = u.impY || 0, amp = (0.011 / Math.max(0.05, r)) * u.agit;
        for (let i = 0; i < pos.count; i++) {
          const x = base[i * 3], y = base[i * 3 + 1], d = Math.hypot(x - ix, y - iy), edge = 1 - (x * x + y * y) ** 3;
          pos.setZ(i, (amp * Math.sin(d * 26 - time * 13) * Math.exp(-d * 1.8) + amp * 0.5 * Math.sin(time * 2.3 + x * 3.1 + y * 2)) * edge);
        }
        pos.needsUpdate = true; surf.geometry.computeVertexNormals(); u.flat = false;
      } else if (!u.flat) { pos.array.set(base); pos.needsUpdate = true; surf.geometry.computeVertexNormals(); u.flat = true; }
      const lb = g.userData.lbody;
      if (lb) {
        lb.visible = true; lb.material.color.copy(body);
        // the body fills the vessel's whole inside and is cut by a level plane through the surface, so the tea stays
        // level when the glass tips instead of tipping with it
        if (g.userData.lastL < 0) {
          g.userData.lastL = 1;
          const pts = g.userData.inner.map(([rr, yy]) => V2(Math.max(0, rr - 0.004), yy));
          pts.unshift(V2(0, g.userData.inner[0][1]));
          lb.geometry.dispose(); lb.geometry = new T.LatheGeometry(pts, 36);
          lb.material.clippingPlanes = [g.userData.level = new T.Plane(new T.Vector3(0, -1, 0), 0)];
        }
        g.userData.level.constant = g.userData.sw.getWorldPosition(tmpV2).y;
      }
    }

    // ----- Leaves (instanced) -----
    const leafGeo = (() => {
      const s = new T.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(0.42, -0.25, 0.36, 0.3, 0, 0.5); s.bezierCurveTo(-0.36, 0.3, -0.42, -0.25, 0, -0.5);
      const g = new T.ShapeGeometry(s, 6); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) ** 2) * 0.9);
      g.computeVertexNormals(); return g;
    })();
    const swarms = [];
    function leaves(parent, key, n, o = {}) {
      const r = rng(o.seed || 3);
      const [dry, wet] = LEAF[o.kind || "green"] || LEAF.green;
      const im = new T.InstancedMesh(o.geo || leafGeo, toon(0xffffff, { side: T.DoubleSide }), n);
      im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      const inner = parent.userData.inner, yb = inner ? inner[0][1] : 0, rb = inner ? inner[1][0] : 0.2;
      const L = Array.from({ length: n }, () => {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rb * 0.8;
        return { rx: Math.cos(a) * d, rz: Math.sin(a) * d, ry: yb + 0.01 + r() * 0.04,
          sx: (r() - 0.5) * 0.25, sz: (r() - 0.5) * 0.25, rot: [r() * 6, r() * 6, r() * 6], spin: (r() - 0.5) * 8, delay: r(), ph: r() * 6.28, sc: 0.7 + r() * 0.6 };
      });
      const sw = { im, L, key, parent, o, dry: new T.Color(dry), wet: new T.Color(wet), size: o.size || 0.06, from: o.from || 0.75 };
      parent.add(im); swarms.push(sw);
      set(key, 0); set(key + "Open", 0); set(key + "Dance", 0);
      return sw;
    }
    const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), s4 = new T.Vector3(), p4 = new T.Vector3(), col = new T.Color();
    function updSwarm(sw, time) {
      const drop = cur[sw.key], open = cur[sw.key + "Open"], dance = cur[sw.key + "Dance"];
      const par = sw.parent, lvl = par.userData.key ? cur[par.userData.key] : 0;
      const top = par.userData.levelY ? par.userData.levelY(lvl) : 0;
      sw.im.visible = drop > 0.01;
      if (!sw.im.visible) return;
      col.copy(sw.dry).lerp(sw.wet, open);
      sw.L.forEach((l, i) => {
        const k = clamp((drop * 1.5 - l.delay * 0.5)), fall = k * k;
        let x = lerp(l.sx, l.rx, k), y = lerp(sw.from + l.delay * 0.15, l.ry, fall), z = lerp(l.sz, l.rz, k);
        if (dance > 0.01 && lvl > 0.05) { // drifting in the water, as in a glass
          const h = Math.max(0, top - l.ry);
          y = lerp(y, l.ry + h * (0.15 + 0.7 * (0.5 + 0.5 * Math.sin(time * 0.35 + l.ph))) * (1 - 0.6 * l.delay), dance);
          x += Math.sin(time * 0.5 + l.ph) * 0.03 * dance; z += Math.cos(time * 0.4 + l.ph) * 0.03 * dance;
        }
        p4.set(x, y, z);
        e4.set(l.rot[0] + (1 - k) * l.spin + (dance ? Math.sin(time * 0.6 + l.ph) * 0.6 * dance : 0), l.rot[1], l.rot[2]);
        q4.setFromEuler(e4);
        const s = sw.size * l.sc * (0.55 + 0.75 * open);
        s4.set(s * (sw.o.round ? 1 : 0.7 + 0.3 * open), s * (sw.o.round ? 1 : 0.35 + 0.65 * open), s);
        m4.compose(p4, q4, s4); sw.im.setMatrixAt(i, m4); sw.im.setColorAt(i, col);
      });
      sw.im.instanceMatrix.needsUpdate = true; sw.im.instanceColor.needsUpdate = true;
    }

    // ----- Pouring streams -----
    let streams_n = 0;
    const STREAM_G = 6, STREAM_V = 0.12; // and how fast the liquid leaves the spout // fall acceleration, in scene units (a kettle is 0.6 tall)
    const streams = [0, 1].map(() => {
      const m = new T.Mesh(new T.BufferGeometry(), toon(LIQ.water, { opacity: 0.9 }));
      m.material = m.material.clone(); m.visible = false; m.renderOrder = 3; scene.add(m);
      return { m, from: null, to: null, color: LIQ.water, end: null, parcels: [], last: -1, key: "stream" + streams_n++ };
    });
    function pour(i, from, to, k, color) {
      const s = streams[i]; set("stream" + i, k); s.from = from; s.to = to; s.color = color ?? LIQ.water;
    }
    const drops = Array.from({ length: 6 }, () => { const d = new T.Mesh(new T.SphereGeometry(0.018, 8, 6), toon(LIQ.green)); d.material = d.material.clone(); d.visible = false; scene.add(d); return { d, t: Math.random() }; });
    let dripFrom = null, dripColor = LIQ.green; set("drip", 0);
    function targetPoint(to, out) {
      if (Array.isArray(to)) return out.set(...to);
      const y = to.userData.levelY ? to.userData.levelY(cur[to.userData.key] || 0) : 0;
      return to.localToWorld(out.set(0, y, 0));
    }
    const splash = [0, 1].map(() => Array.from({ length: 5 }, (_, j) => {
      const d = new T.Mesh(new T.SphereGeometry(1, 8, 6), new T.MeshToonMaterial({ color: LIQ.water, gradientMap: grad }));
      d.visible = false; d.userData.a = (j / 5) * Math.PI * 2 + j; scene.add(d); return d;
    }));
    function updStreams(time) {
      vessels.forEach((g) => { g.userData.agitT = 0; });
      streams.forEach((s, i) => {
        const k = cur["stream" + i] || 0;
        // the clock jumped (a step replayed, or the tab was hidden): what was in the air is gone
        if (time < s.last || time - s.last > 0.25 || s.from !== s.src) { s.parcels.length = 0; s.tipPrev = null; s.flow = 0; }
        s.last = time; s.src = s.from; s.land = null;
        s.m.visible = !!s.from && (k > 0.04 || s.parcels.length > 0);
        splash[i].forEach((d) => { d.visible = false; });
        if (!s.m.visible) return;
        const tip = s.from.userData.tip; tip.getWorldPosition(tmpV);
        targetPoint(s.to, tmpV2);
        // the stream is made of parcels of liquid: each leaves the spout and falls on its own, so when the pot
        // moves, what has already left keeps falling where it was instead of swinging with the spout
        const P = s.parcels;
        // liquid only leaves once the spout has stopped sliding across: a pour starts over the cup, not on the way to it
        const sp = s.tipPrev ? Math.hypot(tmpV.x - s.tipPrev.x, tmpV.z - s.tipPrev.z) / Math.max(1e-3, time - s.tipT) : 0;
        s.tipPrev = (s.tipPrev || new T.Vector3()).copy(tmpV); s.tipT = time;
        s.flow = clamp((s.flow || 0) + (sp < 0.2 ? 0.25 : -0.6));
        if (k > 0.04 && s.flow > 0) {
          const dir = new T.Vector3(1, 0, 0).transformDirection(tip.matrixWorld);
          P.unshift({ t: time, p: tmpV.clone(), v: dir.multiplyScalar(STREAM_V), w: Math.min(1, k) * s.flow, to: s.to, ty: tmpV2.y });
        }
        const pts = [], ws = [];
        let landed = null;
        for (let n = 0; n < P.length; n++) {
          // a pause in the pour splits the stream: what was poured before it has landed by now, so let it go
          if (n > 0 && P[n - 1].t - P[n].t > 0.12) { P.length = n; break; }
          const a = time - P[n].t, q = P[n].p.clone().addScaledVector(P[n].v, a); q.y -= 0.5 * STREAM_G * a * a;
          const ty = P[n].ty;
          if (q.y <= ty) { // reached the liquid (or the bottom): end the stream there, forget the rest
            const prev = pts[pts.length - 1];
            if (prev) { const f = (prev.y - ty) / Math.max(1e-6, prev.y - q.y); q.lerpVectors(prev, q, f); } else q.y = ty;
            pts.push(q); ws.push(P[n].w); landed = q; s.landTo = P[n].to; P.length = n; break; // it has landed: drawn this frame, then gone
          }
          pts.push(q); ws.push(P[n].w);
        }
        if (P.length && time - P[P.length - 1].t > 2) P.pop();
        s.land = landed && landed.clone();
        if (pts.length < 2) { s.m.visible = false; return; }
        if (landed) tmpV2.copy(landed); else tmpV2.copy(pts[pts.length - 1]);
        // thin the polyline to an even spacing, so the tube stays smooth
        const path = [pts[0]];
        for (let n = 1; n < pts.length; n++) if (pts[n].distanceTo(path[path.length - 1]) > 0.03 || n === pts.length - 1) path.push(pts[n]);
        if (path.length === 2) path.splice(1, 0, path[0].clone().lerp(path[1], 0.5));
        const curve = new T.CatmullRomCurve3(path);
        s.m.geometry.dispose();
        const seg = 28, rs = 8, geo = new T.TubeGeometry(curve, seg, 0.022 * (s.from.userData.streamW || 1), rs, false);
        // a falling stream thins as it speeds up, with bulges running down it; it starts and stops with the pour
        const pa = geo.attributes.position, c = new T.Vector3(), q = new T.Vector3();
        for (let a = 0; a <= seg; a++) {
          const u = a / seg; curve.getPointAt(u, c);
          const w = ws[Math.min(ws.length - 1, Math.round(u * (ws.length - 1)))];
          const f = w * (1.15 - 0.55 * Math.sqrt(u)) * (1 + 0.16 * Math.sin(u * 30 - time * 26)) * (a === seg ? 0.85 : 1);
          for (let b = 0; b <= rs; b++) { const idx = a * (rs + 1) + b; q.fromBufferAttribute(pa, idx).sub(c).multiplyScalar(f).add(c); pa.setXYZ(idx, q.x, q.y, q.z); }
        }
        geo.computeVertexNormals(); s.m.geometry = geo;
        if (!landed) { s.m.material.color.setHex(s.color); return; } // still falling: no splash yet
        s.m.material.color.setHex(s.color);
        // where it lands: the surface ripples, and a few drops jump
        const to = s.landTo;
        if (to && to.isObject3D && to.userData.surf && k > 0.2) {
          const sf = to.userData.surf; sf.updateWorldMatrix(true, false);
          const lp = sf.worldToLocal(tmpV2.clone());
          to.userData.agitT = Math.min(1, k); to.userData.impX = clamp(lp.x, -0.8, 0.8); to.userData.impY = clamp(lp.y, -0.8, 0.8);
        }
        if (k > 0.3) splash[i].forEach((d, j) => {
          const ph = (time * 1.7 + j / 5) % 1, a = d.userData.a + Math.floor(time * 1.7 + j / 5) * 2.4;
          d.visible = true; d.material.color.setHex(s.color);
          d.position.set(tmpV2.x + Math.cos(a) * ph * 0.07, tmpV2.y + 0.01 + ph * (1 - ph) * 0.22, tmpV2.z + Math.sin(a) * ph * 0.07);
          d.scale.setScalar(0.011 * (1 - ph) * Math.min(1, k));
        });
      });
      const dk = cur.drip;
      drops.forEach((d, i) => {
        d.d.visible = dk > 0.1 && !!dripFrom;
        if (!d.d.visible) return;
        d.t = (d.t + 0.012 + i * 0.001) % 1;
        dripFrom.userData.tip.getWorldPosition(tmpV);
        d.d.position.set(tmpV.x + 0.01, tmpV.y - d.t * d.t * 0.45, tmpV.z);
        d.d.material.color.setHex(dripColor);
        d.d.scale.setScalar(d.t < 0.15 ? d.t / 0.15 : 1);
      });
    }

    // ----- Steam -----
    const steams = [];
    function steam(anchor, key, o = {}) {
      const g = new T.Group();
      const parts = Array.from({ length: 7 }, (_, i) => {
        const s = new T.Sprite(new T.SpriteMaterial({ map: soft, color: 0xfffbf2, transparent: true, opacity: 0, depthWrite: false }));
        s.userData.ph = i / 7; g.add(s); return s;
      });
      scene.add(g); set(key, 0);
      steams.push({ g, parts, anchor, key, off: o.off || [0, 0, 0], h: o.h || 0.7, w: o.w || 0.16 });
    }
    function updSteam(time) {
      steams.forEach((st) => {
        const k = cur[st.key];
        st.g.visible = k > 0.02;
        if (!st.g.visible) return;
        st.anchor.localToWorld(tmpV.set(...(typeof st.off === "function" ? st.off() : st.off)));
        st.g.position.copy(tmpV);
        st.parts.forEach((p) => {
          const u = (time * 0.22 + p.userData.ph) % 1;
          p.position.set(Math.sin(u * 6 + p.userData.ph * 9) * 0.05, u * st.h, Math.cos(u * 5 + p.userData.ph * 7) * 0.03);
          p.scale.setScalar(st.w * (0.6 + u * 1.4));
          p.material.opacity = Math.sin(u * Math.PI) * 0.5 * k;
        });
      });
    }

    // ----- Builders: the tea things -----
    const B = {
      kettle(style) {
        const g = new T.Group();
        const iron = style === "iron";
        const prof = iron
          ? [[0, 0], [0.36, 0], [0.5, 0.08], [0.58, 0.28], [0.54, 0.5], [0.36, 0.62], [0.2, 0.66], [0, 0.67]]
          : [[0, 0], [0.4, 0], [0.5, 0.1], [0.55, 0.34], [0.48, 0.6], [0.3, 0.74], [0.16, 0.78], [0, 0.79]];
        const mat = iron ? toon(0xffffff, { map: texHobnail(T) }) : toon(C.cream, { map: texBands(T, C.cream, C.indigo, [[0.52, 10], [0.6, 3]]) });
        g.add(mesh(lathe(prof), mat, 0.018));
        const top = prof[prof.length - 1][1];
        const knob = mesh(new T.SphereGeometry(0.07, 16, 10), toon(iron ? C.iron : C.indigo)); knob.position.y = top + 0.04; g.add(knob);
        const sp = iron ? [[0.5, 0.18, 0], [0.68, 0.3, 0], [0.8, 0.46, 0]] : [[0.46, 0.2, 0], [0.7, 0.38, 0], [0.86, 0.62, 0]];
        g.add(mesh(tube(sp, 0.055), toon(iron ? C.iron : C.cream), 0.014));
        const hd = mesh(new T.TorusGeometry(iron ? 0.42 : 0.36, 0.03, 8, 30, Math.PI), toon(iron ? C.iron : C.indigo), 0.012);
        hd.rotation.y = Math.PI / 2; hd.position.y = top - (iron ? 0.04 : 0.02); g.add(hd);
        const tip = new T.Object3D(); tip.position.set(...sp[2]); tip.position.x += 0.02; g.add(tip); g.userData.tip = tip;
        g.userData.tipL = tip.position.clone(); g.userData.streamW = 0.9;
        return g;
      },
      westernPot() {
        const g = vessel([[0, 0], [0.36, 0], [0.52, 0.1], [0.6, 0.32], [0.56, 0.56], [0.42, 0.72], [0.28, 0.77]], 0.03,
          toon(0xffffff, { map: texSeigaiha(T, C.cream, C.indigo, 0.22, 0.62) }), { key: "pot", seg: 48 });
        g.add(mesh(tube([[0.5, 0.22, 0], [0.74, 0.34, 0], [0.84, 0.56, 0], [0.92, 0.68, 0]], 0.05), toon(C.cream), 0.014));
        const hd = mesh(new T.TorusGeometry(0.24, 0.038, 8, 24, Math.PI * 1.05), toon(C.indigo), 0.012);
        hd.rotation.z = Math.PI / 2 - 0.02; hd.position.set(-0.58, 0.4, 0); g.add(hd);
        const lid = new T.Group();
        lid.add(mesh(lathe([[0, -0.04], [0.24, -0.04], [0.24, 0], [0.31, 0], [0.3, 0.02], [0.18, 0.1], [0, 0.12]]), toon(C.cream)));
        const k = mesh(new T.SphereGeometry(0.06, 14, 10), toon(C.vermilion)); k.position.y = 0.16; lid.add(k);
        lid.position.y = 0.77; g.add(lid); g.userData.lid = lid;
        const tip = new T.Object3D(); tip.position.set(0.94, 0.69, 0); g.add(tip); g.userData.tip = tip; g.userData.tipL = tip.position.clone();
        return g;
      },
      kyusu() {
        const g = vessel([[0, 0], [0.3, 0], [0.42, 0.07], [0.46, 0.22], [0.4, 0.36], [0.28, 0.42]], 0.03,
          toon(0xffffff, { map: texSpeckle(T, C.clay, "#3a1d12", 500, 5) }), { key: "kyusu" });
        g.add(mesh(tube([[0.38, 0.14, 0], [0.56, 0.22, 0], [0.66, 0.33, 0]], 0.045), toon(C.clay), 0.013));
        const hd = mesh(new T.CylinderGeometry(0.035, 0.055, 0.46, 12), toon(C.clay), 0.013);
        hd.rotation.x = Math.PI / 2 + 0.28; hd.position.set(0, 0.28, -0.62); g.add(hd);
        const lid = new T.Group();
        lid.add(mesh(lathe([[0, -0.03], [0.23, -0.03], [0.23, 0], [0.3, 0], [0.29, 0.01], [0.16, 0.05], [0, 0.07]]), toon(C.clay)));
        const k = mesh(new T.CylinderGeometry(0.04, 0.05, 0.07, 12), toon(C.clay)); k.position.y = 0.1; lid.add(k);
        lid.position.y = 0.42; g.add(lid); g.userData.lid = lid;
        const tip = new T.Object3D(); tip.position.set(0.68, 0.34, 0); g.add(tip); g.userData.tip = tip; g.userData.tipL = tip.position.clone();
        g.userData.streamW = 0.75;
        return g;
      },
      yunomi(key) {
        const g = vessel([[0, 0], [0.15, 0], [0.17, 0.02], [0.19, 0.3], [0.2, 0.34]], 0.018,
          toon(0xffffff, { map: texBands(T, C.cream, C.indigo, [[0.18, 6], [0.82, 14], [0.9, 4]]) }), { key });
        const tip = new T.Object3D(); tip.position.set(0.21, 0.34, 0); g.add(tip); g.userData.tip = tip; g.userData.tipL = tip.position.clone(); g.userData.streamW = 0.7;
        return g;
      },
      teacup(key) {
        const g = new T.Group();
        const saucer = mesh(lathe([[0, 0], [0.34, 0], [0.42, 0.04], [0.44, 0.05], [0.42, 0.055], [0.3, 0.02], [0, 0.02]]), toon(C.cream), 0.012);
        g.add(saucer);
        const cup = vessel([[0, 0], [0.12, 0], [0.2, 0.05], [0.28, 0.2], [0.31, 0.28]], 0.015,
          toon(0xffffff, { map: texBands(T, C.cream, C.indigo, [[0.74, 8], [0.84, 3]]) }), { key });
        cup.position.y = 0.03; g.add(cup);
        const hd = mesh(new T.TorusGeometry(0.08, 0.02, 6, 16, Math.PI * 1.2), toon(C.cream), 0.01);
        hd.rotation.z = Math.PI / 2 + 0.2; hd.position.set(-0.29, 0.2, 0); cup.add(hd);
        g.userData.cup = cup;
        return g;
      },
      gaiwan() {
        const g = new T.Group();
        g.add(mesh(lathe([[0, 0], [0.24, 0], [0.3, 0.03], [0.31, 0.04], [0.22, 0.03], [0, 0.03]]), toon(C.cream), 0.012));
        const bowl = vessel([[0, 0], [0.1, 0], [0.13, 0.03], [0.22, 0.16], [0.3, 0.3]], 0.014,
          toon(0xffffff, { map: texBands(T, C.cream, C.indigo, [[0.3, 4], [0.55, 18], [0.9, 3]]) }), { key: "gaiwan" });
        bowl.position.y = 0.035; g.add(bowl);
        const lid = new T.Group();
        lid.add(mesh(lathe([[0, 0.02], [0.22, -0.02], [0.28, -0.03], [0.27, -0.02], [0.15, 0.03], [0.06, 0.06], [0.05, 0.09], [0, 0.09]]), toon(0xffffff, { map: texBands(T, C.cream, C.indigo, [[0.5, 14]]) }), 0.012));
        lid.position.y = 0.33; bowl.add(lid); bowl.userData.lid = lid;
        const tip = new T.Object3D(); tip.position.set(0.31, 0.3, 0); bowl.add(tip); bowl.userData.tip = tip; bowl.userData.tipL = tip.position.clone(); bowl.userData.streamW = 0.65;
        g.userData.bowl = bowl;
        return g;
      },
      pitcher() {
        const g = vessel([[0, 0], [0.17, 0], [0.19, 0.02], [0.2, 0.3], [0.21, 0.36]], 0.012, null, { key: "pitcher", glass: true });
        const lip = mesh(new T.ConeGeometry(0.05, 0.08, 3), toon(C.glass, { opacity: 0.4 }), 0.008); lip.rotation.z = -Math.PI / 2; lip.position.set(0.22, 0.35, 0); g.add(lip);
        const tip = new T.Object3D(); tip.position.set(0.26, 0.36, 0); g.add(tip); g.userData.tip = tip; g.userData.tipL = tip.position.clone(); g.userData.streamW = 0.65;
        return g;
      },
      cupSmall(key) {
        const g = vessel([[0, 0], [0.06, 0], [0.08, 0.02], [0.13, 0.11], [0.15, 0.15]], 0.01,
          toon(0xffffff, { map: texBands(T, C.cream, C.indigo, [[0.88, 6]]) }), { key, line: 0.01 });
        const tip = new T.Object3D(); tip.position.set(0.15, 0.15, 0); g.add(tip); g.userData.tip = tip; g.userData.tipL = tip.position.clone(); g.userData.streamW = 0.5;
        return g;
      },
      tray() {
        const g = new T.Group();
        g.add(mesh(new T.BoxGeometry(2.5, 0.1, 1.45), toon(C.wood), 0.012));
        const slat = new T.BoxGeometry(2.4, 0.025, 0.06);
        for (let i = 0; i < 12; i++) { const s = mesh(slat, toon(0x7d5234), 0); s.position.set(0, 0.062, -0.62 + i * 0.113); g.add(s); }
        return g;
      },
      chawan() {
        const g = vessel([[0, 0], [0.16, 0], [0.18, 0.05], [0.3, 0.12], [0.38, 0.28], [0.4, 0.4]], 0.025, toon(0xffffff, { map: texRaku(T) }), { key: "bowl" });
        const tip = new T.Object3D(); tip.position.set(0.4, 0.4, 0); g.add(tip); g.userData.tip = tip; g.userData.tipL = tip.position.clone(); g.userData.streamW = 0.8;
        return g;
      },
      chasen() {
        // a bamboo whisk: a plain handle; below it the split tines flare out into a bell and curl back in at
        // the tips, with a thinner set of inner tines gathered in the middle, all tied at the base with a thread
        const g = new T.Group();
        const h = mesh(new T.CylinderGeometry(0.034, 0.036, 0.27, 16), toon(C.bamboo), 0.01); h.position.y = 0.405; g.add(h);
        const node = mesh(new T.CylinderGeometry(0.037, 0.037, 0.012, 16), toon(0xc9b178), 0); node.position.y = 0.47; g.add(node);
        const base = mesh(new T.CylinderGeometry(0.036, 0.05, 0.03, 16), toon(0xd9c48e), 0.008); base.position.y = 0.27; g.add(base);
        const tineSet = (pts, n, r, color, twist) => {
          const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0))), 24, r, 4, false);
          const im = new T.InstancedMesh(geo, toon(color), n), m = new T.Matrix4();
          for (let i = 0; i < n; i++) { m.makeRotationY((i / n) * Math.PI * 2 + twist); im.setMatrixAt(i, m); }
          return im;
        };
        g.add(tineSet([[0.045, 0.27], [0.07, 0.215], [0.1, 0.135], [0.11, 0.075], [0.102, 0.03], [0.086, 0.008], [0.07, 0.006]], 56, 0.0045, 0xead9a8, 0));
        g.add(tineSet([[0.032, 0.27], [0.04, 0.2], [0.03, 0.11], [0.016, 0.05], [0.008, 0.035]], 24, 0.004, 0xdcc791, 0.1));
        const thread = mesh(new T.TorusGeometry(0.058, 0.006, 6, 32), toon(C.ink2), 0); thread.rotation.x = Math.PI / 2; thread.position.y = 0.245; g.add(thread);
        return g;
      },
      chashaku() {
        const g = new T.Group();
        const s = mesh(tube([[-0.36, 0.02, 0], [0, 0.0, 0], [0.3, 0.02, 0], [0.37, 0.06, 0]], 0.016, 20, 6), toon(C.bamboo), 0.008);
        s.scale.z = 0.45; g.add(s);
        const tip = new T.Object3D(); tip.position.set(0.37, 0.06, 0); g.add(tip); g.userData.tip = tip;
        // a scoop of matcha on the tip
        const load = new T.Mesh(new T.SphereGeometry(0.034, 12, 8), toon(0x7d9a35)); load.position.set(0.325, 0.05, 0); load.scale.set(1.2, 0.55, 0.75);
        load.userData.noHit = true; g.add(load); g.userData.load = load;
        return g;
      },
      natsume() { // lacquer caddy; the lid lifts off to show the powder
        const g = vessel([[0, 0], [0.15, 0], [0.19, 0.06], [0.2, 0.16], [0.2, 0.17]], 0.012, toon(C.lacquer), { key: "nat", liquor: 0x7d9a35 });
        const sf = g.userData.surf.material; sf.map = null; sf.emissiveIntensity = 0;
        const lid = new T.Group();
        lid.add(mesh(lathe([[0, -0.012], [0.186, -0.012], [0.186, 0], [0.202, 0], [0.202, 0.03], [0.19, 0.06], [0.12, 0.075], [0, 0.078]]), toon(C.lacquer), 0.012));
        const b = mesh(new T.TorusGeometry(0.203, 0.006, 4, 40), toon(C.gold), 0); b.rotation.x = Math.PI / 2; b.position.y = 0.004; lid.add(b);
        lid.position.y = 0.17; g.add(lid); g.userData.lid = lid;
        return g;
      },
      sifter() {
        const g = new T.Group();
        g.add(mesh(new T.CylinderGeometry(0.2, 0.2, 0.08, 32, 1, true), toon(C.silver, { side: T.DoubleSide }), 0.01));
        const m = new T.Mesh(new T.CircleGeometry(0.2, 32), toon(C.ink2, { opacity: 0.45, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = -0.03; g.add(m);
        return g;
      },
      kensui() { return vessel([[0, 0], [0.18, 0], [0.24, 0.1], [0.26, 0.2]], 0.02, toon(0xffffff, { map: texSpeckle(T, 0x8a6a4a, "#3a2a1a", 300, 9) }), { key: "waste" }); },
      glassTall() {
        const g = vessel([[0, 0], [0.2, 0], [0.21, 0.02], [0.25, 0.86], [0.255, 0.9]], 0.014, null, { key: "glass", glass: true, seg: 48 });
        const tip = new T.Object3D(); tip.position.set(0.26, 0.9, 0); g.add(tip); g.userData.tip = tip; g.userData.tipL = tip.position.clone();
        return g;
      },
      dish(color = C.cream) {
        const g = new T.Group();
        g.add(mesh(lathe([[0, 0], [0.18, 0], [0.26, 0.04], [0.28, 0.06], [0.25, 0.055], [0.16, 0.02], [0, 0.02]]), toon(color), 0.012));
        g.userData.inner = [[0, 0.02], [0.16, 0.02], [0.24, 0.05]];
        const tip = new T.Object3D(); tip.position.set(0.28, 0.06, 0); g.add(tip); g.userData.tip = tip; g.userData.tipL = tip.position.clone();
        return g;
      },
      caddy() { // a tea tin: open it and the leaf shows inside
        const g = vessel([[0, 0], [0.2, 0], [0.2, 0.44]], 0.012, toon(0xffffff, { map: texBands(T, C.indigo, C.gold, [[0.2, 6], [0.8, 6]]) }), { key: "tin", seg: 32 });
        const lid = new T.Group();
        const c = mesh(new T.CylinderGeometry(0.212, 0.212, 0.08, 32), toon(C.vermilion), 0.012); c.position.y = 0.03; lid.add(c);
        lid.position.y = 0.41; g.add(lid); g.userData.lid = lid;
        return g;
      },
      spoon(heap = 0x2b1a12) {
        const g = new T.Group();
        const h = mesh(new T.BoxGeometry(0.34, 0.018, 0.04), toon(C.silver), 0.008); h.position.set(-0.2, 0.05, 0); g.add(h);
        const b = mesh(new T.SphereGeometry(0.07, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon(C.silver, { side: T.DoubleSide }), 0.008); b.position.set(0.04, 0.07, 0); g.add(b);
        // a rounded spoonful of leaf, shown while the spoon is loaded
        const load = new T.Mesh(new T.IcosahedronGeometry(0.062, 1), toon(heap, { map: texSpeckle(T, heap, "#120a06", 260, 3) }));
        load.position.set(0.04, 0.078, 0); load.scale.set(1, 0.75, 1); load.userData.noHit = true; g.add(load); g.userData.load = load;
        return g;
      },
      strainer() {
        const g = new T.Group();
        const ring = mesh(new T.TorusGeometry(0.12, 0.012, 6, 30), toon(C.silver), 0.006); ring.rotation.x = Math.PI / 2; g.add(ring);
        const net = new T.Mesh(new T.SphereGeometry(0.115, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon(C.silver, { opacity: 0.55, side: T.DoubleSide }));
        net.renderOrder = 2; g.add(net);
        const h = mesh(new T.BoxGeometry(0.22, 0.014, 0.035), toon(C.silver), 0.006); h.position.set(0.23, 0.01, 0); g.add(h);
        const hook = mesh(new T.BoxGeometry(0.06, 0.012, 0.03), toon(C.silver), 0.006); hook.position.set(-0.15, 0.0, 0); g.add(hook);
        return g;
      },
      chakin() { // the linen cloth for wiping the bowl, folded
        const g = new T.Group();
        const c = mesh(new T.BoxGeometry(0.2, 0.03, 0.09), toon(0xfbf8f0), 0.008); c.position.y = 0.015; g.add(c);
        const f = mesh(new T.BoxGeometry(0.2, 0.004, 0.012), toon(0xe8e2d4), 0); f.position.set(0, 0.031, 0.02); g.add(f);
        return g;
      },
      jug() {
        const g = vessel([[0, 0], [0.12, 0], [0.15, 0.06], [0.14, 0.2], [0.13, 0.26]], 0.012, toon(C.cream), { key: "jug" });
        const hd = mesh(new T.TorusGeometry(0.07, 0.016, 6, 14, Math.PI * 1.1), toon(C.cream), 0.008); hd.rotation.z = Math.PI / 2; hd.position.set(-0.14, 0.14, 0); g.add(hd);
        const tip = new T.Object3D(); tip.position.set(0.15, 0.26, 0); g.add(tip); g.userData.tip = tip; g.userData.tipL = tip.position.clone(); g.userData.streamW = 0.5;
        return g;
      },
      hourglass() {
        const g = new T.Group();
        const wood = toon(C.wood);
        [0.01, 0.55].forEach((y) => { const d = mesh(new T.CylinderGeometry(0.17, 0.17, 0.035, 20), wood, 0.01); d.position.y = y; g.add(d); });
        [0, 1, 2].forEach((i) => { const a = (i / 3) * Math.PI * 2; const p = mesh(new T.CylinderGeometry(0.012, 0.012, 0.54, 6), wood, 0.006); p.position.set(Math.cos(a) * 0.14, 0.28, Math.sin(a) * 0.14); g.add(p); });
        const bulb = new T.Mesh(lathe([[0.01, 0.03], [0.1, 0.06], [0.11, 0.16], [0.02, 0.27], [0.11, 0.38], [0.1, 0.5], [0.01, 0.53]], 24), toon(C.glass, { opacity: 0.3, side: T.DoubleSide }));
        bulb.renderOrder = 2; g.add(bulb);
        const sand = toon(C.vermilion);
        const top = new T.Mesh(new T.ConeGeometry(0.085, 0.16, 20), sand); top.rotation.x = Math.PI; top.position.y = 0.36; g.add(top);
        const bot = new T.Mesh(new T.ConeGeometry(0.09, 0.12, 20), sand); bot.position.y = 0.1; g.add(bot);
        g.userData.top = top; g.userData.bot = bot;
        set("sand", 0);
        return g;
      },
      moroccanPot() {
        const g = vessel([[0, 0], [0.26, 0], [0.32, 0.05], [0.44, 0.24], [0.42, 0.42], [0.26, 0.56], [0.2, 0.66]], 0.03,
          toon(0xffffff, { map: texBands(T, C.silver, C.gold, [[0.3, 4], [0.36, 10], [0.42, 4], [0.82, 3]]) }), { key: "mpot" });
        g.add(mesh(tube([[0.36, 0.18, 0], [0.62, 0.22, 0], [0.74, 0.44, 0], [0.86, 0.66, 0], [0.98, 0.72, 0]], 0.035), toon(C.silver), 0.012));
        const hd = mesh(new T.TorusGeometry(0.26, 0.03, 8, 24, Math.PI * 1.05), toon(C.silver), 0.012); hd.rotation.z = Math.PI / 2; hd.position.set(-0.4, 0.36, 0); g.add(hd);
        const lid = new T.Group();
        lid.add(mesh(new T.ConeGeometry(0.22, 0.26, 8), toon(C.silver), 0.012)); lid.children[0].position.y = 0.12;
        const fin = mesh(new T.SphereGeometry(0.045, 10, 8), toon(C.gold)); fin.position.y = 0.3; lid.add(fin);
        lid.position.y = 0.66; g.add(lid); g.userData.lid = lid;
        const tip = new T.Object3D(); tip.position.set(1.0, 0.72, 0); g.add(tip); g.userData.tip = tip; g.userData.tipL = tip.position.clone(); g.userData.streamW = 0.7;
        return g;
      },
      mGlass(key, band) {
        const g = vessel([[0, 0], [0.11, 0], [0.12, 0.02], [0.15, 0.38], [0.155, 0.4]], 0.01, null, { key, glass: true });
        const b = new T.Mesh(new T.CylinderGeometry(0.146, 0.132, 0.1, 30, 1, true), toon(band, { side: T.DoubleSide, opacity: 0.85 })); b.position.y = 0.24; b.renderOrder = 4; g.add(b);
        const r2 = mesh(new T.TorusGeometry(0.15, 0.006, 4, 30), toon(C.gold), 0); r2.rotation.x = Math.PI / 2; r2.position.y = 0.3; g.add(r2);
        return g;
      },
      mint() {
        const g = new T.Group();
        g.add(mesh(tube([[0, 0, 0], [0.02, 0.2, 0], [0, 0.42, 0.02]], 0.012, 12, 5), toon(0x4f6a2c), 0.006));
        const r = rng(21);
        for (let i = 0; i < 11; i++) {
          const l = mesh(leafGeo, toon(i % 2 ? 0x5f8a34 : 0x4a7a2a, { side: T.DoubleSide }), 0);
          const y = 0.08 + i * 0.033, a = i * 2.4;
          l.position.set(Math.cos(a) * 0.05, y, Math.sin(a) * 0.05);
          l.rotation.set(-0.6 + r() * 0.4, a, 0.9); l.scale.setScalar(0.16 - i * 0.006);
          g.add(l);
        }
        return g;
      },
      sugar() {
        const g = new T.Group();
        [[0, 0, 0], [0.09, 0, 0.02], [0.04, 0.075, 0.01]].forEach((p) => { const c = mesh(new T.BoxGeometry(0.075, 0.075, 0.075), toon(0xfbf7ee), 0.006); c.position.set(p[0], p[1] + 0.04, p[2]); g.add(c); });
        return g;
      },
      turntable() {
        const g = new T.Group();
        g.add(mesh(lathe([[0, 0], [1.9, 0], [1.98, 0.04], [2.0, 0.1], [1.9, 0.1], [1.86, 0.06], [0, 0.06]], 72), toon(0xffffff, { map: texBands(T, C.oxblood, C.gold, [[0.86, 6]]) }), 0.02));
        return g;
      },
    };

    // Pose a pouring vessel so that, tilted, its spout sits above `dst` (vessel or world point)
    function aimPose(src, dst, tilt, lift = 0.22, yaw) {
      const d = new T.Vector3();
      if (dst.isObject3D) { dst.updateWorldMatrix(true, false); dst.localToWorld(d.set(0, dst.userData.rimY || 0, 0)); } else d.set(...dst);
      const h = src.userData.home.p;
      const side = yaw ?? Math.atan2(-(d.z - h[2]), d.x - h[0]);
      const tl = (src.userData.tipL || src.userData.tip.position).clone().applyEuler(new T.Euler(0, side, tilt, "YZX"));
      return { p: [d.x - tl.x, d.y + lift - tl.y, d.z - tl.z], r: [0, side, tilt] };
    }
    function aim(src, dst, tilt, lift, yaw) { const P = aimPose(src, dst, tilt, lift, yaw); go(src, P.p, P.r); }
    // Pick a vessel up, carry it over `dst` on an arc and only then tip it: k 0 = at home, 1 = pouring.
    // Carrying on an arc (rather than in a straight line) keeps it clear of what stands in between.
    function reach(src, dst, k, tilt, o = {}) {
      if (k <= 0.002) return;
      const e = k * k * (3 - 2 * k), tk = o.tk ?? clamp((k - 0.55) / 0.45), te = tk * tk * (3 - 2 * tk);
      const P = aimPose(src, dst, tilt * te, o.lift ?? 0.25, o.yaw), h = src.userData.home;
      go(src, [lerp(h.p[0], P.p[0], e), lerp(h.p[1], P.p[1], e) + Math.sin(Math.PI * e) * (o.arc ?? 0.3), lerp(h.p[2], P.p[2], e)],
        [lerp(h.r[0], P.r[0], e), lerp(h.r[1], P.r[1], e), lerp(h.r[2], P.r[2], e)]);
    }
    // Serve a row of vessels in turn: carry `src` over the first, tip, pour, straighten, move on to the next, then home.
    // Returns which one is being poured into (i), the stream strength (s) and how far each has been filled (fill).
    function pourRow(src, dsts, t, t0, dt, tilt, o = {}) {
      const n = dsts.length, lift = o.lift ?? 0.2, h = src.userData.home, res = { i: -1, s: 0, fill: dsts.map(() => 0) };
      const t1 = t0 + 0.7, t2 = t1 + n * dt;
      if (t <= t0 || t >= t2 + 0.8) return res;
      const up = (d) => aimPose(src, d, 0, lift + (o.up ?? 0.1), o.yaw), tipped = (d) => aimPose(src, d, tilt, lift, o.yaw);
      const mix = (A, B, e, arc = 0) => go(src, [lerp(A.p[0], B.p[0], e), lerp(A.p[1], B.p[1], e) + Math.sin(Math.PI * e) * arc, lerp(A.p[2], B.p[2], e)],
        [lerp(A.r[0], B.r[0], e), lerp(A.r[1], B.r[1], e), lerp(A.r[2], B.r[2], e)]);
      const H = { p: h.p, r: h.r };
      if (t < t1) { mix(H, up(dsts[0]), seg(t, t0, t1), o.arc ?? 0.3); return res; }
      if (t >= t2) { mix(up(dsts[n - 1]), H, seg(t, t2, t2 + 0.8), o.arc ?? 0.3); res.fill.fill(1); return res; }
      const i = Math.min(n - 1, Math.floor((t - t1) / dt)), f = (t - t1 - i * dt) / dt;
      for (let j = 0; j < i; j++) res.fill[j] = 1;
      if (i > 0 && f < 0.25) { mix(up(dsts[i - 1]), up(dsts[i]), seg(f, 0, 0.25), 0.06); return res; }
      mix(up(dsts[i]), tipped(dsts[i]), seg(f, 0.25, 0.42) - seg(f, 0.8, 0.97));
      res.i = i; res.s = seg(f, 0.4, 0.45) - seg(f, 0.72, 0.76); res.fill[i] = seg(f, 0.44, 0.77); // the pour stops before the pot straightens
      return res;
    }
    // Keyframes [[t, ...values]] eased one into the next
    function path(t, keys) {
      if (t <= keys[0][0]) return keys[0].slice(1);
      for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i], u = (t - a[0]) / (b[0] - a[0] || 1), e = u * u * (3 - 2 * u);
        return a.slice(1).map((x, j) => lerp(x, b[j + 1], e));
      }
      return keys[keys.length - 1].slice(1);
    }
    // Pose a held tool so that the point `pl` (its local coordinates) is at `w`, turned by `r` (x roll, y yaw, z pitch)
    const eT = new T.Euler(0, 0, 0, "YZX");
    function hold(obj, pl, w, r) {
      const o = new T.Vector3(...pl).multiplyScalar(obj.userData.home.s || 1).applyEuler(eT.set(r[0], r[1], r[2], "YZX"));
      go(obj, [w[0] - o.x, w[1] - o.y, w[2] - o.z], r);
    }

    const S = { T, B, actor, leafGeo, lid, go, home, set, v, cur, vessel, leaves, pour, steam, aim, reach, pourRow, path, hold, scene, C, LIQ, LEAF, seg, lerp, clamp, ctx,
      drip(from, k, color) { dripFrom = from; set("drip", k); if (color) dripColor = color; },
      cam(p, t, fov) { camT.p = p; camT.t = t; if (fov) camT.fov = fov; } };
    const camT = { p: [0, 2.4, 5], t: [0, 0.4, 0], fov: 28 };
    const camC = { p: new T.Vector3(0, 2.4, 5), t: new T.Vector3(0, 0.4, 0) };
    SC.build(S, ctx);
    const base = () => { actors.forEach(home); Object.keys(v).forEach((k) => (v[k] = 0)); streams.forEach((s, i) => (v["stream" + i] = 0)); SC.base && SC.base(S, ctx); };

    // ----- Steps and the loop -----
    let stepId = null, t0 = 0, running = true, visible = true, raf = 0, last = performance.now();
    let drag = null, spin = 0, tilt = 0; // landing: drag to turn the table
    const ids = SC.steps ? Object.keys(SC.steps) : [];
    function apply(time) {
      S.step = stepId; // scenes keep a leaf dish full only until the step that empties it
      base();
      if (SC.loop) SC.loop(S, time, ctx);
      if (stepId && SC.steps[stepId]) SC.steps[stepId](S, still ? 99 : time - t0, ctx);
    }
    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(resize); ro.observe(host); resize();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); }, { threshold: 0.02 }); io.observe(host);
    const onVis = () => kick(); document.addEventListener("visibilitychange", onVis);

    function frame(now) {
      raf = 0;
      if (!visible || document.hidden || !running) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      advance(now / 1000, dt);
      renderer.render(scene, camera);
      if (!still || stepChanged-- > 0) kick();
    }
    function advance(time, dt) {
      apply(time);
      const k = still ? 1 : 1 - Math.exp(-7 * dt), kv = still ? 1 : 1 - Math.exp(-9 * dt);
      actors.forEach((a) => {
        const u = a.userData;
        a.position.x = lerp(a.position.x, u.tp[0], k); a.position.y = lerp(a.position.y, u.tp[1], k); a.position.z = lerp(a.position.z, u.tp[2], k);
        a.rotation.x = lerp(a.rotation.x, u.tr[0], k); a.rotation.y = lerp(a.rotation.y, u.tr[1], k); a.rotation.z = lerp(a.rotation.z, u.tr[2], k);
        const s = lerp(a.scale.x, u.ts, k); a.scale.setScalar(Math.max(0.0001, s)); a.visible = s > 0.01;
        if (u.shadow) {
          u.shadow.position.set(a.position.x, 0.003 + (u.shadowY || 0), a.position.z);
          const lift = clamp((a.position.y - (u.home.p[1] || 0)) / 1.2);
          u.shadow.scale.setScalar(Math.max(0.0001, s * (1 + lift * 0.4)));
          u.shadow.material.opacity = 0.16 * (1 - lift * 0.7); u.shadow.visible = a.visible;
        }
      });
      Object.keys(v).forEach((key) => { cur[key] = lerp(cur[key] ?? v[key], v[key], kv); });
      // camera: keep the scene's width on narrow screens
      const fov = lerp(camera.fov, camT.fov, k);
      camC.p.lerp(tmpV.set(...camT.p), k); camC.t.lerp(tmpV2.set(...camT.t), k);
      const fit = Math.min(2.1, Math.max(1, (SC.fitAspect || 1.45) / camera.aspect));
      camera.fov = fov;
      camera.position.copy(camC.t).add(tmpV.copy(camC.p).sub(camC.t).multiplyScalar(fit));
      if (SC.drag) { // landing: drag to turn, with a little inertia
        if (!drag) spin *= 0.95;
        camera.position.y += tilt * 0.6;
      }
      camera.lookAt(camC.t); camera.updateProjectionMatrix();
      // the scene's own motion (the landing table's turn) comes first, so steam, streams and lids follow it in the same frame
      if (SC.frame) SC.frame(S, time, dt, { spin, drag: !!drag });
      scene.updateMatrixWorld();
      vessels.forEach((g) => updVessel(g, time));
      updLids();
      swarms.forEach((s) => updSwarm(s, time));
      updStreams(time); updSteam(time);
      if (S.hg) { // hourglass sand
        const s = cur.sand; S.hg.userData.top.scale.set(1 - s * 0.85, Math.max(0.02, 1 - s), 1 - s * 0.85); S.hg.userData.bot.scale.set(0.3 + s * 0.7, Math.max(0.02, s), 0.3 + s * 0.7);
      }
    }
    let stepChanged = 40;
    function kick() { if (!raf && running) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    if (SC.drag) { // the landing table turns when dragged
      canvas.style.touchAction = "pan-y";
      canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener("pointermove", (e) => {
        if (drag) { spin = (e.clientX - drag.x) * 0.004; drag.x = e.clientX; }
        const r = canvas.getBoundingClientRect(); tilt = ((e.clientY - r.top) / r.height - 0.5) * (e.pointerType === "mouse" ? 1 : 0);
      });
      const end = () => { drag = null; };
      canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
      canvas.addEventListener("pointerleave", () => { tilt = 0; });
    }

    // Test aid: play the steps in order on a fixed clock and list the models that pass through each other
    function sim(order = ids, tol = 0.02, objs) {
      const was = running; running = false; if (raf) cancelAnimationFrame(raf); raf = 0;
      const names = new Map();
      Object.entries(S).forEach(([k, x]) => {
        if (x && x.isObject3D && actors.includes(x)) names.set(x, k);
        if (Array.isArray(x)) x.forEach((y, i) => { if (y && y.isObject3D && actors.includes(y)) names.set(y, k + i); });
      });
      const solid = (a) => { const l = []; a.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material.type === "MeshToonMaterial" && o !== a.userData.surf && o !== a.userData.lbody && !o.userData.noHit) l.push(o); }); return l; };
      if (objs) { names.clear(); objs.forEach((o, i) => names.set(o, o.userData.name || "item" + i)); }
      const parts = [...names.keys()].map((a) => ({ a, n: names.get(a), ms: solid(a) }));
      const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
      const hits = {}, bA = new T.Box3(), dt = 1 / 30, rc = new T.Raycaster(), dir = new T.Vector3(0.13, 1, 0.07).normalize(), dir2 = new T.Vector3(-0.09, -1, 0.11).normalize(), pv = new T.Vector3();
      // how many of a's vertices (within the shared box, shrunk by tol) lie inside b's solid: odd number of crossings upward
      const inside = (a, b, box) => {
        const pa = a.geometry.attributes.position, step = Math.max(1, Math.floor(pa.count / 220)), sb = b.material.side;
        const zone = box.clone().expandByScalar(-tol / 2);
        b.material.side = T.DoubleSide; let n = 0;
        for (let i = 0; i < pa.count; i += step) {
          pv.fromBufferAttribute(pa, i).applyMatrix4(a.matrixWorld);
          if (!zone.containsPoint(pv)) continue;
          // inside only if rays both up and down cross its surface an odd number of times (open tubes fool a single ray)
          rc.set(pv, dir); const hs = []; b.raycast(rc, hs);
          if (!(hs.length % 2)) continue;
          rc.set(pv, dir2); const hs2 = []; b.raycast(rc, hs2);
          if (hs2.length % 2) n++;
        }
        b.material.side = sb; return n;
      };
      let clock = 1000;
      (order.length ? order : [null]).forEach((id) => {
        stepId = id; t0 = clock;
        const n = Math.ceil(((id && SC.dur && SC.dur[id]) || 3) / dt) + 20;
        for (let f = 0; f < n; f++) {
          clock += dt; advance(clock, dt); scene.updateMatrixWorld(true);
          // liquid stays inside its vessel, however the vessel is carried or tipped
          vessels.forEach((g) => {
            const sf = g.userData.surf;
            if (!sf || !shown(sf) || !g.userData.innerTop) return;
            let worst = 0;
            for (let a = 0; a < 24; a++) {
              const q = g.worldToLocal(sf.localToWorld(pv.set(Math.cos(a / 24 * Math.PI * 2), Math.sin(a / 24 * Math.PI * 2), 0)));
              const out = Math.max(q.y - g.userData.innerTop, g.userData.innerBot - q.y, Math.hypot(q.x, q.z) - g.userData.rAt(q.y));
              worst = Math.max(worst, out);
            }
            if (worst > 0.008) {
              const key = id + ": liquid out of " + g.userData.key, t = +(clock - t0).toFixed(2);
              const h = hits[key] || (hits[key] = { from: t, to: t, pts: 0 }); h.to = t; h.pts = Math.max(h.pts, +worst.toFixed(3));
            }
          });
          // every pour must land inside the vessel it is meant for
          streams.forEach((st) => {
            const to = st.landTo;
            if (!st.land || !to || !to.isObject3D || !to.userData.rAt || (cur[st.key] || 0) < 0.3) return;
            const lp = to.worldToLocal(st.land.clone()), r = Math.hypot(lp.x, lp.z), rim = to.userData.rAt(lp.y);
            if (r > rim * 0.92) {
              const key = id + ": spill " + (names.get(st.from) || st.from.userData.key || "?") + " → " + (names.get(to) || to.userData.key), t = +(clock - t0).toFixed(2);
              const h = hits[key] || (hits[key] = { from: t, to: t, pts: 0 }); h.to = t; h.pts = Math.max(h.pts, +(r - rim).toFixed(3));
            }
          });
          if (f % 4) continue;
          const bx = parts.map((p) => p.ms.filter(shown).map((m) => [m, new T.Box3().setFromObject(m, true)]));
          for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
            let worst = 0, what = "";
            bx[i].forEach(([ma, x]) => bx[j].forEach(([mb, y]) => {
              if (!x.intersectsBox(y)) return;
              bA.copy(x).intersect(y); const sz = bA.getSize(tmpV); if (Math.min(sz.x, sz.y, sz.z) < tol) return;
              const w = Math.max(inside(ma, mb, bA), inside(mb, ma, bA));
              if (w > worst) { worst = w; what = ma.geometry.type + "/" + mb.geometry.type; }
            }));
            if (worst > 2) {
              const key = id + ": " + parts[i].n + " × " + parts[j].n, t = +(clock - t0).toFixed(2);
              const h = hits[key] || (hits[key] = { from: t, to: t, pts: 0 }); h.to = t; if (worst > h.pts) { h.pts = worst; h.what = what; h.at = t; }
            }
          }
        }
      });
      running = was; kick();
      return hits;
    }

    const ctl = {
      ids, _sim: sim, _S: S, _streams: streams,
      // test aid: play the steps before `id` through, then `id` up to `at` seconds, and hold that frame
      _pose(id, at) {
        running = false; if (raf) cancelAnimationFrame(raf); raf = 0;
        const dt = 1 / 30; let clock = 5000;
        [...ids.slice(0, ids.indexOf(id)), id].forEach((s) => {
          stepId = s; t0 = clock;
          const n = Math.round((s === id ? at : (SC.dur && SC.dur[s]) || 6) / dt);
          for (let f = 0; f < n; f++) { clock += dt; advance(clock, dt); }
        });
        renderer.render(scene, camera);
      },
      step(id) { stepId = id; t0 = performance.now() / 1000; stepChanged = 60; kick(); },
      replay() { t0 = performance.now() / 1000; stepChanged = 60; kick(); },
      dur(id) { return (SC.dur && SC.dur[id]) || 6; },
      dispose() {
        running = false; if (raf) cancelAnimationFrame(raf);
        ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", onVis);
        scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { if (x.map) x.map.dispose(); x.dispose(); }); });
        renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); canvas.remove();
      },
    };
    host.classList.add("stage-on");
    kick();
    return ctl;
  }

  // =====================================================================================
  //  Scenes. Each step sets its whole state as a function of t (seconds since the step began);
  //  everything eases toward it, so steps can be entered in any order.
  // =====================================================================================
  const kindOf = (ctx) => ctx.kind || "green";
  const liquor = (ctx) => LIQ[ctx.liquor || kindOf(ctx)] || LIQ.green;

  const SCENES = {};

  // ---------------- Landing: a turning table of tea things ----------------
  SCENES.hero = {
    drag: true, fitAspect: 1.55,
    build(S) {
      const { B, actor, T } = S;
      S.table = actor(B.turntable(), 0, 0, 0, 2.1);
      const items = new S.T.Group(); S.table.add(items); S.items = items;
      const place = (o, a, r, y = 0.06) => { o.position.set(Math.cos(a) * r, y, Math.sin(a) * r); o.rotation.y = -a + Math.PI / 2; items.add(o); return o; };
      S.pot = place(B.westernPot(), 0.2, 0.95);
      S.pot.userData.c0 = LIQ.black;
      S.ky = place(B.kyusu(), 2.05, 1.05);
      const gw = place(B.gaiwan(), 3.3, 1.25); S.gw = gw.userData.bowl; S.gw.userData.c0 = LIQ.oolong;
      S.bowl = place(B.chawan(), 4.35, 1.05); S.bowl.userData.c0 = LIQ.matcha;
      const ch = place(B.chasen(), 4.95, 1.5); ch.scale.setScalar(0.85);
      S.glass = place(B.glassTall(), 5.55, 0.95); S.glass.userData.c0 = LIQ.green;
      S.cup = place(B.teacup("cup"), 1.15, 1.45); S.cup.userData.cup.userData.c0 = LIQ.black;
      place(B.natsume(), 2.75, 1.55);
      const hg = place(B.hourglass(), 0, 0); hg.scale.setScalar(1.05); S.hg = hg;
      S.leavesG = S.leaves(S.glass, "gl", 18, { kind: "green", size: 0.12, seed: 4 });
      S.steam(S.cup.userData.cup, "st1", { off: [0, 0.3, 0], h: 0.8 });
      S.steam(S.bowl, "st2", { off: [0, 0.4, 0], h: 0.7 });
      S.steam(S.gw, "st3", { off: [0, 0.34, 0], h: 0.7 });
      // tea leaves drifting above the table
      const r = rng(5), n = 9;
      const im = new T.InstancedMesh(S.leafGeo, new T.MeshToonMaterial({ color: 0x5f7a3a, side: T.DoubleSide }), n);
      S.floaters = { im, L: Array.from({ length: n }, (_, i) => ({ a: (i / n) * 6.28, r: 1.7 + r() * 0.9, y: 1.5 + r() * 1.1, s: 0.22 + r() * 0.12, ph: r() * 6.28, sp: 0.05 + r() * 0.07 })) };
      S.scene.add(im);
      S.cam([0, 2.7, 6.3], [0, 0.42, 0], 30);
    },
    base(S) {
      S.set("pot", 0); S.set("kyusu", 0); S.set("gaiwan", 0.62); S.set("bowl", 0.55); S.set("glass", 0.72); S.set("cup", 0.7);
      S.set("gl", 1); S.set("glOpen", 1); S.set("glDance", 1); S.set("st1", 1); S.set("st2", 0.8); S.set("st3", 0.9); S.set("sand", 0.4);
    },
    frame(S, time, dt, { spin }) {
      S.rot = (S.rot || 0) + dt * 0.12 + spin;
      S.table.rotation.y = S.rot; S.table.userData.tr[1] = S.rot;
      const { im, L } = S.floaters, m = new S.T.Matrix4(), q = new S.T.Quaternion(), e = new S.T.Euler(), p = new S.T.Vector3(), s = new S.T.Vector3();
      L.forEach((l, i) => {
        const a = l.a + time * l.sp;
        p.set(Math.cos(a) * l.r, l.y + Math.sin(time * 0.6 + l.ph) * 0.12, Math.sin(a) * l.r * 0.6 - 0.4);
        e.set(time * 0.4 + l.ph, a, Math.sin(time * 0.5 + l.ph)); q.setFromEuler(e); s.set(l.s * 0.6, l.s, l.s);
        m.compose(p, q, s); im.setMatrixAt(i, m);
      });
      im.instanceMatrix.needsUpdate = true;
    },
  };

  // ---------------- Western teapot ----------------
  SCENES.western = {
    build(S, ctx) {
      const { B, actor } = S;
      S.kettle = actor(B.kettle("cream"), -1.55, 0, -0.45, 0.55);
      S.pot = actor(B.westernPot(), 0, 0, 0, 0.62); S.pot.userData.c0 = LIQ.water; S.pot.userData.c1 = liquor(ctx);
      S.lid(S.pot, "potLid", [0.6, 0.04, -0.78]);
      S.caddy = actor(B.caddy(), 1.3, 0, -0.55, 0.24);
      const leafC = (LEAF[kindOf(ctx)] || LEAF.green)[0];
      S.caddy.userData.c0 = leafC; S.caddy.userData.surf.material.map = texSpeckle(S.T, leafC, "#120a06", 500, 7); S.caddy.userData.surf.material.emissiveIntensity = 0;
      S.lid(S.caddy, "tinLid", [1.85, 0, -0.9]);
      S.spoon = actor(B.spoon(leafC), 1.05, 0, -0.1, 0.12); S.spoon.userData.home.r = [0, Math.PI, 0];
      S.strainer = actor(B.strainer(), 2.35, 0.115, -0.3, 0.14);
      const ca = B.teacup("cupA"), cb = B.teacup("cupB");
      S.cupA = actor(ca, 0.95, 0, 0.75, 0.45); S.cupB = actor(cb, 1.85, 0, 0.35, 0.45);
      [ca, cb].forEach((c) => { c.userData.cup.userData.c0 = liquor(ctx); c.userData.cup.userData.c1 = 0xc79a6c; });
      S.jug = actor(B.jug(), 2.3, 0, 1.0, 0.2); S.jug.userData.c0 = 0xf8f3ea; S.jug.userData.home.s = 0;
      S.hg = actor(B.hourglass(), -1.1, 0, 0.75, 0.2); S.hg.userData.home.s = 0;
      S.leaves(S.pot, "lv", 34, { kind: kindOf(ctx), size: 0.07, from: 1.1 });
      S.steam(S.kettle, "kst", { off: [0.9, 0.66, 0], h: 0.6, w: 0.12 });
      S.steam(S.pot, "pst", { off: [0, 0.95, 0], h: 0.6 });
      S.steam(ca.userData.cup, "cst", { off: [0, 0.3, 0], h: 0.6 });
    },
    base(S) { S.cam([0.3, 2.5, 5.4], [0.2, 0.45, 0.1], 30); S.set("tin", 0.78); S.set("spLoad", 0); },
    frame(S) { const k = S.cur.spLoad || 0, l = S.spoon.userData.load; l.visible = k > 0.03; l.scale.set(k, 0.75 * k, k); },
    dur: { boil: 5, leaf: 8, pour: 7, steep: 6, serve: 9.6, milk: 5 },
    steps: {
      boil(S, t) {
        S.cam([-1.2, 1.9, 3.6], [-1.2, 0.5, -0.3], 30);
        S.set("kst", S.seg(t, 0.6, 2.6));
        S.go(S.kettle, [-1.55, 0, -0.45], [0, 0, Math.sin(t * 22) * 0.012 * S.seg(t, 2, 3)]);
      },
      leaf(S, t) {
        S.cam([0.7, 2.6, 3.9], [0.5, 0.55, -0.1], 30);
        S.set("potLid", 1); S.set("tinLid", t > 0.2 && t < 7.0 ? 1 : 0);
        // two rounded spoonfuls, one for each cup: into the tin, out loaded, over the pot, turned out
        const P = Math.PI, home = [1.01, 0.07, -0.1, 0, P, 0], above = [1.3, 0.8, -0.55, 0, P, 0], dip = [1.3, 0.37, -0.55, 0, P, -0.55],
          out = [1.3, 0.86, -0.55, 0, P, -0.1], over = [0.05, 1.12, 0.0, 0, P, -0.1], tip = [0.05, 1.1, 0.0, 1.9, P, -0.1];
        const k = S.path(t, [[0, ...home], [0.5, ...home], [1.0, ...above], [1.4, ...dip], [1.8, ...out], [2.6, ...over], [2.95, ...tip], [3.25, ...over],
          [3.85, ...above], [4.25, ...dip], [4.65, ...out], [5.45, ...over], [5.8, ...tip], [6.1, ...over], [6.8, 1.01, 0.75, -0.1, 0, P, 0], [7.3, ...home]]);
        S.hold(S.spoon, [0.04, 0.07, 0], k.slice(0, 3), k.slice(3));
        S.set("spLoad", (t > 1.5 && t < 2.9) || (t > 4.35 && t < 5.75) ? 1 : 0);
        S.set("tin", 0.78 - 0.03 * S.seg(t, 1.4, 1.7) - 0.03 * S.seg(t, 4.25, 4.55));
        S.set("lv", 0.5 * S.seg(t, 2.85, 3.6) + 0.5 * S.seg(t, 5.7, 6.5));
      },
      pour(S, t, ctx) {
        S.cam([0.2, 2.6, 4.4], [-0.3, 0.55, -0.1], 30);
        S.set("potLid", t < 5.4 ? 1 : 0); // and the lid goes back on
        S.set("lv", 1);
        S.reach(S.kettle, S.pot, S.seg(t, 0.3, 1.3) - S.seg(t, 4.8, 5.8), -0.78, { lift: 0.35 });
        S.pour(0, S.kettle, S.pot, S.seg(t, 1.2, 1.5) - S.seg(t, 4.6, 4.9));
        S.set("pot", 0.78 * S.seg(t, 1.4, 4.8)); S.set("potC", 0.25 * S.seg(t, 2, 5));
        S.set("lvOpen", 0.2 * S.seg(t, 2, 5)); S.set("kst", 0.6); S.set("pst", S.seg(t, 2, 4));
      },
      steep(S, t) {
        S.cam([-0.4, 2.2, 4.4], [-0.3, 0.45, 0.2], 30);
        S.set("lv", 1); S.set("pot", 0.78); S.set("potC", S.lerp(0.25, 1, S.seg(t, 0.5, 5.5))); S.set("lvOpen", S.lerp(0.2, 1, S.seg(t, 0.5, 5.5)));
        S.go(S.hg, null, null, 1); S.set("sand", S.seg(t, 0.8, 5.8) * 0.98);
        S.set("pst", 0.7);
      },
      serve(S, t) {
        S.cam([1.2, 2.4, 4.6], [1.0, 0.5, 0.3], 30);
        S.set("lv", 1); S.set("lvOpen", 1); S.set("potC", 1);
        // a strainer on each cup in turn, and the pot poured through it
        const A = S.cupA.position, Bp = S.cupB.position, rimY = 0.327, H = [2.35, 0.115, -0.3];
        // (it moves round the front of the cups while the pot passes behind)
        S.go(S.strainer, S.path(t, [[0.2, ...H], [0.5, H[0], 0.55, H[2]], [1.0, A.x, 0.6, A.z], [1.3, A.x, rimY, A.z], [4.45, A.x, rimY, A.z], [4.6, A.x, 0.45, A.z],
          [4.85, 1.45, 0.45, 0.98], [5.1, Bp.x, 0.45, Bp.z], [5.3, Bp.x, rimY, Bp.z], [8.35, Bp.x, rimY, Bp.z], [8.55, Bp.x, 0.6, Bp.z], [9.0, H[0], 0.55, H[2]], [9.3, ...H]]));
        const r = S.pourRow(S.pot, [S.cupA.userData.cup, S.cupB.userData.cup], t, 0.9, 3.4, -0.85, { lift: 0.34, arc: 0.55, up: 0.4 });
        S.pour(0, S.pot, r.i < 0 ? S.cupA.userData.cup : [S.cupA, S.cupB][r.i].userData.cup, r.s, liquor(S.ctx));
        S.set("cupA", 0.78 * r.fill[0]); S.set("cupB", 0.78 * r.fill[1]);
        S.set("pot", 0.78 - 0.3 * (r.fill[0] + r.fill[1])); S.set("cst", S.seg(t, 2, 3.5));
      },
      milk(S, t) {
        S.cam([1.6, 2.0, 3.5], [1.2, 0.35, 0.6], 30);
        S.set("lv", 1); S.set("lvOpen", 1); S.set("potC", 1); S.set("pot", 0.18); S.set("cupA", 0.78); S.set("cupB", 0.78);
        S.go(S.jug, null, null, 1); S.set("jug", 0.7 - 0.4 * S.seg(t, 1.4, 3.6));
        S.reach(S.jug, S.cupA.userData.cup, S.seg(t, 0.6, 1.4) - S.seg(t, 3.6, 4.4), -1.0, { lift: 0.2, arc: 0.15 });
        S.pour(0, S.jug, S.cupA.userData.cup, S.seg(t, 1.3, 1.5) - S.seg(t, 3.4, 3.6), 0xf6f0e4);
        S.set("cupAC", S.seg(t, 1.6, 4)); S.set("cst", 0.6);
      },
    },
  };

  // ---------------- Japanese kyusu ----------------
  SCENES.kyusu = {
    build(S, ctx) {
      const { B, actor } = S;
      S.kettle = actor(B.kettle("iron"), -1.75, 0, -0.55, 0.6);
      S.ky = actor(B.kyusu(), 0.1, 0, -0.35, 0.48); S.ky.userData.c0 = LIQ.water; S.ky.userData.c1 = liquor(ctx);
      S.lid(S.ky, "kyLid", [0.86, 0.03, -0.22]);
      S.cups = [-0.72, 0, 0.72].map((x, i) => { const c = actor(B.yunomi("c" + i), x, 0, 0.75 - Math.abs(x) * 0.15, 0.22); c.userData.c0 = LIQ.water; c.userData.c1 = liquor(ctx); return c; });
      S.scoop = actor(B.dish(C.bamboo), 1.35, 0, 0.25, 0.28);
      S.hg = actor(B.hourglass(), 1.45, 0, -0.55, 0.2); S.hg.userData.home.s = 0;
      S.leaves(S.ky, "lv", 40, { kind: kindOf(ctx), size: 0.06, from: 0.9 });
      S.leaves(S.scoop, "sl", 18, { kind: kindOf(ctx), size: 0.06, from: 0.06, seed: 9 });
      S.steam(S.kettle, "kst", { off: [0.82, 0.5, 0], h: 0.5, w: 0.12 });
      S.cups.forEach((c, i) => S.steam(c, "cs" + i, { off: [0, 0.34, 0], h: 0.5, w: 0.1 }));
      S.steam(S.ky, "kys", { off: [0, 0.52, 0], h: 0.5 });
    },
    base(S, ctx) { S.cam([0, 2.6, 4.8], [0, 0.35, 0.1], 30); S.set("sl", ["cool", "leaf", null].includes(S.step) ? 1 : 0); },
    dur: { cool: 8, leaf: 6, fill: 7.5, wait: 6, alternate: 10, last: 5, again: 7 },
    steps: {
      cool(S, t, ctx) {
        S.cam([-0.6, 2.3, 4.2], [-0.4, 0.35, 0.3], 30);
        S.set("kst", 1);
        if (ctx.hot) { S.go(S.kettle, [-1.75, 0, -0.55], [0, 0, Math.sin(t * 22) * 0.01]); return; }
        const r = S.pourRow(S.kettle, S.cups, t, 0.3, 2.1, -0.75, { lift: 0.66 });
        r.fill.forEach((f, i) => { S.set("c" + i, 0.8 * f); S.set("cs" + i, f > 0.2 ? 1 : 0); });
        S.pour(0, S.kettle, S.cups[Math.max(0, r.i)], r.s);
      },
      leaf(S, t, ctx) {
        S.cam([0.8, 2.5, 3.6], [0.4, 0.3, -0.1], 30);
        coolFull(S, ctx);
        S.set("kyLid", 1);
        S.reach(S.scoop, S.ky, S.seg(t, 0.4, 1.8) - S.seg(t, 4.2, 5.4), -1.1, { lift: 0.3, yaw: Math.PI, tk: S.seg(t, 1.6, 2.4) * (1 - S.seg(t, 3.6, 4.2)) });
        S.set("sl", 1 - S.seg(t, 2.0, 2.4)); S.set("lv", S.seg(t, 2.1, 3.6));
      },
      fill(S, t, ctx) {
        S.cam([0.2, 2.6, 4.3], [0.1, 0.35, 0.1], 30);
        S.set("lv", 1); S.set("kyLid", 1);
        if (ctx.hot) {
          S.reach(S.kettle, S.ky, S.seg(t, 0.4, 1.3) - S.seg(t, 5, 6), -0.75, { lift: 0.3 });
          S.pour(0, S.kettle, S.ky, S.seg(t, 1.2, 1.4) - S.seg(t, 4.8, 5));
          S.set("kyusu", 0.8 * S.seg(t, 1.3, 4.9)); S.set("kst", 1); S.set("kys", S.seg(t, 2, 4));
          return;
        }
        let on = -1, ok = 0;
        [0, 1, 2].forEach((i) => {
          const a = 0.3 + i * 2.3, b = a + 2.1, k = S.seg(t, a, a + 0.7) - S.seg(t, b - 0.4, b);
          S.reach(S.cups[i], S.ky, k, -1.9, { lift: 0.2, arc: 0.25 });
          S.set("c" + i, 0.8 * (1 - S.seg(t, a + 0.6, b - 0.4)));
          const s = S.seg(t, a + 0.6, a + 0.8) - S.seg(t, b - 0.6, b - 0.4);
          if (s > ok) { on = i; ok = s; }
        });
        S.pour(0, S.cups[Math.max(0, on)], S.ky, ok);
        S.set("kyusu", 0.8 * S.seg(t, 0.9, 7)); S.set("kys", S.seg(t, 1, 3));
      },
      wait(S, t) {
        S.cam([0.6, 2.1, 3.8], [0.5, 0.3, -0.2], 30);
        S.set("lv", 1); S.set("kyusu", 0.8); S.set("kyusuC", S.seg(t, 0.3, 5.5)); S.set("lvOpen", S.seg(t, 0.3, 5.5)); S.set("kys", 0.6);
        S.go(S.hg, null, null, 1); S.set("sand", S.seg(t, 0.8, 5.8) * 0.98);
      },
      alternate(S, t) {
        S.cam([0, 2.5, 4.4], [0, 0.35, 0.35], 30);
        S.set("lv", 1); S.set("lvOpen", 1); S.set("kyusuC", 1);
        const order = [0, 1, 2, 2, 1, 0], fills = [0, 0, 0];
        const r = S.pourRow(S.ky, order.map((i) => S.cups[i]), t, 0.2, 1.4, -0.95, { lift: 0.18 });
        r.fill.forEach((f, j) => { fills[order[j]] += 0.4 * f; });
        S.pour(0, S.ky, S.cups[order[Math.max(0, r.i)]], r.s, liquor(S.ctx));
        fills.forEach((f, i) => { S.set("c" + i, f); S.set("c" + i + "C", 1); S.set("cs" + i, f > 0.1 ? 0.7 : 0); });
        S.set("kyusu", 0.8 - 0.75 * S.seg(t, 0.6, 8.2));
      },
      last(S, t, ctx) {
        S.cam([0.5, 1.7, 3.0], [0.1, 0.45, 0.4], 30);
        S.set("lv", 1); S.set("lvOpen", 1); S.set("kyusuC", 1); S.set("kyusu", 0.05);
        [0, 1, 2].forEach((i) => { S.set("c" + i, 0.8); S.set("c" + i + "C", 1); S.set("cs" + i, 0.6); });
        const k = S.seg(t, 0, 0.8) - S.seg(t, 3.8, 4.6);
        S.reach(S.ky, S.cups[1], k, -1.35, { lift: 0.16, yaw: -Math.PI / 2 });
        if (k > 0.99) S.ky.userData.tr[2] -= Math.sin(t * 9) * 0.06 * S.seg(t, 1.2, 1.6) * (1 - S.seg(t, 2.6, 3));
        S.drip(S.ky, S.seg(t, 1.0, 1.3) - S.seg(t, 3.2, 3.6), liquor(ctx));
      },
      again(S, t, ctx) {
        S.cam([-0.6, 2.4, 4.3], [-0.4, 0.4, -0.2], 30);
        S.set("lv", 1); S.set("lvOpen", 1); S.set("kyusuC", 1); S.set("kst", 1);
        [0, 1, 2].forEach((i) => { S.set("c" + i, 0.8 - 0.8 * S.seg(t, 0, 0.6)); S.set("c" + i + "C", 1); });
        S.set("kyLid", t < 4.2 ? 1 : 0);
        S.reach(S.kettle, S.ky, S.seg(t, 0.5, 1.4) - S.seg(t, 3.8, 4.6), -0.75, { lift: 0.3 });
        S.pour(0, S.kettle, S.ky, S.seg(t, 1.3, 1.5) - S.seg(t, 3.6, 3.8));
        S.set("kyusu", 0.75 * S.seg(t, 1.4, 3.8)); S.set("kyusuC", 0.2 + 0.6 * S.seg(t, 4, 6.5));
        S.go(S.hg, null, null, S.seg(t, 4.2, 4.6)); S.set("sand", S.seg(t, 4.6, 6.8) * 0.98);
      },
    },
  };
  function coolFull(S, ctx) { if (!ctx.hot) [0, 1, 2].forEach((i) => { S.set("c" + i, 0.8); S.set("cs" + i, 0.6); }); S.set("kst", 0.5); }

  // ---------------- Matcha ----------------
  const SIEVE_Y = 0.52; // the matcha sieve held just above the bowl rim
  SCENES.matcha = {
    build(S, ctx) {
      const { B, actor, T } = S;
      S.kettle = actor(B.kettle("iron"), -1.75, 0, -0.65, 0.6);
      S.bowl = actor(B.chawan(), 0, 0, 0.15, 0.45); S.bowl.userData.c0 = LIQ.water; S.bowl.userData.c1 = LIQ.matcha;
      S.chasen = actor(B.chasen(), -0.95, 0, 0.55, 0.12);
      S.natsume = actor(B.natsume(), 1.05, 0, -0.35, 0.22); S.natsume.userData.c0 = S.natsume.userData.c1 = 0x7d9a35; S.lid(S.natsume, "nLid", [1.6, 0, -0.85]);
      S.shaku = actor(B.chashaku(), 1.05, 0.266, -0.35, 0.1); S.shaku.userData.home.r = [0, -0.5, 0];
      S.sifter = actor(B.sifter(), 1.2, 0.04, 0.85, 0.22); S.sifter.userData.home.s = 0;
      const pw = new T.Mesh(new T.CircleGeometry(0.17, 28), new T.MeshToonMaterial({ color: 0x7d9a35 })); pw.rotation.x = -Math.PI / 2; pw.position.y = -0.024; S.sifter.add(pw); S.sifterPw = pw;
      S.chakin = actor(B.chakin(), -0.5, 0, 0.88, 0.1);
      S.waste = actor(B.kensui(), -0.55, 0, -0.95, 0.28); // behind the bowl, clear of the kettle's way to it
      // powder: a mound that grows in the bowl, and grains that fall
      const mound = new T.Mesh(new T.ConeGeometry(0.13, 0.075, 24).translate(0, 0.0375, 0), new T.MeshToonMaterial({ color: 0x7d9a35 }));
      mound.position.y = 0.026; mound.scale.setScalar(0.001); S.bowl.add(mound); S.mound = mound; S.set("mound", 0);
      const n = 120, pos = new Float32Array(n * 3);
      const pts = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(pos, 3)), new T.PointsMaterial({ color: 0x6f8f2c, size: 0.022 }));
      pts.visible = false; S.scene.add(pts); S.grains = { pts, n, seeds: Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random()]) }; S.set("grain", 0);
      S.set("froth", 0);
      S.steam(S.kettle, "kst", { off: [0.82, 0.5, 0], h: 0.5, w: 0.12 });
      S.steam(S.bowl, "bst", { off: [0, 0.42, 0], h: 0.6 });
    },
    base(S) { S.cam([0, 2.6, 4.4], [0, 0.3, 0.1], 30); S.gx = null; S.set("nat", 0.72); S.set("shLoad", 0); S.set("svp", 0); },
    dur: { warm: 10, scoop: 9, sift: 5, water: 5, whisk: 7, finish: 5.5 },
    frame(S, time) {
      const ld = S.cur.shLoad || 0, l = S.shaku.userData.load; l.visible = ld > 0.03; l.scale.set(1.2 * ld, 0.55 * ld, 0.75 * ld);
      const sv = S.cur.svp || 0; S.sifterPw.visible = sv > 0.03; S.sifterPw.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * sv));
      const k = S.cur.mound; S.mound.scale.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k));
      S.mound.visible = k > 0.02 && (S.cur.bowl || 0) < 0.05;
      const g = S.grains, on = S.cur.grain;
      g.pts.visible = on > 0.05;
      if (g.pts.visible && S.gx) {
        const a = g.pts.geometry.attributes.position;
        for (let i = 0; i < g.n; i++) {
          const [u, w, z] = g.seeds[i], f = (time * 0.9 + u) % 1;
          a.setXYZ(i, S.gx[0] + (w - 0.5) * S.gx[3], S.gx[1] - f * (S.gx[1] - (S.gx[4] ?? 0.12)), S.gx[2] + (z - 0.5) * S.gx[3]);
        }
        a.needsUpdate = true;
      }
      // froth: the matcha surface turns pale and bubbly
      const surf = S.bowl.userData.surf;
      const fr = S.cur.froth || 0;
      surf.material.color.lerp(new S.T.Color(0xb3c768), fr * 0.9);
      if (!surf.userData.map0) surf.userData.map0 = surf.material.map;
      const want = fr > 0.3 ? S.frothMap || (S.frothMap = makeFroth(S.T)) : surf.userData.map0;
      if (surf.material.map !== want) { surf.material.map = want; surf.material.needsUpdate = true; }
    },
    steps: {
      warm(S, t) {
        S.cam([-0.5, 2.3, 4.0], [-0.4, 0.3, 0.0], 30);
        S.set("kst", 1);
        S.reach(S.kettle, S.bowl, S.seg(t, 0.3, 1.1) - S.seg(t, 2.6, 3.4), -0.75, { lift: 0.3, arc: 0.4 });
        S.pour(0, S.kettle, S.bowl, S.seg(t, 1.0, 1.2) - S.seg(t, 2.4, 2.6));
        S.reach(S.bowl, S.waste, S.seg(t, 4.6, 5.4) - S.seg(t, 6.4, 7.0), -1.6, { lift: 0.15, arc: 0.25 });
        S.pour(1, S.bowl, S.waste, S.seg(t, 5.5, 5.7) - S.seg(t, 6.2, 6.4));
        S.set("bowl", 0.35 * S.seg(t, 1.1, 2.6) * (1 - S.seg(t, 5.6, 6.4)));
        S.set("bst", S.seg(t, 1.5, 3) * (1 - S.seg(t, 6, 7)));
        // then the linen cloth, once round the inside to dry it
        if (t > 6.9) {
          S.cam([-0.1, 3.1, 2.6], [-0.1, 0.2, 0.25], 30); // look down into the bowl while it is wiped
          const a = S.clamp((t - 7.9) / 1.3) * Math.PI * 2, H = [-0.5, 0, 0.88], up = [-0.25, 0.62, 0.45], in0 = [0.16, 0.11, 0.15];
          const p = t < 7.9 ? S.path(t, [[7.0, ...H], [7.5, ...up], [7.9, ...in0]]) : t < 9.2 ? [Math.cos(a) * 0.16, 0.11, 0.15 + Math.sin(a) * 0.16] : S.path(t, [[9.2, ...in0], [9.55, ...up], [9.95, ...H]]);
          const inb = S.seg(t, 7.5, 7.9) - S.seg(t, 9.2, 9.55);
          // turning once round: unwind the full turn on the way out (the same angle), so it doesn't spin back
          if (t > 9.2 && S.chakin.rotation.y < -4) S.chakin.rotation.y += Math.PI * 2;
          const yaw = t < 7.9 ? -Math.PI / 2 * S.seg(t, 7.3, 7.9) : t < 9.2 ? -(a + Math.PI / 2) : -Math.PI / 2 * (1 - S.seg(t, 9.3, 9.95));
          S.go(S.chakin, p, [0.5 * inb, yaw, 0]);
        }
      },
      sift(S, t) {
        S.cam([0.3, 3.0, 2.7], [0.0, 0.3, 0.15], 30);
        // the sieve already holds the two scoops: tap and shake it until all the powder has gone through, then put it away
        const s = 1 - S.seg(t, 4.2, 5);
        S.go(S.sifter, [S.lerp(1.2, 0, s), S.lerp(0.04, SIEVE_Y, s) + Math.sin(Math.PI * s) * 0.2, S.lerp(0.85, 0.15, s)], [Math.sin(t * 14) * 0.03 * S.seg(t, 0.3, 0.6) * (1 - S.seg(t, 3.8, 4.1)), 0, 0], s > 0.02 ? 1 : 0.0001);
        S.gx = [0, SIEVE_Y - 0.03, 0.15, 0.24]; S.set("grain", S.seg(t, 0.4, 0.7) - S.seg(t, 3.8, 4.1)); S.set("mound", S.seg(t, 0.7, 4));
        S.set("svp", 1 - S.seg(t, 0.5, 3.9));
      },
      scoop(S, t) {
        S.cam([0.6, 3.0, 2.9], [0.45, 0.25, -0.05], 30);
        // pick up the scoop, open the caddy, then twice: dip, lift a heap of powder, carry it over the bowl, roll it off, tap
        const P = Math.PI, N = S.natsume.position, rest = [1.05, 0.266, -0.35, 0, -0.5, 0];
        const aside = [1.25, 0.7, -0.15, 0, P, 0.1], above = [1.08, 0.62, -0.3, 0, P, -0.1], dip = [1.05, 0.11, -0.35, 0, P, -0.4], out = [1.05, 0.66, -0.32, 0, P, 0.05];
        const over = [0.06, 0.7, 0.15, 0, P, -0.12], roll = [0.06, 0.68, 0.15, 1.9, P, -0.12], tap = [0.06, 0.65, 0.15, 0, P, -0.18];
        const k = S.path(t, [[0, ...rest], [0.2, ...rest], [0.8, ...aside], [1.5, ...aside], [1.8, ...above], [2.15, ...dip], [2.45, ...out], [3.15, ...over], [3.45, ...roll],
          [3.7, ...over], [3.8, ...tap], [3.9, ...over], [4.0, ...tap], [4.1, ...over], [4.8, ...above], [5.15, ...dip], [5.45, ...out], [6.15, ...over], [6.45, ...roll],
          [6.7, ...over], [6.8, ...tap], [6.9, ...over], [7.0, ...tap], [7.1, ...over], [7.6, ...aside], [8.2, ...aside], [8.75, ...rest]]);
        if (t < 0.8 || t > 8.2) S.go(S.shaku, k.slice(0, 3), k.slice(3)); else S.hold(S.shaku, [0.37, 0.06, 0], k.slice(0, 3), k.slice(3));
        S.set("nLid", t > 0.8 && t < 7.7 ? 1 : 0);
        S.set("shLoad", (t > 2.25 && t < 3.5) || (t > 5.25 && t < 6.5) ? 1 : 0);
        S.set("nat", 0.72 - 0.05 * S.seg(t, 2.1, 2.4) - 0.05 * S.seg(t, 5.1, 5.4));
        const drop = (a) => S.seg(t, a, a + 0.15) - S.seg(t, a + 0.35, a + 0.5);
        S.gx = [0.06, 0.62, 0.15, 0.05, SIEVE_Y - 0.02]; S.set("grain", Math.max(drop(3.3), drop(6.3)));
        // first the sieve goes over the bowl; the scoops are emptied into it
        const sv = S.seg(t, 0.2, 1.0);
        S.go(S.sifter, [S.lerp(1.2, 0, sv), S.lerp(0.04, SIEVE_Y, sv) + Math.sin(Math.PI * sv) * 0.2, S.lerp(0.85, 0.15, sv)], [0, 0, 0], sv > 0.02 ? 1 : 0.0001);
        S.set("svp", 0.5 * S.seg(t, 3.35, 3.8) + 0.5 * S.seg(t, 6.35, 6.8));
      },
      water(S, t) {
        S.cam([-0.4, 2.3, 3.8], [-0.3, 0.3, 0.0], 30);
        S.set("mound", 1 - S.seg(t, 1.6, 3)); S.set("kst", 1);
        S.reach(S.kettle, S.bowl, S.seg(t, 0.3, 1.1) - S.seg(t, 3.4, 4.2), -0.72, { lift: 0.3, arc: 0.4 });
        S.pour(0, S.kettle, S.bowl, S.seg(t, 1.0, 1.2) - S.seg(t, 3.2, 3.4));
        S.set("bowl", 0.36 * S.seg(t, 1.1, 3.3)); S.set("bowlC", S.seg(t, 1.4, 3.4)); S.set("bst", S.seg(t, 1.5, 3));
      },
      whisk(S, t) {
        S.cam([0.1, 1.8, 2.6], [0, 0.32, 0.15], 30);
        S.set("bowl", 0.36); S.set("bowlC", 1); S.set("bst", 0.6);
        const inb = S.seg(t, 0.2, 1.0) - S.seg(t, 6.2, 6.9), fast = S.seg(t, 1.6, 2.2);
        const zig = Math.asin(Math.sin(t * (6 + 14 * fast))) / (Math.PI / 2); // back-and-forth, from the wrist
        S.go(S.chasen, [S.lerp(-0.95, zig * 0.11 * inb, inb), S.lerp(0, 0.07, inb), S.lerp(0.55, 0.15 + Math.sin(t * 1.7) * 0.05 * inb, inb)], [0, 0, zig * 0.12 * inb]);
        S.set("froth", S.seg(t, 1.5, 6));
      },
      finish(S, t) {
        S.cam([0.4, 2.0, 3.2], [0, 0.3, 0.15], 30);
        S.set("bowl", 0.36); S.set("bowlC", 1); S.set("froth", 1); S.set("bst", 0.6);
        const inb = 1 - S.seg(t, 2.4, 3.8), a = t * 1.4;
        S.go(S.chasen, [S.lerp(-0.95, Math.cos(a) * 0.06 * S.seg(t, 0, 2.4), inb), S.lerp(0.25, 0.08, inb) + S.seg(t, 2.0, 2.6) * 0.25 * inb, S.lerp(0.55, 0.15 + Math.sin(a) * 0.05, inb)]);
        S.go(S.bowl, [0, 0, 0.15], [0, S.seg(t, 3.8, 5.2) * 1.2, 0]);
      },
    },
  };
  function makeFroth(T) { return texFroth(T); }

  // ---------------- Gongfu cha (gaiwan) ----------------
  SCENES.gongfu = {
    build(S, ctx) {
      const { B, actor } = S;
      S.tray = actor(B.tray(), 0, 0, 0, 0);
      const top = 0.075;
      S.kettle = actor(B.kettle("iron"), -1.95, 0, -0.55, 0.6);
      const gw = B.gaiwan(); S.gwG = actor(gw, -0.45, top, -0.2, 0); S.gw = gw.userData.bowl; S.gw.userData.c0 = LIQ.water; S.gw.userData.c1 = liquor(ctx);
      S.gwG.userData.tipL = new S.T.Vector3(0.31, 0.335, 0);
      S.lid(S.gw, "gwLid", [-1.0, 0.11, -0.42]);
      S.pit = actor(B.pitcher(), 0.55, top, -0.3, 0); S.pit.userData.c0 = LIQ.water; S.pit.userData.c1 = liquor(ctx);
      S.cups = [-0.55, 0, 0.55].map((x, i) => { const c = actor(B.cupSmall("g" + i), x, top, 0.42, 0); c.userData.c0 = LIQ.water; c.userData.c1 = liquor(ctx); return c; });
      S.dish = actor(B.dish(C.celadon), 1.65, 0, 0.55, 0.3);
      S.hg = actor(B.hourglass(), 1.75, 0, -0.45, 0.2); S.hg.userData.home.s = 0;
      S.leaves(S.gw, "lv", 34, { kind: kindOf(ctx), size: ctx.rolled ? 0.05 : 0.06, from: 0.75, round: ctx.rolled });
      S.leaves(S.dish, "dl", 18, { kind: kindOf(ctx), size: ctx.rolled ? 0.05 : 0.06, from: 0.06, seed: 6, round: ctx.rolled });
      S.steam(S.kettle, "kst", { off: [0.82, 0.5, 0], h: 0.5, w: 0.12 });
      S.steam(S.gw, "gst", { off: [0, 0.36, 0], h: 0.5, w: 0.12 });
      S.steam(S.pit, "pst", { off: [0, 0.4, 0], h: 0.5, w: 0.1 });
      S.trayPt = [0.0, 0.1, 0.05];
    },
    base(S) { S.cam([0, 2.8, 4.9], [0, 0.3, 0.05], 30); S.set("dl", ["warm", "leaf", null].includes(S.step) ? 1 : 0); S.set("kst", 0.6); },
    dur: { warm: 12.2, leaf: 5.5, rinse: 6.5, brew: 6.5, decant: 6, cups: 7, again: 8.2 },
    steps: {
      warm(S, t) {
        S.cam([-0.3, 2.8, 4.9], [-0.2, 0.5, 0.0], 30);
        S.set("gwLid", t < 4.9 ? 1 : 0);
        S.reach(S.kettle, S.gw, S.seg(t, 0.3, 1.0) - S.seg(t, 2.0, 2.7), -0.75, { lift: 0.3 });
        const g = S.seg(t, 2.8, 3.4) - S.seg(t, 4.4, 5.0);
        S.reach(S.gwG, S.pit, g, -1.5, { lift: 0.15, arc: 0.2 });
        S.pour(1, S.gw, S.pit, S.seg(t, 3.3, 3.5) - S.seg(t, 4.2, 4.4));
        S.set("gaiwan", 0.75 * S.seg(t, 1.0, 2.0) * (1 - S.seg(t, 3.3, 4.3)));
        // the pitcher warms each cup in turn...
        const r = S.pourRow(S.pit, S.cups, t, 5.0, 1.3, -1.5, { lift: 0.24, arc: 0.15 });
        S.pour(0, t < 4.8 ? S.kettle : S.pit, t < 4.8 ? S.gw : S.cups[Math.max(0, r.i)], t < 4.8 ? S.v.stream0 : r.s);
        S.set("pitcher", 0.6 * S.seg(t, 3.4, 4.3) * (1 - 0.33 * (r.fill[0] + r.fill[1] + r.fill[2])));
        S.set("gst", S.seg(t, 1, 2) * (1 - S.seg(t, 3.5, 4.5)));
        // ...and each cup is emptied over the tray
        [0, 1, 2].forEach((i) => {
          const a = 9.7 + i * 0.75, c = S.cups[i], to = [c.position.x * 0 + c.userData.home.p[0], 0.1, 0.66];
          S.reach(c, to, S.seg(t, a, a + 0.3) - S.seg(t, a + 0.55, a + 0.8), -1.9, { lift: 0.06, arc: 0.1, yaw: -Math.PI / 2 });
          if (t > a && t < a + 0.8) S.pour(1, c, to, S.seg(t, a + 0.25, a + 0.32) - S.seg(t, a + 0.45, a + 0.55));
          S.set("g" + i, 0.8 * r.fill[i] * (1 - S.seg(t, a + 0.3, a + 0.55)));
        });
      },
      leaf(S, t) {
        S.cam([0.4, 2.4, 3.8], [0.2, 0.3, 0.1], 30);
        S.set("gwLid", 1);
        S.reach(S.dish, S.gw, S.seg(t, 0.3, 1.5) - S.seg(t, 3.8, 5), -1.0, { lift: 0.28, yaw: Math.PI, tk: S.seg(t, 1.4, 2.2) * (1 - S.seg(t, 3.2, 3.8)) });
        S.set("dl", 1 - S.seg(t, 1.8, 2.2)); S.set("lv", S.seg(t, 1.9, 3.3));
      },
      rinse(S, t) {
        S.cam([-0.5, 2.7, 4.7], [-0.3, 0.5, 0.0], 30);
        // lid off to pour, then back on and held ajar, so the water goes and the leaves stay
        S.set("lv", 1); S.set("gwLid", t < 2.5 ? 1 : 0); S.set("gwLidAjar", t > 2.5 ? 1 : 0);
        S.reach(S.kettle, S.gw, S.seg(t, 0.3, 1.0) - S.seg(t, 2.0, 2.7), -0.75, { lift: 0.3, arc: 0.45 });
        S.pour(0, S.kettle, S.gw, S.seg(t, 0.9, 1.1) - S.seg(t, 1.9, 2.1));
        const g = S.seg(t, 2.8, 3.3) - S.seg(t, 4.4, 5.0);
        S.reach(S.gwG, [-0.2, 0.08, 0.35], g, -1.6, { lift: 0.18, arc: 0.15, yaw: -Math.PI / 2 });
        S.pour(1, S.gw, [-0.2, 0.08, 0.35], S.seg(t, 3.0, 3.2) - S.seg(t, 4.2, 4.4), 0xd8c27a);
        S.set("gaiwan", 0.75 * S.seg(t, 1.0, 2.0) * (1 - S.seg(t, 3.1, 4.3))); S.set("lvOpen", 0.15 * S.seg(t, 1, 3));
      },
      brew(S, t) {
        S.cam([-0.4, 2.6, 4.6], [-0.3, 0.5, -0.1], 30);
        S.set("lv", 1); S.set("lvOpen", 0.15 + 0.35 * S.seg(t, 2.5, 6));
        S.set("gwLid", t < 2.5 ? 1 : 0);
        S.reach(S.kettle, S.gw, S.seg(t, 0.3, 1.0) - S.seg(t, 2.0, 2.7), -0.75, { lift: 0.3 });
        S.pour(0, S.kettle, S.gw, S.seg(t, 0.9, 1.1) - S.seg(t, 1.9, 2.1));
        S.set("gaiwan", 0.78 * S.seg(t, 1.0, 2.0)); S.set("gaiwanC", S.seg(t, 1.2, 6)); S.set("gst", S.seg(t, 1.5, 3) * 0.7);
        S.go(S.hg, null, null, S.seg(t, 2.6, 3)); S.set("sand", S.seg(t, 3, 6.2) * 0.98);
      },
      decant(S, t, ctx) {
        S.cam([0.2, 2.4, 3.9], [0.1, 0.35, -0.2], 30);
        S.set("lv", 1); S.set("lvOpen", 0.5); S.set("gaiwanC", 1);
        S.set("gwLidAjar", 1);
        const g = S.seg(t, 0.3, 1.0) - S.seg(t, 4.6, 5.4);
        S.reach(S.gwG, S.pit, g, -1.65, { lift: 0.16, arc: 0.2 });
        if (g > 0.99) S.gwG.userData.tr[2] -= Math.sin(t * 9) * 0.05 * S.seg(t, 3.6, 4) * (1 - S.seg(t, 4.2, 4.5));
        S.pour(1, S.gw, S.pit, S.seg(t, 0.9, 1.1) - S.seg(t, 3.4, 3.6), liquor(ctx));
        S.drip(S.gw, S.seg(t, 3.5, 3.7) - S.seg(t, 4.4, 4.6), liquor(ctx));
        S.set("gaiwan", 0.78 * (1 - S.seg(t, 1.0, 3.5))); S.set("pitcher", 0.62 * S.seg(t, 1.0, 3.6)); S.set("pitcherC", 1); S.set("pst", S.seg(t, 2, 3) * 0.6);
      },
      cups(S, t, ctx) {
        S.cam([0, 2.3, 3.6], [0, 0.25, 0.25], 30);
        S.set("lv", 1); S.set("lvOpen", 0.5); S.set("pitcherC", 1);
        const r = S.pourRow(S.pit, S.cups, t, 0.2, 1.8, -1.45, { lift: 0.24, arc: 0.15 });
        S.pour(0, S.pit, S.cups[Math.max(0, r.i)], r.s, liquor(ctx));
        [0, 1, 2].forEach((j) => { S.set("g" + j, 0.8 * r.fill[j]); S.set("g" + j + "C", 1); });
        S.set("pitcher", 0.62 * (1 - (r.fill[0] + r.fill[1] + r.fill[2]) / 3));
      },
      again(S, t, ctx) {
        S.cam([-0.3, 2.7, 4.8], [-0.2, 0.5, 0.0], 30);
        S.set("lv", 1); S.set("lvOpen", 0.5 + 0.5 * S.seg(t, 1, 7)); S.set("gaiwanC", S.seg(t, 2, 4.4));
        [0, 1, 2].forEach((j) => { S.set("g" + j, 0.8 * (1 - S.seg(t, 0, 0.8))); S.set("g" + j + "C", 1); });
        S.reach(S.kettle, S.gw, S.seg(t, 0.3, 1.0) - S.seg(t, 2.0, 2.7), -0.75, { lift: 0.3 });
        S.pour(0, S.kettle, S.gw, S.seg(t, 0.9, 1.1) - S.seg(t, 1.9, 2.1));
        S.set("gwLid", t > 0.1 && t < 2.5 ? 1 : 0); S.set("gwLidAjar", t > 4.6 ? 1 : 0);
        S.go(S.hg, null, null, S.seg(t, 2.2, 2.6) * (1 - S.seg(t, 4.6, 5))); S.set("sand", S.seg(t, 2.6, 4.5) * 0.98);
        S.reach(S.gwG, S.pit, S.seg(t, 4.8, 5.4) - S.seg(t, 7.2, 7.9), -1.65, { lift: 0.16, arc: 0.2 });
        S.pour(1, S.gw, S.pit, S.seg(t, 5.3, 5.5) - S.seg(t, 7.0, 7.2), liquor(ctx));
        S.set("gaiwan", 0.78 * S.seg(t, 1.0, 2.0) * (1 - S.seg(t, 5.4, 7.1))); S.set("pitcher", 0.62 * S.seg(t, 5.4, 7.2)); S.set("pitcherC", 1);
      },
    },
  };

  // ---------------- Chinese green tea in a glass ----------------
  SCENES.glass = {
    build(S, ctx) {
      const { B, actor } = S;
      S.kettle = actor(B.kettle("cream"), -1.45, 0, -0.45, 0.55);
      S.gl = actor(B.glassTall(), 0, 0, 0.1, 0.3); S.gl.userData.c0 = LIQ.water; S.gl.userData.c1 = liquor(ctx);
      S.dish = actor(B.dish(C.celadon), 1.1, 0, 0.45, 0.3);
      S.leaves(S.gl, "lv", 30, { kind: kindOf(ctx), size: 0.075, from: 1.25 });
      S.leaves(S.dish, "dl", 18, { kind: kindOf(ctx), size: 0.07, from: 0.06, seed: 8 });
      S.steam(S.kettle, "kst", { off: [0.9, 0.66, 0], h: 0.5, w: 0.12 });
      S.steam(S.gl, "gst", { off: [0, 0.95, 0], h: 0.5, w: 0.13 });
    },
    base(S, ctx) { S.cam([0, 2.3, 4.6], [0, 0.55, 0], 30); S.set("dl", ["water", "first", "leaf", null].includes(S.step) ? 1 : 0); },
    dur: { water: 5, first: 5.5, leaf: 6, top: 5.5, watch: 9, drink: 5 },
    steps: {
      water(S, t) {
        S.cam([-0.9, 1.9, 3.6], [-1.0, 0.5, -0.3], 30);
        S.set("kst", 1 - 0.5 * S.seg(t, 1.5, 4.5));
      },
      first(S, t, ctx) {
        S.cam([-0.3, 2.2, 4.0], [-0.2, 0.6, 0], 30); S.set("kst", 0.5);
        const lvl = ctx.top ? 0.75 : 0.3;
        S.reach(S.kettle, S.gl, S.seg(t, 0.3, 1.1) - S.seg(t, 3.8, 4.6), -0.72, { lift: 0.3 });
        S.pour(0, S.kettle, S.gl, S.seg(t, 1.0, 1.2) - S.seg(t, 3.6, 3.8));
        S.set("glass", lvl * S.seg(t, 1.1, 3.7)); S.set("gst", S.seg(t, 1.5, 3) * 0.7);
      },
      leaf(S, t, ctx) {
        S.cam([0.5, 2.2, 3.8], [0.3, 0.6, 0.1], 30);
        const lvl = ctx.top ? 0.75 : 0.3; S.set("glass", lvl); S.set("gst", 0.6);
        S.reach(S.dish, S.gl, S.seg(t, 0.3, 1.4) - S.seg(t, 3.4, 4.4), -1.1, { lift: 0.25, yaw: Math.PI, tk: S.seg(t, 1.3, 2.0) * (1 - S.seg(t, 2.8, 3.4)) });
        S.set("dl", 1 - S.seg(t, 1.6, 2.0)); S.set("lv", S.seg(t, 1.7, 3.2));
        if (ctx.top) S.set("lvDance", S.seg(t, 3, 5.5) * 0.5);
        else { const sw = S.seg(t, 3.8, 4.3) * (1 - S.seg(t, 5.4, 5.9)); S.go(S.gl, [Math.sin(t * 7) * 0.03 * sw, 0, 0.1 + Math.cos(t * 7) * 0.03 * sw], [Math.cos(t * 7) * 0.06 * sw, 0, Math.sin(t * 7) * 0.06 * sw]); S.set("lvOpen", 0.15 * S.seg(t, 3.5, 5.5)); }
      },
      top(S, t) {
        S.cam([-0.3, 2.2, 4.0], [-0.2, 0.6, 0], 30);
        S.set("lv", 1); S.set("lvOpen", 0.15 + 0.2 * S.seg(t, 1, 5)); S.set("lvDance", S.seg(t, 1.5, 4) * 0.6);
        S.reach(S.kettle, S.gl, S.seg(t, 0.3, 1.1) - S.seg(t, 3.8, 4.6), -0.72, { lift: 0.3 });
        S.pour(0, S.kettle, S.gl, S.seg(t, 1.0, 1.2) - S.seg(t, 3.6, 3.8));
        S.set("glass", 0.3 + 0.45 * S.seg(t, 1.1, 3.7)); S.set("glassC", 0.15 * S.seg(t, 1, 4)); S.set("gst", 0.7);
      },
      watch(S, t) {
        const a = t * 0.25;
        S.cam([Math.sin(a) * 2.4, 1.6, Math.cos(a) * 2.4 + 0.1], [0, 0.55, 0.1], 30);
        S.set("lv", 1); S.set("glass", 0.75); S.set("glassC", S.lerp(0.15, 1, S.seg(t, 0.5, 8)));
        S.set("lvOpen", S.lerp(0.35, 1, S.seg(t, 0.5, 7))); S.set("lvDance", 1 - 0.6 * S.seg(t, 4, 9)); S.set("gst", 0.6);
      },
      drink(S, t) {
        S.cam([0.4, 1.7, 3.0], [0, 0.7, 0.3], 30);
        S.set("lv", 1); S.set("lvOpen", 1); S.set("lvDance", 0.35); S.set("glassC", 1); S.set("gst", 0.5);
        const u = S.seg(t, 0.5, 1.6) - S.seg(t, 3.4, 4.4);
        S.go(S.gl, [0, 0.35 * u, 0.1 + 0.6 * u], [-0.35 * u, 0, 0]);
        S.set("glass", 0.75 - 0.3 * S.seg(t, 1.4, 3.4));
      },
    },
  };

  // ---------------- Maghrebi mint tea ----------------
  SCENES.mint = {
    build(S, ctx) {
      const { B, actor } = S;
      S.kettle = actor(B.kettle("iron"), -1.8, 0, -0.6, 0.6);
      S.pot = actor(B.moroccanPot(), -0.1, 0, -0.35, 0.5); S.pot.userData.c0 = LIQ.water; S.pot.userData.c1 = LIQ.mint;
      S.lid(S.pot, "mLid", [0.6, 0.01, -0.9]);
      S.gls = [-0.7, 0.05, 0.8].map((x, i) => { const g = actor(B.mGlass("m" + i, [C.vermilion, 0x2e6b62, C.gold][i]), x, 0, 0.7 - Math.abs(x) * 0.12, 0.16); g.userData.c0 = LIQ.mint; g.userData.c1 = LIQ.mint; return g; });
      S.mintB = actor(B.mint(), 1.35, 0, 0.0, 0.16);
      S.sugar = actor(B.sugar(), 1.35, 0, 0.55, 0.14);
      S.dish = actor(B.dish(C.cream), 1.5, 0, -0.65, 0.3);
      S.waste = actor(B.kensui(), -1.45, 0, 0.62, 0.28);
      S.hg = actor(B.hourglass(), 1.8, 0, 0.75, 0.2); S.hg.userData.home.s = 0;
      S.leaves(S.pot, "lv", 34, { kind: "oolong", size: 0.04, from: 1.0, round: true });
      S.leaves(S.dish, "dl", 20, { kind: "oolong", size: 0.04, from: 0.06, round: true, seed: 12 });
      S.steam(S.kettle, "kst", { off: [0.82, 0.5, 0], h: 0.5, w: 0.12 });
      S.steam(S.pot, "pst", { off: [1.0, 0.75, 0], h: 0.4, w: 0.1 });
      S.gls.forEach((g, i) => S.steam(g, "gs" + i, { off: [0, 0.42, 0], h: 0.4, w: 0.08 }));
      // poured from high, each glass gets a pale foam on top of the amber tea
      S.gls.forEach((g) => { g.userData.foam = 0xf1e6bf; });
    },
    base(S) {
      S.cam([0, 2.6, 5.0], [0, 0.45, 0.1], 30); S.set("dl", ["rinse", null].includes(S.step) ? 1 : 0); S.set("kst", 0.7);
      // once the mint and sugar are in the pot, they stay gone
      if (["boil", "high", "three"].includes(S.step)) { S.go(S.mintB, null, null, 0.0001); S.go(S.sugar, null, null, 0.0001); }
    },
    dur: { rinse: 8.8, mint: 6, boil: 6.5, high: 9, three: 6 },
    steps: {
      rinse(S, t) {
        S.cam([-0.2, 2.6, 4.5], [0, 0.5, 0.0], 30);
        S.set("mLid", t < 5.1 ? 1 : 0);
        S.reach(S.dish, S.pot, S.seg(t, 0.2, 1.1) - S.seg(t, 2.4, 3.2), -1.0, { lift: 0.25, yaw: Math.PI, tk: S.seg(t, 1.0, 1.6) * (1 - S.seg(t, 2.0, 2.4)) });
        S.set("dl", 1 - S.seg(t, 1.3, 1.6)); S.set("lv", S.seg(t, 1.4, 2.6));
        S.reach(S.kettle, S.pot, S.seg(t, 2.9, 3.5) - S.seg(t, 4.4, 5.0), -0.75, { lift: 0.3 });
        S.pour(0, S.kettle, S.pot, S.seg(t, 3.4, 3.6) - S.seg(t, 4.2, 4.4));
        // lid on, and the rinse water poured away from the spout, leaving the leaves in the pot
        S.reach(S.pot, S.waste, S.seg(t, 5.6, 6.3) - S.seg(t, 7.6, 8.3), -0.9, { lift: 0.25 });
        S.pour(1, S.pot, S.waste, S.seg(t, 6.2, 6.4) - S.seg(t, 7.3, 7.5), 0xd9cf9a);
        S.set("mpot", 0.25 * S.seg(t, 3.5, 4.4) * (1 - S.seg(t, 6.3, 7.4))); S.set("waste", 0.3 * S.seg(t, 6.4, 7.4));
      },
      mint(S, t) {
        S.cam([0.6, 2.5, 4.2], [0.4, 0.5, -0.1], 30);
        S.set("lv", 1); S.set("mLid", 1);
        // lifted up and over (clear of the spout), then pushed down into the pot
        S.go(S.mintB, S.path(t, [[0.3, 1.35, 0, 0], [0.9, 1.35, 1.25, 0], [1.6, -0.1, 1.3, -0.35], [2.4, -0.1, 0.75, -0.35]]), [Math.PI * S.seg(t, 0.6, 1.6), 0, 0], 1 - S.seg(t, 1.9, 2.4));
        S.go(S.sugar, S.path(t, [[2.8, 1.35, 0, 0.55], [3.3, 1.35, 1.2, 0.55], [4.0, -0.1, 1.2, -0.35], [4.7, -0.1, 0.72, -0.35]]), null, 1 - S.seg(t, 4.3, 4.7));
      },
      boil(S, t) {
        S.cam([-0.6, 2.4, 4.4], [-0.4, 0.45, -0.2], 30);
        S.set("lv", 1); S.set("kst", 1);
        S.reach(S.kettle, S.pot, S.seg(t, 0.3, 1.0) - S.seg(t, 3.4, 4.0), -0.75, { lift: 0.3 });
        S.pour(0, S.kettle, S.pot, S.seg(t, 0.9, 1.1) - S.seg(t, 3.2, 3.4));
        S.set("mpot", 0.8 * S.seg(t, 1.0, 3.3)); S.set("mpotC", S.seg(t, 2, 6)); S.set("pst", S.seg(t, 3, 4) * 0.7);
        S.set("mLid", t < 3.8 ? 1 : 0);
        S.go(S.hg, null, null, S.seg(t, 3.8, 4.2)); S.set("sand", S.seg(t, 4.2, 6.4) * 0.98);
      },
      high(S, t) {
        S.cam([0.2, 2.4, 5.2], [0, 0.9, 0.3], 30);
        S.set("lv", 1); S.set("mpotC", 1);
        const k = [0, 1, 2].map((i) => S.seg(t, 0.3 + i * 2.8, 1.1 + i * 2.8) - S.seg(t, 2.6 + i * 2.8, 3.1 + i * 2.8));
        const i = k.findIndex((x) => x > 0.01);
        if (i >= 0) S.reach(S.pot, S.gls[i], k[i], -0.95, { lift: 0.25 + 1.05 * k[i], arc: 0.2 });
        S.pour(0, S.pot, S.gls[Math.max(0, i)], i < 0 ? 0 : S.clamp((k[i] - 0.94) * 16), LIQ.mint);
        [0, 1, 2].forEach((j) => { S.set("m" + j, 0.75 * S.seg(t, 1.1 + j * 2.8, 2.6 + j * 2.8)); S.set("m" + j + "F", S.seg(t, 1.6 + j * 2.8, 3 + j * 2.8)); S.set("gs" + j, 0.6 * S.seg(t, 2 + j * 2.8, 3 + j * 2.8)); });
        S.set("mpot", 0.8 - 0.55 * S.seg(t, 1.1, 8.2));
      },
      three(S, t) {
        const a = t * 0.3;
        S.cam([Math.sin(a) * 1.2, 2.1, 4.0], [0, 0.35, 0.4], 30);
        S.set("lv", 1); S.set("mpotC", 1); S.set("mpot", 0.25);
        [0, 1, 2].forEach((j) => { S.set("m" + j, 0.75); S.set("m" + j + "F", 1); S.set("gs" + j, 0.6); });
      },
    },
  };

  window.TeaStage = { mount, load: loadThree, scenes: Object.keys(SCENES) };
})();
