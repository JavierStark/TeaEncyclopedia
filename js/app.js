(function () {
  "use strict";

  const { SOURCES, T, GUIDE } = window.TEA_DATA;
  const CAT = window.TEA_CATALOG || { aliases: {}, entries: [] };

  // Curated teas (js/teas.js) plus the wider list (js/catalog.js). A catalogue entry has no curated
  // figures, so it takes the guideline for its kind of tea, and all three values are flagged as general.
  const curatedIds = new Set(T.map((t) => t.id));
  const curated = T.map((t) => Object.assign({}, t, { names: (CAT.aliases || {})[t.id] || [] }));
  const listed = (CAT.entries || []).map((e) => {
    const g = GUIDE[e.guide] || GUIDE.black;
    const place = e.place;
    return {
      id: curatedIds.has(e.id) ? "x-" + e.id : e.id,
      name: e.name, names: e.aka || [], type: e.type, blend: e.kind === "blend", listed: true, guide: g,
      country: place ? place.country : "", region: place ? place.region : "",
      origin: place ? [{ name: place.region, lat: place.lat, lng: place.lng }] : [],
      brew: g.brew, src: Object.assign({ origin: [] }, g.src), general: ["qty", "temp", "time"], ing: e.ing,
    };
  });
  const TEAS = curated.concat(listed).sort((a, b) => (a.blend ? 1 : 0) - (b.blend ? 1 : 0) || a.name.localeCompare(b.name));
  const BY_ID = Object.fromEntries(TEAS.map((t) => [t.id, t]));
  TEAS.forEach((t, i) => { t.no = String(i + 1).padStart(3, "0"); });

  const TYPES = {
    green: "Green", white: "White", yellow: "Yellow", oolong: "Oolong",
    black: "Black", dark: "Dark / Pu-erh", herbal: "Herbal",
  };
  const KIND_LABEL = { official: "Official", producer: "Producer", industry: "Industry body", reference: "Reference" };
  const FIELD_LABEL = { qty: "quantity", temp: "temperature", time: "time", origin: "origin" };

  // ---------- Persistent storage (local to this device) ----------
  const LS_PREFS = "teaenc.prefs.v1";
  const LS_FAVS = "teaenc.favs.v1";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  };
  const prefs = Object.assign({ qty: "g", temp: "C", cup: "source" }, store.get(LS_PREFS, {}));
  let favs = store.get(LS_FAVS, []).filter((id) => BY_ID[id]);
  const savePrefs = () => store.set(LS_PREFS, prefs);
  const isFav = (id) => favs.includes(id);
  function toggleFav(id) {
    favs = isFav(id) ? favs.filter((x) => x !== id) : [...favs, id];
    store.set(LS_FAVS, favs);
    toast(isFav(id) ? "Saved to quick access" : "Removed from quick access");
  }

  // ---------- Formatting ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  function cupMl(tea) {
    return prefs.cup === "source" ? tea.brew.ml : Number(prefs.cup);
  }
  function frac(x) {
    const q = Math.round(x * 4) / 4;
    const whole = Math.floor(q), rest = q - whole;
    const f = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" }[rest];
    if (whole === 0) return f || "¼";
    return `${whole}${f}`;
  }
  function qtyParts(tea) {
    const b = tea.brew, ml = cupMl(tea);
    const g = (b.g * ml) / b.ml;
    if (prefs.qty === "tsp") {
      const tsp = g / (b.gTsp || 2.5);
      return { val: frac(tsp), unit: tsp > 1.125 ? "tsp" : "tsp", sub: `≈ ${fmtG(g)} g · ${ml} ml` };
    }
    return { val: fmtG(g), unit: "g", sub: `per ${ml} ml` };
  }
  function fmtG(g) {
    if (g < 3) return (Math.round(g * 10) / 10).toString();
    return (Math.round(g * 2) / 2).toString();
  }
  const toF = (c) => Math.round((c * 9) / 5 + 32);
  function tempParts(tea) {
    const [a, b] = tea.brew.t;
    const conv = (c) => (prefs.temp === "F" ? toF(c) : c);
    const u = prefs.temp === "F" ? "°F" : "°C";
    const val = a === b ? `${conv(a)}` : `${conv(a)}–${conv(b)}`;
    const sub = a >= 100 ? "boiling" : a >= 95 ? "just off the boil" : b <= 60 ? "cool water" : "";
    return { val, unit: u, sub };
  }
  function fmtSec(s) {
    if (s < 90) return { n: `${s}`, u: "s" };
    const m = s / 60;
    const whole = Math.floor(m), rest = Math.round((m - whole) * 4) / 4;
    const f = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾", 1: "" }[rest];
    return { n: `${rest === 1 ? whole + 1 : whole}${f}`, u: "min" };
  }
  function timeParts(tea) {
    const b = tea.brew;
    if (!b.s) return { val: "Whisk", unit: "", sub: "not steeped" };
    if (b.sLabel) {
      const m = b.sLabel.match(/^(.*?)(\d+)\s*(min|s)$/);
      if (m) return { val: m[2], unit: m[3], sub: m[1].trim() };
    }
    const [a, c] = b.s;
    if (a === c) { const x = fmtSec(a); return { val: x.n, unit: x.u, sub: "" }; }
    const x = fmtSec(a), y = fmtSec(c);
    if (x.u === y.u) return { val: `${x.n}–${y.n}`, unit: x.u, sub: "" };
    return { val: `${x.n}${x.u}–${y.n}`, unit: y.u, sub: "" };
  }
  const shortLine = (tea) => {
    const q = qtyParts(tea), t = tempParts(tea), s = timeParts(tea);
    return { q: `${q.val} ${q.unit}`, t: `${t.val}${t.unit}`, s: `${s.val}${s.unit ? " " + s.unit : ""}` };
  };

  // ---------- Icons ----------
  const ICON = {
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>',
    leaf: '<svg viewBox="0 0 24 24"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/></svg>',
    temp: '<svg viewBox="0 0 24 24"><path d="M10 4a2 2 0 014 0v9a4 4 0 11-4 0z"/></svg>',
    time: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  };

  // ---------- App state ----------
  const app = document.getElementById("app");
  const PAGE = 60;
  const ui = { q: "", type: "all", view: "list", scroll: 0, limit: PAGE };
  let maps = [];
  let timer = null;

  function destroyMaps() { maps.forEach((m) => m.remove()); maps = []; }
  function stopTimer() { if (timer) { clearInterval(timer.int); timer = null; } }

  // ---------- Router ----------
  function route() {
    destroyMaps(); stopTimer();
    const h = location.hash.replace(/^#\/?/, "");
    const [page, id] = h.split("/");
    if (page === "tea" && BY_ID[decodeURIComponent(id)]) {
      renderDetail(BY_ID[decodeURIComponent(id)]);
      window.scrollTo(0, 0);
    } else {
      renderHome();
      window.scrollTo(0, ui.scroll);
    }
  }
  window.addEventListener("hashchange", route);

  // ---------- Home ----------
  // Extra search terms so Spanish type names work too (e.g. "té rojo", "verde")
  const TYPE_TERMS = {
    green: "té verde", white: "té blanco", yellow: "té amarillo", oolong: "té azul semi-oxidised semifermentado",
    black: "té negro red tea hong cha", dark: "té rojo pu-erh puerh heicha fermented", herbal: "infusion tisana",
  };
  const HAY = new Map(TEAS.map((tea) => [tea.id, norm([tea.name, ...(tea.aka || []), ...(tea.names || []), TYPES[tea.type],
    TYPE_TERMS[tea.type], tea.type, tea.country, tea.region, ...(tea.origin || []).map((o) => o.name), tea.season,
    tea.blend ? "blend flavoured flavored aromatizado mezcla" : "", tea.ing ? tea.ing.text : ""].join(" "))]));
  const matches = (tea, tokens) => { const hay = HAY.get(tea.id); return tokens.every((t) => hay.includes(t)); };
  function inChip(t) {
    if (ui.type === "all") return true;
    if (ui.type === "saved") return isFav(t.id);
    if (ui.type === "blend") return t.blend;
    return t.type === ui.type;
  }
  function filtered() {
    const tokens = norm(ui.q).split(/\s+/).filter(Boolean);
    return TEAS.filter((t) => inChip(t) && matches(t, tokens));
  }

  function renderHome() {
    const typesPresent = Object.keys(TYPES).filter((k) => TEAS.some((t) => t.type === k));
    app.innerHTML = `
      <div class="search-wrap">
        <label class="search">
          ${ICON.search}
          <input id="q" type="search" inputmode="search" autocomplete="off" enterkeyhint="search"
            placeholder="Search tea, type, country, region…" value="${esc(ui.q)}" aria-label="Search teas">
          <button class="clear" id="clearQ" aria-label="Clear search" ${ui.q ? "" : "hidden"}>×</button>
        </label>
        <div class="chips" role="toolbar" aria-label="Filter by type">
          <button class="chip" data-type="all" aria-pressed="${ui.type === "all"}">All</button>
          <button class="chip" data-type="saved" aria-pressed="${ui.type === "saved"}"><span style="color:var(--star)">★</span> Saved</button>
          ${typesPresent.map((k) => `<button class="chip" data-type="${k}" aria-pressed="${ui.type === k}"><span class="dot ${k}"></span>${TYPES[k]}</button>`).join("")}
          <button class="chip" data-type="blend" aria-pressed="${ui.type === "blend"}">Flavoured blends</button>
        </div>
      </div>
      <section id="savedSec" aria-label="Quick access"></section>
      <div class="viewtoggle">
        <span id="count"></span>
        <button class="linkbtn" id="viewBtn">${ui.view === "map" ? "Show list" : "Show on world map"}</button>
      </div>
      <div id="results"></div>
      ${footer()}`;

    const q = app.querySelector("#q");
    q.addEventListener("input", () => { ui.q = q.value; ui.limit = PAGE; app.querySelector("#clearQ").hidden = !ui.q; renderResults(); });
    app.querySelector("#clearQ").addEventListener("click", (e) => { e.preventDefault(); ui.q = ""; ui.limit = PAGE; q.value = ""; e.currentTarget.hidden = true; renderResults(); q.focus(); });
    app.querySelectorAll(".chip").forEach((c) => c.addEventListener("click", () => {
      ui.type = c.dataset.type; ui.limit = PAGE;
      app.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", x === c));
      renderResults();
    }));
    app.querySelector("#viewBtn").addEventListener("click", (e) => {
      ui.view = ui.view === "map" ? "list" : "map";
      e.currentTarget.textContent = ui.view === "map" ? "Show list" : "Show on world map";
      renderResults();
    });
    renderSaved();
    renderResults();
  }

  function renderSaved() {
    const sec = app.querySelector("#savedSec");
    if (!sec) return;
    const list = favs.map((id) => BY_ID[id]).filter(Boolean);
    sec.innerHTML = `
      <h2 class="section-title"><span style="color:var(--star)">★</span> Quick access <span class="count">${list.length ? list.length + " saved on this device" : ""}</span></h2>
      ${list.length
        ? `<div class="saved">${list.map((t) => { const s = shortLine(t); return `
            <a class="saved-card" href="#/tea/${t.id}">
              <div class="n">${esc(t.name)}</div>
              <div class="k">${esc(s.q)} · ${esc(s.t)} · ${esc(s.s)}</div>
            </a>`; }).join("")}</div>`
        : `<p class="saved-empty">Tap ☆ on any tea to keep it here for quick access. Your list is saved on this device.</p>`}`;
  }

  function renderResults() {
    destroyMaps();
    const res = filtered();
    const box = app.querySelector("#results");
    app.querySelector("#count").textContent = `${res.length} ${res.length === 1 ? "tea" : "teas"}`;
    if (!res.length) {
      box.innerHTML = `<p class="empty">${ui.type === "saved" && !favs.length ? "No saved teas yet. Tap ☆ on a tea to add it." : "No teas match your search."}</p>`;
      return;
    }
    if (ui.view === "map") { renderWorldMap(box, res); return; }
    const shown = res.slice(0, ui.limit);
    box.innerHTML = `<ul class="list">${shown.map(teaItem).join("")}</ul>
      ${res.length > shown.length ? `<button class="btn more" id="moreBtn">Show more (${res.length - shown.length} left)</button>` : ""}`;
    const more = box.querySelector("#moreBtn");
    if (more) more.addEventListener("click", () => { const y = window.scrollY; ui.limit += PAGE * 2; renderResults(); window.scrollTo(0, y); });
    box.querySelectorAll(".star").forEach((b) => b.addEventListener("click", () => {
      toggleFav(b.dataset.id);
      b.setAttribute("aria-pressed", isFav(b.dataset.id));
      b.setAttribute("aria-label", (isFav(b.dataset.id) ? "Remove " : "Save ") + BY_ID[b.dataset.id].name);
      renderSaved();
      if (ui.type === "saved") renderResults();
    }));
    box.querySelectorAll("a.main").forEach((a) => a.addEventListener("click", () => { ui.scroll = window.scrollY; }));
  }

  function teaItem(t) {
    const s = shortLine(t);
    const fav = isFav(t.id);
    return `
      <li class="tea">
        <a class="main" href="#/tea/${t.id}">
          <div class="no">No. ${t.no}</div>
          <div class="n">${esc(t.name)}</div>
          <div class="o"><span class="dot ${t.type}"></span>${esc(TYPES[t.type])}${t.blend ? ", flavoured" : ""}${t.country ? " · " + esc(t.country) : ""}</div>
          <div class="k" aria-label="Leaf ${esc(s.q)}, water ${esc(s.t)}, steep ${esc(s.s)}">
            <span>${esc(s.q)}</span><i>·</i><span>${esc(s.t)}</span><i>·</i><span>${esc(s.s)}</span>
          </div>
        </a>
        <button class="star" data-id="${t.id}" aria-pressed="${fav}" aria-label="${fav ? "Remove" : "Save"} ${esc(t.name)}">${ICON.star}</button>
      </li>`;
  }

  // ---------- Maps ----------
  const TYPE_COLOR = () => {
    const cs = getComputedStyle(document.documentElement);
    return Object.fromEntries(Object.keys(TYPES).map((k) => [k, cs.getPropertyValue(`--c-${k}`).trim()]));
  };
  function baseMap(el, opts) {
    if (!window.L) {
      el.innerHTML = `<p class="empty">Map unavailable offline.</p>`;
      return null;
    }
    const m = L.map(el, Object.assign({ scrollWheelZoom: false, worldCopyJump: true, attributionControl: true }, opts));
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    maps.push(m);
    return m;
  }
  function renderWorldMap(box, res) {
    box.innerHTML = `<div class="worldmap" id="wm"></div><p class="map-note">Markers show the approximate producing areas. Tap a marker to open the tea.</p>`;
    const m = baseMap(box.querySelector("#wm"), { zoomControl: true });
    if (!m) return;
    const col = TYPE_COLOR();
    const pts = [];
    res.filter((t) => !t.listed || !t.blend).forEach((t) => (t.origin || []).forEach((o) => {
      pts.push([o.lat, o.lng]);
      L.circleMarker([o.lat, o.lng], { radius: 7, color: "#fff", weight: 1.5, fillColor: col[t.type], fillOpacity: .95 })
        .bindPopup(`<a href="#/tea/${t.id}"><b>${esc(t.name)}</b></a><br>${esc(o.name)}`)
        .addTo(m);
    }));
    if (pts.length) m.fitBounds(pts, { padding: [24, 24], maxZoom: 6 });
    else m.setView([20, 60], 2);
  }

  // ---------- Detail ----------
  function sourceUsage(tea) {
    const order = [], used = {};
    const add = (id, what) => {
      if (!SOURCES[id]) return;
      if (!used[id]) { used[id] = new Set(); order.push(id); }
      if (what) used[id].add(what);
    };
    ["qty", "temp", "time", "origin"].forEach((f) => (tea.src[f] || []).forEach((id) => add(id, FIELD_LABEL[f])));
    (tea.alts || []).forEach((a) => add(a.src, "other values"));
    return order.map((id, i) => ({ id, n: i + 1, s: SOURCES[id], what: [...used[id]] }));
  }

  function renderDetail(tea) {
    const fav = isFav(tea.id);
    const usage = sourceUsage(tea);
    const num = Object.fromEntries(usage.map((u) => [u.id, u.n]));
    const refs = (ids) => (ids || []).map((id) => num[id]).filter(Boolean).map((n) => `<a href="#src-${n}" class="ref">[${n}]</a>`).join("");
    const gen = new Set(tea.general || []);

    app.innerHTML = `
      <a class="back" href="#/">${ICON.back} All teas</a>
      <div class="d-head">
        <div>
          <div class="no">No. ${tea.no}${tea.country ? " · " + esc(tea.country) : ""}</div>
          <h1>${esc(tea.name)}</h1>
          ${tea.aka && tea.aka.length ? `<p class="d-aka">${esc(tea.aka.join(" · "))}</p>` : ""}
          ${tea.listed ? `<p class="d-aka">${tea.blend ? "Flavoured blend · " : ""}Brewing values: general guideline for ${esc(tea.guide.label)}</p>` : ""}
        </div>
        <button class="star" id="favBtn" aria-pressed="${fav}" aria-label="${fav ? "Remove from" : "Save to"} quick access">${ICON.star}</button>
      </div>
      <div class="d-meta">
        <span><span class="dot ${tea.type}"></span><span class="typebadge">${esc(TYPES[tea.type])}${tea.blend ? " blend" : ""}</span></span>
        ${tea.alt ? `<span>Altitude ${esc(tea.alt)}</span>` : ""}
        ${tea.season ? `<span>${esc(tea.season)}</span>` : ""}
      </div>

      <div id="statsBox"></div>

      <div class="toolbar" aria-label="Units">
        <div class="seg" data-pref="qty"><button value="g" type="button">g</button><button value="tsp" type="button">tsp</button></div>
        <div class="seg" data-pref="temp"><button value="C" type="button">°C</button><button value="F" type="button">°F</button></div>
        <select class="cup" id="cupSel" aria-label="Cup size">
          <option value="source">Cup: as source (${tea.brew.ml} ml)</option>
          ${[150, 200, 250, 300, 350, 500].map((v) => `<option value="${v}">Cup: ${v} ml</option>`).join("")}
        </select>
      </div>

      ${tea.brew.s ? `
      <div class="timer" id="timer" role="timer" aria-live="polite">
        <span class="clock" id="clock"></span>
        <div class="ctrls">
          <button type="button" id="tMinus" aria-label="15 seconds less">−15s</button>
          <button type="button" id="tPlus" aria-label="15 seconds more">+15s</button>
          <button type="button" class="go" id="tGo">Start</button>
        </div>
      </div>` : ""}

      ${tea.brew.method ? `<div class="method"><b>Method.</b> ${esc(tea.brew.method)}</div>` : ""}
      ${tea.brew.inf ? `<div class="method"><b>Note.</b> ${esc(tea.brew.inf)}</div>` : ""}
      ${tea.listed
        ? `<p class="note-gen"><b>*</b> General guideline: this tea has no curated entry yet, so all three values are the sourced guideline for ${esc(tea.guide.label)}${tea.blend ? " (the base tea of this blend)" : ""}. Check the packet, and adjust to taste.</p>`
        : gen.size ? `<p class="note-gen"><b>*</b> General guideline: no tea-specific figure was found in producer or official sources, so the value comes from category-level guidance (for example, for all black teas). ${tea.note ? esc(tea.note) : ""}</p>` : ""}
      <p class="note-gen">Sources for the values above: quantity ${refs(tea.src.qty)} · temperature ${refs(tea.src.temp)} · time ${refs(tea.src.time)}</p>

      ${tea.ing ? `
      <section class="block">
        <h2>Ingredients</h2>
        <p>${esc(tea.ing.text)}</p>
        <p class="map-note">As listed on the blender's <a href="${esc(tea.ing.url)}" target="_blank" rel="noopener">product page</a>.</p>
      </section>` : ""}

      ${(tea.origin || []).length ? `
      <section class="block">
        <h2>Origin</h2>
        ${tea.region ? `<p>${esc(tea.region)}</p>` : ""}
        <div class="map" id="map"></div>
        <p class="map-note">${tea.listed
          ? "Approximate: the region named by the tea's name."
          : `Approximate location of the producing area${tea.origin.length > 1 ? "s" : ""}. Origin sources ${refs(tea.src.origin)}`}</p>
      </section>` : ""}

      ${tea.desc ? `
      <section class="block">
        <h2>About</h2>
        <p>${esc(tea.desc)}</p>
      </section>` : ""}

      ${(tea.names || []).length ? `
      <section class="block">
        <details class="names"><summary>Also sold as (${tea.names.length})</summary>
          <p>${esc(tea.names.join(" · "))}</p></details>
      </section>` : ""}

      ${tea.alts && tea.alts.length ? `
      <section class="block">
        <h2>What each source says</h2>
        <ul class="alts">${tea.alts.map((a) => `<li><span class="who">${esc(SOURCES[a.src].name)} <a href="#src-${num[a.src]}">[${num[a.src]}]</a></span>${esc(a.text)}</li>`).join("")}</ul>
      </section>` : ""}

      <section class="block">
        <h2>Sources</h2>
        <ol class="sources">${usage.map((u) => `
          <li id="src-${u.n}"><span class="kind ${u.s.kind}">${KIND_LABEL[u.s.kind]}</span>[${u.n}]
            <a href="${esc(u.s.url)}" target="_blank" rel="noopener">${esc(u.s.name)}</a>
            <span class="used">Used for: ${esc(u.what.join(", "))}</span></li>`).join("")}
        </ol>
      </section>
      ${footer()}`;

    const renderStats = () => {
      const q = qtyParts(tea), t = tempParts(tea), s = timeParts(tea);
      const star = (f) => (gen.has(f) ? '<span class="gen" title="General guideline">*</span>' : "");
      app.querySelector("#statsBox").innerHTML = `
        <div class="label-card">
        <div class="label-head">Brewing</div>
        <div class="stats">
          <div class="stat">${star("qty")}<div class="lbl">Leaf</div><div class="val">${esc(q.val)}<small> ${esc(q.unit)}</small></div><div class="sub">${esc(q.sub)}</div></div>
          <div class="stat">${star("temp")}<div class="lbl">Water</div><div class="val">${esc(t.val)}<small>${esc(t.unit)}</small></div><div class="sub">${esc(t.sub)}</div></div>
          <div class="stat">${star("time")}<div class="lbl">Steep</div><div class="val">${esc(s.val)}<small> ${esc(s.unit)}</small></div><div class="sub">${esc(s.sub)}</div></div>
        </div>
        ${tea.region ? `<div class="label-foot">${esc(tea.region)}</div>` : ""}
        </div>`;
    };
    renderStats();

    // unit toggles
    const syncSeg = () => {
      document.querySelectorAll(".seg[data-pref]").forEach((seg) => seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(prefs[seg.dataset.pref]) === b.value)));
      const sel = app.querySelector("#cupSel");
      if (sel) sel.value = [...sel.options].some((o) => o.value === String(prefs.cup)) ? String(prefs.cup) : "source";
    };
    app.querySelectorAll(".seg[data-pref] button").forEach((b) => b.addEventListener("click", () => {
      prefs[b.parentElement.dataset.pref] = b.value; savePrefs(); syncSeg(); renderStats();
    }));
    app.querySelector("#cupSel").addEventListener("change", (e) => { prefs.cup = e.target.value; savePrefs(); renderStats(); syncSeg(); });
    syncSeg();

    app.querySelector("#favBtn").addEventListener("click", (e) => {
      toggleFav(tea.id);
      e.currentTarget.setAttribute("aria-pressed", isFav(tea.id));
      e.currentTarget.setAttribute("aria-label", (isFav(tea.id) ? "Remove from" : "Save to") + " quick access");
    });

    if (tea.brew.s) setupTimer(tea);

    const m = (tea.origin || []).length ? baseMap(app.querySelector("#map"), { zoomControl: true }) : null;
    if (m) {
      const col = TYPE_COLOR();
      const pts = (tea.origin || []).map((o) => {
        L.circleMarker([o.lat, o.lng], { radius: 9, color: "#fff", weight: 2, fillColor: col[tea.type], fillOpacity: 1 })
          .bindTooltip(esc(o.name), { permanent: (tea.origin || []).length <= 3, direction: "top", offset: [0, -8] })
          .addTo(m);
        return [o.lat, o.lng];
      });
      if (pts.length > 1) m.fitBounds(pts, { padding: [40, 40], maxZoom: 7 });
      else if (pts.length) m.setView(pts[0], tea.listed ? 5 : 7);
    }
  }

  function setupTimer(tea) {
    const [a, b] = tea.brew.s;
    const base = tea.brew.sLabel ? b : a;
    timer = { total: base, left: base, int: null, running: false };
    const el = app.querySelector("#timer"), clock = app.querySelector("#clock"), go = app.querySelector("#tGo");
    const show = () => {
      const s = Math.max(0, timer.left);
      clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    };
    const stop = () => { clearInterval(timer.int); timer.running = false; go.textContent = timer.left <= 0 ? "Reset" : "Start"; };
    go.addEventListener("click", () => {
      if (timer.running) { stop(); go.textContent = "Resume"; return; }
      if (timer.left <= 0) { timer.left = timer.total; el.classList.remove("done"); show(); go.textContent = "Start"; return; }
      timer.running = true; go.textContent = "Pause";
      const end = Date.now() + timer.left * 1000;
      timer.int = setInterval(() => {
        timer.left = Math.round((end - Date.now()) / 1000);
        show();
        if (timer.left <= 0) { stop(); el.classList.add("done"); clock.textContent = "Ready"; ding(); }
      }, 250);
    });
    const adj = (d) => { if (timer.running) return; timer.total = Math.max(5, timer.total + d); timer.left = timer.total; el.classList.remove("done"); show(); go.textContent = "Start"; };
    app.querySelector("#tMinus").addEventListener("click", () => adj(-15));
    app.querySelector("#tPlus").addEventListener("click", () => adj(15));
    show();
  }
  function ding() {
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch { /* */ }
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.35].forEach((t) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.3);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.32);
      });
    } catch { /* */ }
  }

  // ---------- Footer ----------
  function footer() {
    return `
      <footer class="foot">
        <p><b>About the data.</b> Brewing values come from official and regional tea bodies, tea producers and industry associations wherever possible; every tea lists its sources, and values marked <b>*</b> are general guidance for the tea's category. Treat them as starting points and adjust to taste.</p>
        <p>Your saved teas and unit settings are stored only on this device.</p>
      </footer>`;
  }

  // ---------- Settings dialog ----------
  const dlg = document.getElementById("settings");
  function syncDialog() {
    dlg.querySelectorAll(".seg[data-pref]").forEach((seg) => seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(prefs[seg.dataset.pref]) === b.value)));
  }
  dlg.querySelectorAll(".seg[data-pref] button").forEach((b) => b.addEventListener("click", () => {
    prefs[b.parentElement.dataset.pref] = b.value; savePrefs(); syncDialog();
  }));
  document.getElementById("settingsBtn").addEventListener("click", () => { syncDialog(); dlg.showModal(); });
  dlg.addEventListener("close", () => { ui.scroll = window.scrollY; route(); });

  // ---------- Toast ----------
  let toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), 1600);
  }

  // ---------- Install as an app (PWA) ----------
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  const installRow = document.getElementById("installRow");
  const installBtn = document.getElementById("installBtn");
  const installHint = document.getElementById("installHint");
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let deferredInstall = null;
  if (!standalone && ios) {
    installRow.hidden = false; installBtn.hidden = true;
    installHint.textContent = "To install: tap Share, then “Add to Home Screen”.";
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); deferredInstall = e;
    installRow.hidden = false; installBtn.hidden = false;
    installHint.textContent = "Opens full screen and works offline.";
  });
  installBtn.addEventListener("click", async () => {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    await deferredInstall.userChoice.catch(() => {});
    deferredInstall = null; installRow.hidden = true;
  });
  window.addEventListener("appinstalled", () => { installRow.hidden = true; toast("Installed"); });

  route();
})();
