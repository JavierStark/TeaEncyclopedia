(function () {
  "use strict";

  const { SOURCES, T, GUIDE, GRADES, RE_DEFAULT } = window.TEA_DATA;
  const CAT = window.TEA_CATALOG || { aliases: {}, entries: [] };
  const TUT = window.TEA_TUTORIALS;

  // Curated teas (js/teas.js) plus the wider list (js/catalog.js). A catalogue entry has no curated
  // figures, so it takes the guideline for its kind of tea, and all three values are flagged as general.
  const curatedIds = new Set(T.map((t) => t.id));
  const curated = T.map((t) => Object.assign({}, t, { names: (CAT.aliases || {})[t.id] || [] }));
  const listed = (CAT.entries || []).map((e) => {
    // A guide may point to a curated tea ("tea:genmaicha"): blends on that base brew like it
    const base = /^tea:/.test(e.guide) && T.find((t) => t.id === e.guide.slice(4));
    const g = base ? { label: base.name.toLowerCase(), brew: base.brew, src: { qty: base.src.qty, temp: base.src.temp, time: base.src.time } }
      : GUIDE[e.guide] || GUIDE.black;
    const place = e.place;
    return {
      id: curatedIds.has(e.id) ? "x-" + e.id : e.id,
      name: e.name, names: e.aka || [], type: e.type, blend: e.kind === "blend", listed: true, guide: g, guideKey: e.guide,
      country: place ? place.country : "", region: place ? place.region : "",
      origin: place ? [{ name: place.region, lat: place.lat, lng: place.lng }] : [],
      brew: g.brew, src: Object.assign({ origin: [] }, g.src), general: ["qty", "temp", "time"],
    };
  });
  // Resteeping for teas without their own figures. Not resteeped: CTC / broken-leaf / bagged, breakfast-style, iced
  // and chai black teas, herbal infusions, matcha. Every other steeped tea, flavoured blends included, takes the
  // default for its kind of tea; a blend that mixes in a second base follows the base it is listed under.
  const { RE_NONE } = window.TEA_DATA;
  const RE_TYPE_WORD = { green: "green", white: "white", yellow: "yellow", oolong: "oolong", black: "black", dark: "dark (pu-erh)" };
  const MIXED_BASE = /\b(white|green|black|oolong)( tea)? and (white|green|black|oolong)\b|\b(blanco|verde|negro) y (blanco|verde|negro)\b|\bmate\b|yerba|rooibos|honeybush|guayusa/i;
  const BROKEN_BLEND = /breakfast|iced|thai tea|\bCTC\b|\bBOP|\bbags?\b|chai/i;
  const BROKEN_BLACK = /breakfast|afternoon|iced|decaf|blend|tea break|thai tea|\bCTC\b|\bBOP|\bbags?\b|chai/i;
  curated.concat(listed).forEach((t) => {
    const names = [t.name, ...(t.names || []), ...(t.aka || [])].join(" ");
    let re = t.brew.re;
    if (t.listed) {
      if (!t.brew.s) re = RE_NONE.matcha;
      else if (t.type === "herbal") re = RE_NONE.herbal;
      else if (t.type === "black" && (t.blend ? BROKEN_BLEND : BROKEN_BLACK).test(t.name)) re = RE_NONE.broken;
    }
    const own = !t.listed && t.brew.re; // curated figures of its own
    if (!re) re = RE_DEFAULT[t.type];
    if (!re) return;
    if (!own && re.how !== "none") {
      const kind = (t.guide && t.guide.label) || `${RE_TYPE_WORD[t.type]} tea`; // the guideline the tea follows
      re = Object.assign({}, re, { notes: [{ t: t.blend && MIXED_BASE.test(names)
        ? `This blend mixes ${RE_TYPE_WORD[t.type]} tea with a second base and has no resteeping figures of its own, so it follows the general method for ${kind}, the base it is listed under. The added flavour may fade faster than the tea.`
        : t.blend
        ? `This flavoured tea has no resteeping figures of its own, so it follows the general method for its base, ${kind}. The added flavour may fade faster than the tea.`
        : `No resteeping figures were found for this tea itself, so this is the general method for ${kind}.`, src: [], gen: true }, ...re.notes] });
    }
    if (re !== t.brew.re) t.brew = Object.assign({}, t.brew, { re });
  });
  // Caffeine: curated teas carry their own rating; catalogue teas take their guideline's (always general).
  // Decaffeinated teas are low; a blend that adds mate, guarana, guayusa or coffee says so.
  const { CAFFEINE } = window.TEA_DATA;
  const DECAF = /\bdecaf|desteinad|descafeinad/i;
  const HOJI_POWDER = /\bhou?jicha\b/i;
  const ADDED_CAF = /\b(mate|guarana|guayusa|coffee|caf[eé]|espresso)\b/i;
  listed.forEach((t) => {
    // Own name only: a generic entry's shop aliases can include a decaf product
    let r = DECAF.test(t.name) ? CAFFEINE.R.decaf
      : t.guideKey === "matcha" && HOJI_POWDER.test(t.name) ? CAFFEINE.R.hojicha
      : CAFFEINE.BY_GUIDE[t.guideKey];
    if (!r) return;
    r = Object.assign({}, r, { gen: true });
    const added = t.blend && t.name.match(ADDED_CAF);
    if (added) {
      const what = added[1].toLowerCase().replace(/^caf[eé]$|^espresso$/, "coffee");
      r.notes = [{ t: r.lvl === 0
        ? `Rooibos itself is caffeine-free, but the ${what} in this blend adds some caffeine.`
        : `The ${what} in this blend adds caffeine on top of the tea's.`, src: [] }, ...r.notes];
      if (r.lvl === 0) r.lvl = 1;
    }
    t.caf = r;
  });
  const TEAS = curated.concat(listed).sort((a, b) => (a.blend ? 1 : 0) - (b.blend ? 1 : 0) || a.name.localeCompare(b.name));
  const BY_ID = Object.fromEntries(TEAS.map((t) => [t.id, t]));
  TEAS.forEach((t, i) => { t.no = String(i + 1).padStart(3, "0"); });

  const TYPES = {
    green: "Green", white: "White", yellow: "Yellow", oolong: "Oolong",
    black: "Black", dark: "Dark / Pu-erh", herbal: "Herbal",
  };
  const KIND_LABEL = { official: "Official", producer: "Producer", industry: "Industry body", study: "Study", reference: "Reference" };
  const FIELD_LABEL = { qty: "quantity", temp: "temperature", time: "time", origin: "origin" };

  // ---------- Persistent storage (local to this device) ----------
  const LS_PREFS = "teaenc.prefs.v1";
  const LS_FAVS = "teaenc.favs.v1";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
  };
  const prefs = Object.assign({ qty: "g", temp: "C", cup: "source", start: "landing" }, store.get(LS_PREFS, {}));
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
    const b = tea.brew;
    // Teas served in small cups (gyokuro, matcha) are one serving whatever the cup: scaling 10 g / 65 ml
    // of gyokuro up to a mug would mean over 50 g of leaf.
    const ml = b.serving ? b.ml : cupMl(tea);
    const g = (b.g * ml) / b.ml;
    const per = b.serving ? `one ${ml} ml serving` : `${ml} ml`;
    if (prefs.qty === "tsp") {
      const tsp = g / (b.gTsp || 2.5);
      if (tsp >= 6) return { val: frac(tsp / 3), unit: "tbsp", sub: `≈ ${fmtG(g)} g · ${per}` }; // 3 tsp = 1 tbsp
      return { val: frac(tsp), unit: "tsp", sub: `≈ ${fmtG(g)} g · ${per}` };
    }
    return { val: fmtG(g), unit: "g", sub: b.serving ? per : `per ${ml} ml` };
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
  function fmtRange([a, b]) {
    const x = fmtSec(a), y = fmtSec(b);
    if (a === b) return `${x.n} ${x.u}`;
    return x.u === y.u ? `${x.n}–${y.n} ${y.u}` : `${x.n} ${x.u}–${y.n} ${y.u}`;
  }
  function timeParts(tea) {
    const b = tea.brew;
    if (b.now) return { val: "Pour", unit: "", sub: "at once, no steeping" };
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
    share: '<svg viewBox="0 0 24 24"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M8.5 11H5.5v9.5h13V11h-3"/></svg>',
    guide: '<svg viewBox="0 0 24 24"><path d="M4 12c0-3 3.5-5 8-5s8 2 8 5v1c0 3.5-3.5 6-8 6s-8-2.5-8-6z"/><path d="M9 7c0-1.5 1.4-2.5 3-2.5s3 1 3 2.5M20 11c2-1 3 1 1.5 2.5"/><path d="M10 12.5l4 2-4 2z" fill="currentColor"/></svg>',
  };

  // ---------- App state ----------
  const app = document.getElementById("app");
  const PAGE = 60;
  const ui = { q: "", type: "all", view: "list", scroll: 0, limit: PAGE };
  let maps = [];
  let timer = null;

  function destroyMaps() { maps.forEach((m) => m.remove()); maps = []; }
  // The 3D stage (landing and brewing guides): one at a time, removed when the page changes
  let stage = null, stageTok = 0, tutTimer = null, cycleTimer = null;
  function stopStage() {
    stageTok++; clearTimeout(tutTimer); clearInterval(cycleTimer); tutTimer = cycleTimer = null;
    if (stage) { stage.dispose(); stage = null; }
  }
  function mountStage(host, name, ctx, then) {
    const tok = ++stageTok;
    if (!window.TeaStage) return;
    host.classList.add("stage-loading");
    window.TeaStage.mount(host, name, ctx).then((s) => {
      host.classList.remove("stage-loading");
      if (!s) { host.classList.add("stage-off"); return; }
      if (tok !== stageTok) { s.dispose(); return; }
      stage = s; if (then) then(s);
    }).catch(() => { host.classList.remove("stage-loading"); host.classList.add("stage-off"); });
  }
  function stopTimer() { if (timer) { clearInterval(timer.int); timer = null; } }

  // ---------- Router ----------
  let page = "";
  function route() {
    destroyMaps(); stopTimer(); stopStage(); tutKey = null;
    const h = location.hash.replace(/^#\/?/, "");
    const [pg, id, extra] = h.split("/");
    page = pg === "tea" || pg === "grades" || pg === "brew" ? pg : pg === "welcome" || (!pg && prefs.start !== "list") ? "landing" : "teas";
    document.body.dataset.page = page;
    if (pg === "brew") {
      if (TUT.M[id]) renderTutorial(id, BY_ID[decodeURIComponent(extra || "")]);
      else renderBrewMenu();
      window.scrollTo(0, 0);
    } else if (page === "landing") {
      renderLanding();
      window.scrollTo(0, 0);
    } else if (pg === "tea" && BY_ID[decodeURIComponent(id)]) {
      renderDetail(BY_ID[decodeURIComponent(id)]);
      window.scrollTo(0, 0);
    } else if (page === "grades") {
      renderGrades(GRADES.codes[id] ? id : "FTGFOP");
      window.scrollTo(0, 0);
    } else {
      page = "teas"; document.body.dataset.page = page;
      renderHome();
      window.scrollTo(0, ui.scroll);
    }
  }
  window.addEventListener("hashchange", route);

  // The tea page's first screen is the brewing view: it needs the sticky header's height
  const topbarH = () => (document.querySelector(".topbar") || { offsetHeight: 0 }).offsetHeight;
  const setTopbarH = () => document.documentElement.style.setProperty("--topbar-h", `${topbarH()}px`);
  // The brewing view should fill one screen with its timer in view. Teas with long names, altitude lines or the
  // leaf-grade row can run taller, so it tightens in steps (fit1: timer, fit2: alias line, fit3: altitude line).
  function fitView() {
    const bv = app.querySelector(".brew-view");
    if (!bv || bv.classList.contains("no-timer")) return;
    const over = () => bv.getBoundingClientRect().height - (window.innerHeight - topbarH()) > 0.5;
    bv.classList.remove("fit1", "fit2", "fit3");
    for (const c of ["fit1", "fit2", "fit3"]) { if (!over()) break; bv.classList.add(c); }
  }
  window.addEventListener("resize", () => { setTopbarH(); fitView(); });
  setTopbarH();

  // Reference links ([1], [2] ...) jump to the source on the same page. They must not change the
  // hash, or the router would read "#src-1" as an unknown page and show the tea list.
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#src-"]');
    if (!a) return;
    e.preventDefault();
    const li = document.getElementById(a.getAttribute("href").slice(1));
    if (!li) return;
    li.scrollIntoView({ behavior: "smooth", block: "center" });
    li.classList.remove("flash"); void li.offsetWidth; li.classList.add("flash");
  });

  // ---------- Home ----------
  // Extra search terms so Spanish type names work too (e.g. "té rojo", "verde")
  const TYPE_TERMS = {
    green: "té verde", white: "té blanco", yellow: "té amarillo", oolong: "té azul semi-oxidised semifermentado",
    black: "té negro red tea hong cha", dark: "té rojo pu-erh puerh heicha fermented", herbal: "infusion tisana",
  };
  const HAY = new Map(TEAS.map((tea) => [tea.id, norm([tea.name, ...(tea.aka || []), ...(tea.q || []), ...(tea.names || []), TYPES[tea.type],
    TYPE_TERMS[tea.type], tea.type, tea.country, tea.region, ...(tea.origin || []).map((o) => o.name), tea.season,
    tea.blend ? "blend flavoured flavored aromatizado mezcla" : ""].join(" "))]));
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

  const TYPE_WORD = { green: /green/i, white: /white/i, yellow: /yellow/i, oolong: /oolong/i, black: /black/i, dark: /pu-?erh|dark/i, herbal: /rooibos|honeybush|herbal/i };
  function rowMeta(t) {
    const named = TYPE_WORD[t.type] && TYPE_WORD[t.type].test(t.name);
    const parts = [named ? (t.blend ? "Flavoured" : "") : TYPES[t.type] + (t.blend ? ", flavoured" : ""), t.country];
    return parts.filter(Boolean).join(" · ");
  }
  function teaItem(t) {
    const s = shortLine(t);
    const fav = isFav(t.id);
    return `
      <li class="tea">
        <a class="main" href="#/tea/${t.id}">
          <div class="no">No. ${t.no}</div>
          <div class="n">${esc(t.name)}</div>
          <div class="o"><span class="dot ${t.type}"></span>${esc(rowMeta(t))}${t.caf ? `<span class="caf-s" title="Caffeine: ${esc(cafLabel(t.caf))}">${cafMeter(t.caf.lvl)}<span class="sr">Caffeine: ${esc(cafLabel(t.caf))}</span></span>` : ""}</div>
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

  // ---------- Grade letters (OP, FOP, TGFOP1 ...) ----------
  const gradeKeys = (g) => [...GRADES.codes[g.code].parts, ...(g.one ? ["one"] : []), ...(g.exs ? ["EXS"] : [])];
  const gradeSrcIds = (g) => [...GRADES.codes[g.code].src, ...gradeKeys(g).flatMap((k) => GRADES.letters[k].src)];

  // Leaf grade changes brewing only through leaf size (broken leaf infuses faster). Offered on single-origin
  // black teas from the countries that grade this way, when the tea's own steep runs past the broken-leaf time.
  const GRADE_LANDS = /India|Sri Lanka|Nepal|Bangladesh|Kenya|Malawi|Rwanda|Tanzania|Uganda|Burundi/;
  function leafGradeApplies(tea) {
    const s = tea.brew && tea.brew.s;
    return tea.type === "black" && !tea.blend && GRADE_LANDS.test(tea.country || "") && !!s && !tea.brew.sLabel &&
      s[1] > GRADES.leaf.broken.s[1] && ![tea.name, ...(tea.aka || [])].some((n) => /\bCTC\b/.test(n));
  }
  function withLeaf(tea, leaf) {
    if (leaf !== "broken") return tea;
    const B = GRADES.leaf.broken;
    return Object.assign({}, tea, {
      brew: Object.assign({}, tea.brew, { s: B.s, sLabel: null }),
      src: Object.assign({}, tea.src, { time: B.src }),
      general: [...new Set([...(tea.general || []), "time"])],
    });
  }

  // ---------- Resteeping (later infusions of the same leaves) ----------
  // The same leaves at the same cup amount: the main brew, then re.steeps (2nd, 3rd ...)
  const ORD = (i) => ["1st", "2nd", "3rd"][i] || `${i + 1}th`;
  function infusions(tea) {
    const b = tea.brew, re = b.re;
    if (!re || re.how !== "same") return [];
    const up = (d) => b.t.map((x) => Math.min(100, x + d));
    const first = { label: ORD(0), t: b.t, s: b.s, sLabel: b.sLabel, gen: [] };
    return [first].concat(re.steeps.map((st, i) => ({
      label: ORD(i + 1), t: st.t || up(st.up || 0),
      s: st.same ? b.s : st.add ? b.s.map((x) => x + st.add) : st.s, sLabel: st.same ? b.sLabel : st.sLabel,
      gen: [...(st.gen || []), ...(st.up ? ["temp"] : [])],
    })));
  }
  // The tea as shown for one infusion: water, time and * flags of that infusion (the leaf stays as in the 1st)
  function withInfusion(tea, i) {
    const inf = i > 0 && infusions(tea)[i];
    if (!inf) return tea;
    const brew = Object.assign({}, tea.brew, { t: inf.t, s: inf.s || null, sLabel: inf.sLabel || null, now: inf.s === 0 });
    const general = new Set([...(tea.listed ? ["qty", "temp", "time"] : []), ...inf.gen]);
    (tea.general || []).filter((f) => f === "qty").forEach((f) => general.add(f));
    return Object.assign({}, tea, { brew, general: [...general] });
  }
  // Food safety between infusions: no agency covers wet leaves, so this follows the 2-hour room-temperature rule
  const RE_SAFETY = { t: "Finish a session within about 2 hours, and throw the leaves away rather than keeping them wet overnight: brewed tea left at room temperature can grow bacteria, and boiling water does not kill them all.", src: ["nasaTea"], gen: true };
  const reSrcIds = (re) => (re ? [...new Set([...re.notes, ...(re.how === "none" ? [] : [RE_SAFETY])].flatMap((n) => n.src))] : []);

  // ---------- Caffeine meter: four bolts, filled up to the tea's level ----------
  const BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4.5 13.5h6.2L9.5 22l9-11.6h-6.2z"/></svg>';
  const cafLabel = (c) => CAFFEINE.SCALE[c.lvl].label;
  const cafMeter = (lvl) => `<span class="caf-m" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= lvl ? "on" : ""}">${BOLT}</i>`).join("")}</span>`;
  // The notes a tea's caffeine section shows: its own, how much brewing matters, and (if resteeped) later cups
  const cafNotes = (tea) => tea.caf ? [...tea.caf.notes, ...(tea.caf.lvl ? [CAFFEINE.VARIES] : []),
    ...(tea.caf.lvl && tea.brew.re && tea.brew.re.how !== "none" ? [CAFFEINE.RESTEEP] : [])] : [];

  let gradeRefs = () => ""; // set by the page that shows grade cards, so refs use its source numbers
  const codeInfo = (code) => `${esc(GRADES.codes[code].text)}${gradeRefs(GRADES.codes[code].src)}`;
  const letterInfo = (k) => {
    const L = GRADES.letters[k];
    return `<b>${esc(L.l)} · ${esc(L.word)}.</b> ${esc(L.text)}${gradeRefs(L.src)}`;
  };
  function gradeCard(g) {
    const c = GRADES.codes[g.code];
    const tiles = gradeKeys(g).map((k) => {
      const L = GRADES.letters[k], sfx = k === "one" || k === "EXS";
      return `<button type="button" class="tile${sfx ? " sfx" : ""}" data-l="${k}" aria-pressed="false" aria-label="${esc(L.l)}: ${esc(L.word)}"><b>${esc(L.l)}</b><i>${esc(L.word)}</i></button>`;
    }).join("");
    const words = c.parts.map((k) => GRADES.letters[k].word).join(" ") + (g.one ? ", first grade" : "") + (g.exs ? ", extra special" : "");
    return `
      <div class="grade" data-code="${g.code}">
        <div class="g-head"><span class="g-code">${esc(g.label)}</span><span class="g-words">${esc(words)}</span></div>
        <div class="tiles" role="group" aria-label="Letters of ${esc(g.label)}">${tiles}</div>
        <p class="g-info" aria-live="polite">${codeInfo(g.code)}</p>
      </div>`;
  }
  // Tapping a letter explains it; tapping it again goes back to the whole code
  app.addEventListener("click", (e) => {
    const tile = e.target.closest(".grade .tile");
    if (!tile) return;
    const card = tile.closest(".grade"), on = tile.getAttribute("aria-pressed") !== "true";
    card.querySelectorAll(".tile").forEach((b) => b.setAttribute("aria-pressed", "false"));
    tile.setAttribute("aria-pressed", String(on));
    card.querySelector(".g-info").innerHTML = on ? letterInfo(tile.dataset.l) : codeInfo(card.dataset.code);
  });

  function renderGrades(sel) {
    const order = [];
    const add = (id) => { if (SOURCES[id] && !order.includes(id)) order.push(id); };
    GRADES.note.src.forEach(add);
    Object.values(GRADES.codes).forEach((c) => c.src.forEach(add));
    Object.values(GRADES.letters).forEach((l) => l.src.forEach(add));
    const num = Object.fromEntries(order.map((id, i) => [id, i + 1]));
    gradeRefs = (ids) => ids.map((id) => num[id]).filter(Boolean).sort((a, b) => a - b).map((n) => `<a href="#src-${n}" class="ref">[${n}]</a>`).join("");
    const ladderOf = (code) => GRADES.ladders.findIndex((l) => l.codes.includes(code));

    app.innerHTML = `
      <a class="back" href="#/teas">${ICON.back} All teas</a>
      <div class="d-head"><div>
        <div class="no">Glossary</div>
        <h1>Tea grade letters</h1>
        <p class="d-aka">The orthodox leaf grades of the British tea trade, still printed on black teas from India, Sri Lanka and Nepal.</p>
      </div></div>
      <p class="note-gen">${esc(GRADES.note.text)}${gradeRefs(GRADES.note.src)} Tap a grade, then tap its letters.</p>
      ${GRADES.ladders.map((l, i) => `
      <section class="block">
        <h2>${esc(l.title)}</h2>
        <div class="ladder">${l.codes.map((c) => `<button type="button" class="lchip" data-code="${c}" aria-pressed="${c === sel}">${c}</button>`).join("")}</div>
        <div class="lslot" data-i="${i}"></div>
      </section>`).join("")}
      <section class="block">
        <h2>Every letter</h2>
        <p class="map-note">The same letter can mean different things depending on where it sits: F is Finest at the start of FTGFOP, Flowery before OP, and Fannings at the end of BOPF.</p>
        <dl class="letters">${Object.entries(GRADES.letters).map(([, L]) => `
          <div><dt><b>${esc(L.l)}</b> ${esc(L.word)}</dt><dd>${esc(L.text)}${gradeRefs(L.src)}</dd></div>`).join("")}
        </dl>
      </section>
      <section class="block">
        <h2>Sources</h2>
        <ol class="sources">${order.map((id) => `
          <li id="src-${num[id]}"><span class="kind ${SOURCES[id].kind}">${KIND_LABEL[SOURCES[id].kind]}</span>[${num[id]}]
            <a href="${esc(SOURCES[id].url)}" target="_blank" rel="noopener">${esc(SOURCES[id].name)}</a></li>`).join("")}
        </ol>
      </section>
      ${footer()}`;

    const show = (code, scroll) => {
      app.querySelectorAll(".lchip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.code === code)));
      app.querySelectorAll(".lslot").forEach((s) => (s.innerHTML = ""));
      const slot = app.querySelector(`.lslot[data-i="${ladderOf(code)}"]`);
      slot.innerHTML = gradeCard({ code, one: false, exs: false, label: code });
      history.replaceState(null, "", `#/grades/${code}`);
      if (scroll) slot.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    app.querySelectorAll(".lchip").forEach((b) => b.addEventListener("click", () => show(b.dataset.code, true)));
    show(sel, false);
  }

  // ---------- Detail ----------
  function sourceUsage(tea, leafGrade = false) {
    const order = [], used = {};
    const add = (id, what) => {
      if (!SOURCES[id]) return;
      if (!used[id]) { used[id] = new Set(); order.push(id); }
      if (what) used[id].add(what);
    };
    ["qty", "temp", "time", "origin"].forEach((f) => (tea.src[f] || []).forEach((id) => add(id, FIELD_LABEL[f])));
    (tea.alts || []).forEach((a) => add(a.src, "other values"));
    reSrcIds(tea.brew.re).forEach((id) => add(id, "resteeping"));
    cafNotes(tea).forEach((n) => n.src.forEach((id) => add(id, "caffeine")));
    if (leafGrade) {
      const B = GRADES.leaf.broken;
      [...B.src, ...B.textSrc].forEach((id) => add(id, "broken-leaf time"));
      ["whole", "broken"].forEach((c) => GRADES.leaf[c].codes.forEach((code) => gradeSrcIds({ code }).forEach((id) => add(id, "grade letters"))));
    }
    return order.map((id, i) => ({ id, n: i + 1, s: SOURCES[id], what: [...used[id]] }));
  }

  function renderDetail(tea) {
    const fav = isFav(tea.id);
    const leafOK = leafGradeApplies(tea);
    let leaf = "whole", inf = 0; // leaf grade; which infusion
    const re = tea.brew.re;
    const cur = () => (leaf === "broken" ? withLeaf(tea, leaf) : withInfusion(tea, inf));
    const usage = sourceUsage(tea, leafOK);
    const num = Object.fromEntries(usage.map((u) => [u.id, u.n]));
    const refs = (ids) => (ids || []).map((id) => num[id]).filter(Boolean).sort((a, b) => a - b).map((n) => `<a href="#src-${n}" class="ref">[${n}]</a>`).join("");
    gradeRefs = refs;

    // Method and notes: in the first screen only when there is no timer (e.g. whisked matcha)
    const guides = TUT.methodsFor(tea);
    const notes = (tea.brew.method ? `<div class="method"><b>Method.</b> ${esc(tea.brew.method)}</div>` : "") +
      (tea.brew.inf ? `<div class="method"><b>Note.</b> ${esc(tea.brew.inf)}</div>` : "");
    app.innerHTML = `
      <section class="brew-view${tea.brew.s ? "" : " no-timer"}">
      <div class="back-row"><a class="back" href="#/teas">${ICON.back} All teas</a>
        ${guides.length ? `<a class="guide-link" href="#/brew/${guides[0]}/${tea.id}">${ICON.guide} How to brew</a>` : ""}</div>
      <div class="d-head">
        <div>
          <div class="no">No. ${tea.no} · <span class="dot ${tea.type}"></span>${esc(TYPES[tea.type])}${tea.blend ? " blend" : ""}${tea.country ? " · " + esc(tea.country) : ""}</div>
          <h1>${esc(tea.name)}</h1>
          ${tea.aka && tea.aka.length ? `<p class="d-aka">${esc(tea.aka.join(" · "))}</p>` : ""}
          ${tea.caf ? `<button type="button" class="caf-row" id="cafBtn" aria-label="Caffeine: ${esc(cafLabel(tea.caf))}${tea.caf.gen ? " (general guideline)" : ""}. Show details">
            <span class="caf-k">Caffeine</span>${cafMeter(tea.caf.lvl)}<span class="caf-l">${esc(cafLabel(tea.caf))}${tea.caf.gen ? '<span class="gen-mark">*</span>' : ""}</span></button>` : ""}
        </div>
        <div class="d-acts">
          <button class="star" id="favBtn" aria-pressed="${fav}" aria-label="${fav ? "Remove from" : "Save to"} quick access">${ICON.star}</button>
          <button class="star share" id="shareBtn" aria-label="Share this tea">${ICON.share}</button>
        </div>
      </div>
      ${tea.alt || tea.season ? `<div class="d-meta">
        ${tea.alt ? `<span>Altitude ${esc(tea.alt)}</span>` : ""}
        ${tea.season ? `<span>${esc(tea.season)}</span>` : ""}
      </div>` : ""}

      <div id="statsBox"></div>

      <div class="toolbar" aria-label="Units">
        <div class="seg" data-pref="qty"><button value="g" type="button">g</button><button value="tsp" type="button">tsp</button></div>
        <div class="seg" data-pref="temp"><button value="C" type="button">°C</button><button value="F" type="button">°F</button></div>
        <select class="cup" id="cupSel" aria-label="Cup size">
          <option value="source">Cup ${tea.brew.ml} ml (source)</option>
          ${[150, 200, 250, 300, 350, 500].map((v) => `<option value="${v}">Cup ${v} ml</option>`).join("")}
        </select>
      </div>

      ${leafOK ? `
      <div class="leafgrade">
        <div class="lg-row" role="group" aria-label="Leaf grade">
          <div class="seg" id="leafSeg">${["whole", "broken"].map((c) => `<button type="button" value="${c}">${GRADES.leaf[c].label}</button>`).join("")}</div>
          <button type="button" class="lg-more" id="lgMore" aria-expanded="false" aria-controls="lgPanel">Which grade?</button>
        </div>
        <div id="lgPanel" hidden>
          <div class="ladder" id="lgCodes"></div>
          <div id="lgCard"></div>
          <p class="note-gen" id="lgNote"></p>
        </div>
      </div>` : ""}

      <div id="timerBox"></div>

      ${tea.brew.s ? "" : notes}
      <button type="button" class="more-cue" id="moreCue">More about this tea <span aria-hidden="true">↓</span></button>
      </section>
      ${tea.brew.s && notes ? `<div class="after-view">${notes}</div>` : ""}

      ${guides.length ? `
      <section class="block">
        <h2>How to brew</h2>
        <div class="guide-cards">${guides.map((g) => guideCard(g, tea)).join("")}</div>
      </section>` : ""}

      ${re ? `
      <section class="block" id="resteep">
        <h2>Resteeping</h2>
        <ul class="alts re-notes">${[...re.notes, ...(re.how === "none" ? [] : [RE_SAFETY])].map((n) => `<li>${esc(n.t)} ${refs(n.src)}${n.gen ? '<span class="gen-mark" title="General guideline">*</span>' : ""}</li>`).join("")}</ul>
      </section>` : ""}

      ${tea.caf ? `
      <section class="block" id="caffeine">
        <h2>Caffeine</h2>
        <div class="caf-big">${cafMeter(tea.caf.lvl)}<div><b>${esc(cafLabel(tea.caf))}${tea.caf.gen ? '<span class="gen-mark" title="General guideline">*</span>' : ""}</b>
          <span>${esc(CAFFEINE.SCALE[tea.caf.lvl].text)}</span></div></div>
        <ul class="alts re-notes">${cafNotes(tea).map((n) => `<li>${esc(n.t)} ${refs(n.src)}</li>`).join("")}</ul>
        <details class="caf-scale"><summary>The scale</summary>
          <ul>${CAFFEINE.SCALE.map((s) => `<li${s.lvl === tea.caf.lvl ? ' class="cur"' : ""}>${cafMeter(s.lvl)}<b>${esc(s.label)}</b> <span>${esc(s.text)}</span></li>`).join("")}</ul>
          <p class="note-gen">For a cup brewed as shown on this page. Figures per 100 ml are Japan's official values for brewed tea.</p>
        </details>
      </section>` : ""}

      ${(tea.origin || []).length ? `
      <section class="block">
        <h2>Origin</h2>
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
      ${tea.listed
        ? `<p class="note-gen end-note"><b>*</b> General guideline: this tea has no curated entry yet, so all three values are the sourced guideline for ${esc(tea.guide.label)}${tea.blend ? " (the base tea of this blend)" : ""}. Check the packet, and adjust to taste.</p>`
        : (tea.general || []).length ? `<p class="note-gen end-note"><b>*</b> General guideline: no tea-specific figure was found in producer or official sources, so the value comes from category-level guidance (for example, for all black teas). ${tea.note ? esc(tea.note) : ""}</p>` : ""}
      ${re && !tea.listed && ((re.gen || []).length || re.notes.some((n) => n.gen) || (re.steeps || []).some((st) => st.up || (st.gen || []).length))
        ? `<p class="note-gen end-note"><b>*</b> Resteeping values marked * are general guidance: a method written for a whole category or a related tea, or our reading of an instruction such as “slightly hotter”.</p>` : ""}
      ${tea.caf && tea.caf.gen ? `<p class="note-gen end-note"><b>*</b> The caffeine level is the general one for ${tea.listed ? esc(tea.guide.label) : "its kind of tea"}: no figure was found for this tea itself.</p>` : ""}
      ${leafOK ? `<p class="note-gen end-note"><b>*</b> With broken leaf selected, the steep time is the general figure for broken-leaf black teas.</p>` : ""}
      ${footer()}`;

    const renderStats = () => {
      const tv = cur(), gen = new Set(tv.general || []);
      const q = qtyParts(tv), t = tempParts(tv), s = timeParts(tv);
      const head = inf > 0 && leaf !== "broken" ? `${ORD(inf)} infusion · same leaves` : "Brewing";
      const star = (f) => (gen.has(f) ? '<span class="gen" title="General guideline">*</span>' : "");
      app.querySelector("#statsBox").innerHTML = `
        <div class="label-card">
        <div class="label-head">${head}</div>
        <div class="stats">
          <div class="stat">${star("qty")}<div class="lbl">Leaf</div><div class="val">${esc(q.val)}<small> ${esc(q.unit)}</small></div><div class="sub">${esc(q.sub)}</div></div>
          <div class="stat">${star("temp")}<div class="lbl">Water</div><div class="val">${esc(t.val)}<small>${esc(t.unit)}</small></div><div class="sub">${esc(t.sub)}</div></div>
          <div class="stat">${star("time")}<div class="lbl">Steep</div><div class="val">${esc(s.val)}<small> ${esc(s.unit)}</small></div><div class="sub">${esc(s.sub)}</div></div>
        </div>
        ${tea.region ? `<div class="label-foot">${esc(tea.region)}</div>` : ""}
        </div>`;
    };
    // Infusion buttons (1st, 2nd ...) sit at the top of the timer, so the first screen still fits
    const chipsHtml = () => {
      if (leaf === "broken" || infusions(tea).length < 2) return "";
      return `<div class="ichips" role="group" aria-label="Infusion">${infusions(tea).map((x, i) => {
        const tm = x.s === 0 ? "pour" : x.sLabel ? x.sLabel.replace(/^up to /, "≤ ") : fmtRange(x.s);
        return `<button type="button" class="ichip" value="${i}" aria-pressed="${i === inf}" aria-label="${x.label} infusion, ${esc(tm)}"><b>${x.label}</b><i>${esc(tm)}</i></button>`;
      }).join("")}</div>`;
    };
    const renderTimer = () => {
      stopTimer();
      const tv = cur(), chips = chipsHtml(), box = app.querySelector("#timerBox");
      box.innerHTML = tv.brew.s || chips ? `
      <div class="timer${tv.brew.s ? "" : " idle"}" id="timer" role="timer" aria-live="polite">
        ${chips || '<span class="t-lbl">Steep timer</span>'}
        ${tv.brew.s ? `
        <span class="clock" id="clock"></span>
        <span class="t-bar" aria-hidden="true"><i id="tBar"></i></span>
        <div class="ctrls">
          <button type="button" id="tMinus" aria-label="15 seconds less">−15s</button>
          <button type="button" id="tPlus" aria-label="15 seconds more">+15s</button>
          <button type="button" id="tReset" class="reset" aria-label="Reset timer" title="Reset">↺</button>
          <button type="button" class="go" id="tGo">Start</button>
        </div>` : `
        <span class="clock">Pour</span>
        <span class="t-lbl">at once, no steeping</span>`}
      </div>` : "";
      if (tv.brew.s) setupTimer(tv);
      fitView();
    };
    app.querySelector("#timerBox").addEventListener("click", (e) => {
      const chip = e.target.closest(".ichip");
      if (chip) { inf = +chip.value; renderStats(); renderTimer(); }
    });
    renderStats(); renderTimer();
    app.querySelector("#moreCue").addEventListener("click", () => {
      const next = app.querySelector(".brew-view").nextElementSibling;
      if (next) window.scrollTo({ top: next.getBoundingClientRect().top + window.scrollY - topbarH() - 8, behavior: "smooth" });
    });
    const cafBtn = app.querySelector("#cafBtn");
    if (cafBtn) cafBtn.addEventListener("click", () => {
      const sec = app.querySelector("#caffeine");
      window.scrollTo({ top: sec.getBoundingClientRect().top + window.scrollY - topbarH() - 8, behavior: "smooth" });
    });

    // Leaf grade: whole or broken leaf; each grade chip opens its letters
    if (leafOK) {
      const renderLeaf = () => {
        const C = GRADES.leaf[leaf];
        app.querySelectorAll("#leafSeg button").forEach((b) => b.setAttribute("aria-pressed", String(b.value === leaf)));
        app.querySelector("#lgCodes").innerHTML = C.codes.map((c) => `<button type="button" class="lchip" data-code="${c}" aria-pressed="false">${c}</button>`).join("");
        app.querySelector("#lgCard").innerHTML = "";
        app.querySelector("#lgNote").innerHTML = `${esc(C.text)}${C.textSrc ? refs(C.textSrc) : ""} Tap a grade to read its letters, or see <a href="#/grades">all grade letters</a>.`;
      };
      app.querySelector("#leafSeg").addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b || b.value === leaf) return;
        leaf = b.value; inf = 0; renderLeaf(); renderStats(); renderTimer();
      });
      app.querySelector("#lgMore").addEventListener("click", (e) => {
        const open = e.currentTarget.getAttribute("aria-expanded") !== "true";
        e.currentTarget.setAttribute("aria-expanded", String(open));
        app.querySelector("#lgPanel").hidden = !open;
      });
      app.querySelector("#lgCodes").addEventListener("click", (e) => {
        const b = e.target.closest(".lchip");
        if (!b) return;
        const on = b.getAttribute("aria-pressed") !== "true";
        app.querySelectorAll("#lgCodes .lchip").forEach((x) => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", String(on));
        app.querySelector("#lgCard").innerHTML = on ? gradeCard({ code: b.dataset.code, one: false, exs: false, label: b.dataset.code }) : "";
      });
      renderLeaf();
    }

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
    app.querySelector("#shareBtn").addEventListener("click", () => shareTea(tea));
    // On phones the tag is drawn ahead, so the share sheet opens straight from the tap
    if (MOBILE && navigator.share) (window.requestIdleCallback || setTimeout)(() => shareFile(tea).catch(() => {}));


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

  // ---------- Sharing ----------
  // A tea is shared as its tag (an image of the brewing card, drawn by js/share.js) and a link to t/<id>,
  // a small page made by tools/build_share.py that carries the tea's preview image for WhatsApp and social
  // media and forwards people to the tea. The tag always shows grams, °C and the source's cup, whatever the
  // viewer's settings, so it matches the link preview.
  const SITE = "javiertorralbo.dev/TeaEncyclopedia";
  const MOBILE = (navigator.userAgentData && navigator.userAgentData.mobile) || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const LOCALHOST = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname); // a plain local server has no extensionless URLs
  const shareUrl = (tea) => new URL(`t/${tea.id}${LOCALHOST ? ".html" : ""}`, location.href.split("#")[0]).href;
  function withDefaultUnits(fn) {
    const saved = Object.assign({}, prefs);
    Object.assign(prefs, { qty: "g", temp: "C", cup: "source" });
    try { return fn(); } finally { Object.assign(prefs, saved); }
  }
  function shareData(tea) {
    return withDefaultUnits(() => {
      const q = qtyParts(tea), t = tempParts(tea), s = timeParts(tea), [a, b] = tea.brew.t;
      prefs.qty = "tsp"; const tsp = qtyParts(tea); prefs.qty = "g"; // teaspoons too, as °F goes with °C
      q.sub = `≈ ${tsp.val} ${tsp.unit} · ${q.sub}`;
      return {
        no: tea.no, name: tea.name, aka: (tea.aka || []).join(" · "), site: SITE, head: "Brewing",
        typeLabel: TYPES[tea.type] + (tea.blend ? " blend" : ""), typeColor: TYPE_COLOR()[tea.type], country: tea.country || "", region: tea.region || "",
        caf: tea.caf ? { lvl: tea.caf.lvl, label: cafLabel(tea.caf) } : null,
        q: { lbl: "Leaf", val: q.val, unit: q.unit, sub: q.sub },
        t: { lbl: "Water", val: t.val, unit: t.unit, sub: a === b ? `${toF(a)} °F` : `${toF(a)}–${toF(b)} °F` },
        s: { lbl: "Steep", val: s.val, unit: s.unit, sub: s.sub },
      };
    });
  }
  // The words that go with the tag: a caption when sent as a photo, the description in link previews
  function shareText(tea) {
    const l = withDefaultUnits(() => shortLine(tea));
    return { line: `${l.q} · ${l.t} · ${l.s}`, kind: `${TYPES[tea.type]}${tea.blend ? " blend" : " tea"}${tea.country ? " from " + tea.country : ""}` };
  }
  let shareCache = null;
  function shareFile(tea) {
    if (!window.TeaShare) return Promise.reject(new Error("no renderer"));
    if (!shareCache || shareCache.id !== tea.id) {
      const file = window.TeaShare.render(shareData(tea), "card").then((cv) => window.TeaShare.toBlob(cv))
        .then((blob) => new File([blob], `${tea.id}-tea-encyclopedia.png`, { type: "image/png" }));
      shareCache = { id: tea.id, file };
      file.catch(() => { if (shareCache && shareCache.file === file) shareCache = null; });
    }
    return shareCache.file;
  }
  async function shareTea(tea) {
    const url = shareUrl(tea), st = shareText(tea);
    const text = `${tea.name}: ${st.line}. How to brew it on Tea Encyclopedia: ${url}`;
    if (MOBILE && navigator.share) {
      try {
        const file = await shareFile(tea).catch(() => null);
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: tea.name, text }); // a photo with its caption and the link
        } else {
          await navigator.share({ title: tea.name, text: `${tea.name}: ${st.line}.`, url }); // the link, with its preview
        }
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return; // closed the share sheet
      }
    }
    openSharePanel(tea, url, text);
  }

  // Without a share sheet (computers): the link is copied at once, and a panel shows the tag with more ways to share
  let shareDlg = null, shareObjUrl = null;
  async function copyText(s) {
    try { await navigator.clipboard.writeText(s); return true; } catch { /* below */ }
    const ta = Object.assign(document.createElement("textarea"), { value: s });
    ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch { /* */ }
    ta.remove(); return ok;
  }
  function openSharePanel(tea, url, text) {
    if (!shareDlg) {
      shareDlg = document.createElement("dialog");
      shareDlg.className = "share-dlg"; shareDlg.setAttribute("aria-labelledby", "shareTitle");
      document.body.appendChild(shareDlg);
      shareDlg.addEventListener("close", () => { if (shareObjUrl) { URL.revokeObjectURL(shareObjUrl); shareObjUrl = null; } });
      shareDlg.addEventListener("click", (e) => { if (e.target === shareDlg) shareDlg.close(); }); // tap outside closes
    }
    const canCopyImg = !!(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
    shareDlg.innerHTML = `
      <form method="dialog">
        <h2 id="shareTitle">Share this tea</h2>
        <div class="share-img"><span class="share-wait">Drawing the tag…</span></div>
        <div class="share-link"><input type="text" readonly value="${esc(url)}" aria-label="Link to this tea"><button type="button" class="btn" data-act="link">Copy link</button></div>
        <p class="share-status" role="status"></p>
        <div class="share-acts">
          ${canCopyImg ? '<button type="button" class="btn" data-act="img">Copy image</button>' : ""}
          <button type="button" class="btn" data-act="save">Download image</button>
          <a class="btn" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">WhatsApp</a>
        </div>
        <p class="fine">Pasted in a chat or a post, the link shows this tag as its preview.</p>
        <button class="btn primary" value="close">Done</button>
      </form>`;
    const status = shareDlg.querySelector(".share-status");
    const say = (m) => { status.textContent = m; };
    const file = shareFile(tea);
    file.then((f) => {
      if (!shareDlg.open) return;
      if (shareObjUrl) URL.revokeObjectURL(shareObjUrl);
      shareObjUrl = URL.createObjectURL(f);
      shareDlg.querySelector(".share-img").innerHTML = `<img src="${shareObjUrl}" alt="Tag for ${esc(tea.name)}: ${esc(shareText(tea).line)}">`;
    }).catch(() => { shareDlg.querySelector(".share-img").innerHTML = '<span class="share-wait">The image could not be drawn.</span>'; });
    shareDlg.querySelector(".share-acts").parentElement.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      if (b.dataset.act === "link") {
        if (await copyText(url)) say("Link copied.");
        else { const inp = shareDlg.querySelector(".share-link input"); inp.focus(); inp.select(); say("Press Ctrl+C (⌘C) to copy the selected link."); }
      }
      if (b.dataset.act === "img") {
        try { await navigator.clipboard.write([new ClipboardItem({ "image/png": file })]); say("Image copied."); }
        catch { say("This browser could not copy the image. Download it instead."); }
      }
      if (b.dataset.act === "save") {
        const f = await file.catch(() => null);
        if (!f) return;
        const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(f), download: f.name });
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
    });
    shareDlg.showModal();
    copyText(url).then((ok) => {
      if (ok) { say("Link copied."); return; }
      const inp = shareDlg.querySelector(".share-link input");
      inp.focus(); inp.select();
    });
  }

  // For tools/build_share.py, which makes each tea's link page and preview image
  window.TeaApp = {
    shareList: () => TEAS.map((t) => { const st = shareText(t); return { id: t.id, name: t.name, line: st.line, kind: st.kind, caf: t.caf ? cafLabel(t.caf) : "", data: shareData(t) }; }),
  };

  function setupTimer(tea) {
    const [a, b] = tea.brew.s;
    const base = tea.brew.sLabel ? b : a;
    timer = { total: base, left: base, int: null, running: false };
    const el = app.querySelector("#timer"), clock = app.querySelector("#clock"), go = app.querySelector("#tGo");
    const show = () => {
      const s = Math.max(0, timer.left);
      clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      const bar = app.querySelector("#tBar");
      if (bar) bar.style.width = `${(1 - s / timer.total) * 100}%`;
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
    app.querySelector("#tReset").addEventListener("click", () => {
      clearInterval(timer.int); timer.running = false;
      timer.left = timer.total; el.classList.remove("done"); show(); go.textContent = "Start";
    });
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

  // ---------- Brewing guides (step by step, in 3D) ----------
  const valOf = (x, c) => (typeof x === "function" ? x(c) : x);
  const fmtTemp = ([a, b]) => {
    const conv = (c) => (prefs.temp === "F" ? toF(c) : c);
    return `${a === b ? conv(a) : `${conv(a)}–${conv(b)}`} ${prefs.temp === "F" ? "°F" : "°C"}`;
  };
  const ROAST = /hojicha|houjicha|genmaicha|bancha/i;
  // What a guide needs to know about the tea it is opened for: its own leaf, water and time
  function tutCtx(m, tea) {
    const b = tea.brew, q = qtyParts(tea);
    const ml = b.serving ? b.ml : cupMl(tea);
    const qty = `${q.val} ${q.unit}`;
    const what = b.s ? "leaf" : "matcha";
    const qtyLine = `Use ${qty} of ${what} ${b.serving ? `for one ${ml} ml serving` : `for ${ml} ml of water`}${prefs.qty === "tsp" ? ` (about ${fmtG((b.g * ml) / b.ml)} g)` : ""}`;
    const re = b.re;
    let second = null;
    if (re && re.how === "same") {
      const x = infusions(tea)[1];
      if (x) second = { temp: fmtTemp(x.t), time: x.s === 0 ? "poured at once" : x.sLabel || fmtRange(x.s), now: x.s === 0 };
    }
    // a gaiwan takes much more leaf than a cup, and short infusions: general figures for the method
    const pot = { leafLine: "A 110 ml gaiwan takes about 5 g of black tea or 8 g of rock oolong.", leafChip: "5–8 g", temp: fmtTemp(b.t),
      first: "10–15 s", count: "", rinse: null, more: "Each infusion steeps a little longer than the last; the leaves give several.", src: ["wfcci", "w_gongfu"] };
    const names = [tea.name, ...(tea.aka || []), (tea.guide && tea.guide.label) || ""].join(" ");
    return {
      kind: tea.type, hot: b.t[0] >= 95, tMax: b.t[1], qty, qtyLine, ml, second, pot,
      liquor: m === "matcha" ? "matcha" : m === "mint" ? "mint" : ROAST.test(names) ? "oolong" : tea.type,
      temp: fmtTemp(b.t), time: b.s ? b.sLabel || fmtRange(b.s) : "",
      top: m === "glass" && TUT.topPour(tea),
      rolled: (tea.type === "oolong" && !!(re && !re.gen && re.n === "about 6")) || tea.id === "gunpowder", // its own rolled-oolong plan
    };
  }
  function guideCard(id, tea, big) {
    const M = TUT.M[id];
    return `
      <a class="guide-card${big ? " big" : ""}" href="#/brew/${id}${tea ? "/" + encodeURIComponent(tea.id) : ""}">
        <span class="gc-icon" aria-hidden="true">${TUT.ICON[id]}</span>
        <span class="gc-body">
          <span class="gc-origin">${esc(M.origin)}</span>
          <span class="gc-name">${esc(M.name)}</span>
          <span class="gc-blurb">${esc(big ? M.blurb : M.aka)}</span>
          ${big ? `<span class="gc-for">${esc(M.for)}</span>` : ""}
        </span>
      </a>`;
  }
  function renderBrewMenu() {
    app.innerHTML = `
      <div class="back-row"><a class="back" href="#/teas">${ICON.back} All teas</a></div>
      <div class="d-head"><div>
        <div class="no">Brewing guides</div>
        <h1>How to brew</h1>
        <p class="d-aka">Six ways to make tea, each shown step by step in 3D and sourced like the rest of the ledger. Opened from a tea's page, a guide uses that tea's own leaf, water and time.</p>
      </div></div>
      <div class="guide-grid">${TUT.ORDER.map((id) => guideCard(id, null, true)).join("")}</div>
      ${footer()}`;
  }

  let tutKey = null;
  document.addEventListener("keydown", (e) => {
    if (!tutKey || e.altKey || e.ctrlKey || e.metaKey) return;
    const tg = e.target;
    if (tg && tg.closest && tg.closest("input, select, textarea, dialog")) return;
    tutKey(e);
  });
  function renderTutorial(id, tea) {
    const M = TUT.M[id], ex = !tea, t = tea || BY_ID[M.example];
    const c = tutCtx(id, t);
    const steps = M.steps.filter((st) => !st.when || st.when(c)).map((st) => ({
      id: st.id, title: valOf(st.title, c), text: valOf(st.text, c), src: valOf(st.src, c) || [], chip: st.chip ? valOf(st.chip, c) || "" : "",
    }));
    const order = [];
    const add = (sid) => { if (SOURCES[sid] && !order.includes(sid)) order.push(sid); };
    steps.forEach((st) => st.src.forEach(add));
    (M.notes || []).forEach((n) => n.src.forEach(add));
    const num = Object.fromEntries(order.map((sid, i) => [sid, i + 1]));
    const refs = (ids) => ids.map((sid) => num[sid]).filter(Boolean).sort((a, b) => a - b).map((n) => `<a href="#src-${n}" class="ref">[${n}]</a>`).join("");
    const others = tea ? TUT.methodsFor(tea).filter((x) => x !== id) : TUT.ORDER.filter((x) => x !== id);
    const users = TEAS.filter((x) => TUT.methodsFor(x)[0] === id);
    const shown = users.filter((x) => !x.listed).concat(users.filter((x) => x.listed && !x.blend)).slice(0, 12);

    app.innerHTML = `
      <div class="back-row"><a class="back" href="${tea ? `#/tea/${encodeURIComponent(tea.id)}` : "#/brew"}">${ICON.back} ${tea ? esc(tea.name) : "All brewing guides"}</a>
        ${tea ? `<a class="guide-link" href="#/brew">All guides</a>` : ""}</div>
      <div class="d-head tut-head"><div>
        <div class="no">Brewing guide · ${esc(M.origin)}</div>
        <h1>${esc(M.name)}</h1>
        <p class="d-aka">${esc(M.aka)}</p>
      </div><span class="tut-icon" aria-hidden="true">${TUT.ICON[id]}</span></div>
      <a class="tut-for" href="#/tea/${encodeURIComponent(t.id)}">
        <span class="tf-lbl">${ex ? "Example" : "For"}</span>
        <span class="tf-name">${esc(t.name)}</span>
        <span class="tf-k">${esc([c.qty, c.temp, c.time].filter(Boolean).join(" · "))}</span>
      </a>
      ${ex ? `<p class="note-gen tut-ex">The figures are this example's. Opened from a tea's page, the guide uses that tea's own.</p>` : ""}
      <div class="tut-stage-wrap">
        <div class="stage tut-stage" id="stage">
          <div class="stage-fallback" aria-hidden="true">${TUT.ICON[id]}</div>
          <span class="stage-chip" id="stChip" hidden></span>
          <span class="stage-count" id="stCount"></span>
          <span class="stage-bar" aria-hidden="true"><i id="stBar"></i></span>
        </div>
        <div class="tut-now" aria-live="polite">
          <div class="no" id="stNo"></div>
          <h2 id="stTitle"></h2>
          <p id="stText"></p>
        </div>
        <div class="tut-ctrls">
          <button type="button" class="btn" id="stPrev" aria-label="Previous step">‹ Back</button>
          <button type="button" class="btn" id="stPlay"></button>
          <button type="button" class="btn" id="stReplay" aria-label="Play this step again" title="Play this step again">↺</button>
          <button type="button" class="btn primary" id="stNext">Next ›</button>
        </div>
      </div>

      <section class="block">
        <h2>All steps</h2>
        <ol class="tut-steps">${steps.map((st, i) => `
          <li data-i="${i}"><button type="button" class="ts-go" data-i="${i}"><span class="ts-n">${i + 1}</span>${esc(st.title)}</button>
            <p>${esc(st.text)} ${refs(st.src)}</p></li>`).join("")}
        </ol>
      </section>

      ${(M.notes || []).length ? `
      <section class="block">
        <h2>Variation</h2>
        <ul class="alts">${M.notes.map((n) => `<li>${esc(n.t)} ${refs(n.src)}</li>`).join("")}</ul>
      </section>` : ""}

      ${others.length ? `
      <section class="block">
        <h2>${tea ? "Also for this tea" : "Other guides"}</h2>
        <div class="guide-cards">${others.map((g) => guideCard(g, tea)).join("")}</div>
      </section>` : ""}

      ${users.length ? `
      <section class="block">
        <h2>Brewed this way</h2>
        <p class="map-note">${users.length} ${users.length === 1 ? "tea opens" : "teas open"} this guide first, among them:</p>
        <div class="tea-chips">${shown.map((x) => `<a href="#/brew/${id}/${encodeURIComponent(x.id)}"><span class="dot ${x.type}"></span>${esc(x.name)}</a>`).join("")}</div>
      </section>` : ""}

      <section class="block">
        <h2>Sources</h2>
        <ol class="sources">${order.map((sid) => `
          <li id="src-${num[sid]}"><span class="kind ${SOURCES[sid].kind}">${KIND_LABEL[SOURCES[sid].kind]}</span>[${num[sid]}]
            <a href="${esc(SOURCES[sid].url)}" target="_blank" rel="noopener">${esc(SOURCES[sid].name)}</a></li>`).join("")}
        </ol>
        <p class="note-gen">The leaf, water and time in each step come from the tea's own page and its sources.</p>
      </section>
      ${footer()}`;

    const $ = (s) => app.querySelector(s);
    const n = steps.length, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let i = Math.min(ui.tutStep && ui.tutStep.id === id ? ui.tutStep.i : 0, n - 1), playing = !still;
    const durOf = (st) => (stage ? stage.dur(st.id) : 6);
    const setPlay = () => { const b = $("#stPlay"); b.textContent = playing ? "Pause" : i === n - 1 ? "Play all" : "Play"; b.setAttribute("aria-pressed", String(playing)); };
    const bar = $("#stBar");
    function schedule() {
      clearTimeout(tutTimer);
      bar.style.transition = "none"; bar.style.width = playing ? "0%" : "100%"; void bar.offsetWidth;
      if (!playing) return;
      const d = durOf(steps[i]);
      bar.style.transition = `width ${d}s linear`; bar.style.width = "100%";
      tutTimer = setTimeout(() => { if (i < n - 1) show(i + 1); else { playing = false; setPlay(); } }, (d + 1.4) * 1000);
    }
    function show(k) {
      i = Math.max(0, Math.min(n - 1, k)); ui.tutStep = { id, i };
      const st = steps[i];
      $("#stNo").textContent = `Step ${i + 1} of ${n}`;
      $("#stTitle").textContent = st.title;
      $("#stText").innerHTML = `${esc(st.text)} ${refs(st.src)}`;
      $("#stCount").textContent = `${i + 1} / ${n}`;
      const chip = $("#stChip"); chip.hidden = !st.chip; chip.textContent = st.chip;
      $("#stPrev").disabled = i === 0; $("#stNext").disabled = i === n - 1;
      app.querySelectorAll(".tut-steps li").forEach((li) => li.toggleAttribute("data-on", +li.dataset.i === i));
      if (stage) stage.step(st.id);
      setPlay(); schedule();
    }
    $("#stPrev").addEventListener("click", () => show(i - 1));
    $("#stNext").addEventListener("click", () => show(i + 1));
    $("#stReplay").addEventListener("click", () => { if (stage) stage.replay(); schedule(); });
    $("#stPlay").addEventListener("click", () => { playing = !playing; if (playing && i === n - 1) { show(0); return; } setPlay(); schedule(); });
    app.querySelectorAll(".ts-go").forEach((b) => b.addEventListener("click", () => {
      show(+b.dataset.i);
      $(".tut-stage-wrap").scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
    }));
    tutKey = (e) => { if (e.key === "ArrowRight") show(i + 1); else if (e.key === "ArrowLeft") show(i - 1); };
    show(i);
    mountStage($("#stage"), M.scene, { kind: c.kind, liquor: c.liquor, hot: c.hot, top: c.top, rolled: c.rolled }, () => show(i));
  }

  // ---------- Landing ----------
  const FEATURED = ["gyokuro", "darjeeling-chamong-ff-op", "tie-guan-yin", "silver-needle", "longjing", "puerh-shou", "matcha", "earl-grey"];
  const KIND_ORDER = ["white", "green", "yellow", "oolong", "black", "dark", "herbal"];
  function renderLanding() {
    const countries = new Set(TEAS.flatMap((t) => String(t.country || "").split(/\s*·\s*/)).filter((x) => x && x !== "Blend")).size;
    const byKind = KIND_ORDER.map((k) => ({ k, n: TEAS.filter((t) => t.type === k).length })).filter((x) => x.n);
    const srcKinds = ["official", "producer", "industry", "study", "reference"].map((k) => ({ k, n: Object.values(SOURCES).filter((s) => s.kind === k).length }));
    const feat = FEATURED.map((id) => BY_ID[id]).filter(Boolean);
    app.innerHTML = `
      <section class="lp-hero">
        <div class="lp-copy">
          <div class="lp-head">
            <div class="no">A ledger of ${TEAS.length} teas from ${countries} countries</div>
            <h1>Tea Encyclopedia</h1>
            <p class="lp-lede">How much leaf, what temperature and how long. Every figure names its source, from Japan's tea chambers to the gardens of Darjeeling.</p>
          </div>
          <form class="lp-search" id="lpSearch" role="search">
            <label class="search">${ICON.search}
              <input id="lpQ" type="search" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="Search a tea, a country, a kind…" aria-label="Search teas">
            </label>
            <button class="btn primary" type="submit">Search</button>
          </form>
          <div class="lp-cta">
            <a class="btn" href="#/teas">Open the ledger</a>
            <a class="btn" href="#/brew">${ICON.guide} Brewing guides</a>
          </div>
        </div>
        <div class="lp-art">
          <div class="lp-sun" aria-hidden="true"></div>
          <div class="stage lp-stage" id="heroStage"><div class="stage-fallback" aria-hidden="true">${TUT.ICON.western}</div></div>
          <p class="lp-hint" aria-hidden="true">Drag to turn the table</p>
        </div>
      </section>

      <section class="lp-band lp-three">
        <div class="lp-text">
          <h2 class="lp-h">Three numbers for every tea</h2>
          <p>Leaf, water and steeping time, scaled to your cup, in grams or teaspoons and °C or °F. A timer sits under them, and teas that brew more than once step through each infusion.</p>
          <div class="lp-pick" role="group" aria-label="Example teas">${feat.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="${i === 0}">${esc(t.name.replace(/\s*\(.*\)$/, ""))}</button>`).join("")}</div>
        </div>
        <div class="lp-card">
          <div class="label-card" id="lpCard"></div>
          <a class="lp-open" id="lpOpen" href="#/teas">Open this tea ›</a>
        </div>
      </section>

      <section class="lp-band">
        <h2 class="lp-h">${TEAS.length} teas, one square each</h2>
        <p class="lp-sub">From the palest whites to dark, fermented pu-erh, and the herbal infusions after them. Tap a kind to see its teas.</p>
        <div class="lp-kinds" id="lpKinds">${byKind.map(({ k, n }, r) => `
          <a class="lk" href="#/teas" data-type="${k}">
            <span class="lk-head"><span class="dot ${k}"></span>${TYPES[k]} <i>${n}</i></span>
            <span class="lk-sq ${k}" style="--r:${r}">${"<b></b>".repeat(n)}</span>
          </a>`).join("")}
        </div>
      </section>

      <section class="lp-band">
        <h2 class="lp-h">Brew it step by step</h2>
        <p class="lp-sub">Six ways to make tea, drawn in 3D: the Japanese kyusu, a bowl of matcha, gongfu cha in a gaiwan, green tea in a glass, Maghrebi mint tea and the everyday teapot. Each tea links to the ones that suit it.</p>
        <div class="guide-grid">${TUT.ORDER.map((id) => guideCard(id, null, false)).join("")}</div>
      </section>

      <section class="lp-band lp-src">
        <div>
          <h2 class="lp-h">Every figure has a source</h2>
          <p class="lp-sub">Values come first from official tea bodies, then producers, industry associations and studies. Where only a guideline for the whole kind of tea exists, the value is marked <b class="gen-mark">*</b>.</p>
        </div>
        <ul class="lp-kinds-src">${srcKinds.filter((x) => x.n).map(({ k, n }) => `<li><b>${n}</b><span class="kind ${k}">${KIND_LABEL[k]}</span></li>`).join("")}</ul>
      </section>

      <section class="lp-band lp-feats">
        <div class="lf">${ICON.time}<h3>A timer for each tea</h3><p>Start it from the brewing card. It rings and vibrates when the leaves are ready.</p></div>
        <div class="lf">${ICON.star}<h3>Quick access</h3><p>Star the teas you drink and they stay at the top of the list, saved on this device.</p></div>
        <div class="lf"><svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M10 18.5h4"/></svg><h3>On your phone</h3><p>Install it from Settings: it opens full screen and works without a connection.</p></div>
      </section>

      <section class="lp-band lp-start">
        <div>
          <h2 class="lp-h">Open straight to the list?</h2>
          <p class="lp-sub">Choose where the app starts. This page stays a tap away in the footer, and the choice is also in Settings.</p>
        </div>
        <div class="seg" data-pref="start" role="group" aria-label="Start page">
          <button type="button" value="landing">This welcome page</button>
          <button type="button" value="list">The tea list</button>
        </div>
      </section>
      ${footer()}`;

    // search: carries the words to the list
    app.querySelector("#lpSearch").addEventListener("submit", (e) => {
      e.preventDefault();
      ui.q = app.querySelector("#lpQ").value.trim(); ui.type = "all"; ui.limit = PAGE; ui.scroll = 0;
      location.hash = "#/teas";
    });
    app.querySelectorAll(".lk").forEach((a) => a.addEventListener("click", () => { ui.type = a.dataset.type; ui.q = ""; ui.limit = PAGE; ui.scroll = 0; ui.view = "list"; }));
    app.querySelector('.seg[data-pref="start"]').addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      prefs.start = b.value; savePrefs(); syncStartSeg();
      toast(b.value === "list" ? "The app will open on the tea list" : "The app will open on this page");
    });
    syncStartSeg();

    // the brewing card, cycling through a few teas
    let fi = 0;
    const card = app.querySelector("#lpCard");
    const showTea = (k, anim) => {
      fi = k; const t = feat[k];
      const q = qtyParts(t), tp = tempParts(t), s = timeParts(t);
      card.innerHTML = `
        <div class="label-head">${esc(t.name)}</div>
        <div class="stats">
          <div class="stat"><div class="lbl">Leaf</div><div class="val">${esc(q.val)}<small> ${esc(q.unit)}</small></div><div class="sub">${esc(q.sub)}</div></div>
          <div class="stat"><div class="lbl">Water</div><div class="val">${esc(tp.val)}<small>${esc(tp.unit)}</small></div><div class="sub">${esc(tp.sub)}</div></div>
          <div class="stat"><div class="lbl">Steep</div><div class="val">${esc(s.val)}<small> ${esc(s.unit)}</small></div><div class="sub">${esc(s.sub)}</div></div>
        </div>
        <div class="label-foot">${esc(t.region || t.country || "")}</div>`;
      if (anim) card.querySelectorAll(".val, .label-head").forEach((el, j) => { el.style.animationDelay = `${j * 70}ms`; el.classList.add("press"); });
      app.querySelector("#lpOpen").href = `#/tea/${encodeURIComponent(t.id)}`;
      app.querySelectorAll(".lp-pick button").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.i === k)));
    };
    showTea(0, false);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cycle = () => { clearInterval(cycleTimer); if (!still) cycleTimer = setInterval(() => showTea((fi + 1) % feat.length, true), 4200); };
    app.querySelector(".lp-pick").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { showTea(+b.dataset.i, true); cycle(); } });
    cycle();

    // the squares ripple once when they come into view
    const kinds = app.querySelector("#lpKinds");
    if (!still && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { kinds.classList.add("ripple"); io.disconnect(); } }, { threshold: 0.3 });
      io.observe(kinds);
    }
    mountStage(app.querySelector("#heroStage"), "hero", {});
  }
  function syncStartSeg() {
    document.querySelectorAll('.seg[data-pref="start"] button').forEach((b) => b.setAttribute("aria-pressed", String(prefs.start === b.value)));
  }

  // ---------- Footer ----------
  function footer() {
    return `
      <footer class="foot">
        <p><b>About the data.</b> Brewing values come from official and regional tea bodies, tea producers and industry associations wherever possible; every tea lists its sources, and values marked <b>*</b> are general guidance for the tea's category. Treat them as starting points and adjust to taste.</p>
        <p><a href="#/brew">Brewing guides</a>: six ways to make tea, step by step in 3D. <a href="#/grades">Grade letters explained</a>: what OP, FOP, TGFOP1 and the rest mean. <a href="#/welcome">Welcome page</a>.</p>
        <p>Your saved teas and unit settings are stored only on this device.</p>
      </footer>`;
  }

  // ---------- Settings dialog ----------
  const dlg = document.getElementById("settings");
  function syncDialog() {
    dlg.querySelectorAll(".seg[data-pref]").forEach((seg) => seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(prefs[seg.dataset.pref]) === b.value)));
  }
  let dlgPrefs = "";
  dlg.querySelectorAll(".seg[data-pref] button").forEach((b) => b.addEventListener("click", () => {
    prefs[b.parentElement.dataset.pref] = b.value; savePrefs(); syncDialog();
  }));
  document.getElementById("settingsBtn").addEventListener("click", () => { syncDialog(); dlgPrefs = JSON.stringify(prefs); dlg.showModal(); });
  dlg.addEventListener("close", () => {
    if (JSON.stringify(prefs) === dlgPrefs) return; // nothing changed: leave the page as it is
    if (page === "landing") { syncStartSeg(); return; }
    ui.scroll = window.scrollY; route();
  });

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
