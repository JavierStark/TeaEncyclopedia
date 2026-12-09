/*
 * Tea Encyclopedia — brewing guides (step by step, drawn in 3D by js/stage3d.js)
 *
 * Every step names its sources (ids in TEA_DATA.SOURCES). Step text is written from a context `c` built from the
 * tea the guide was opened from (its own leaf, water and time), or from the guide's example tea.
 *   c.qty, c.qtyLine, c.temp, c.time, c.ml, c.hot (boiling water), c.second (2nd brew), c.pot (teapot plan),
 *   c.top (top-pouring, for downy buds such as Biluochun), c.kind (type of tea)
 */
window.TEA_TUTORIALS = (function () {
  const ICON = {
    western: '<svg viewBox="0 0 64 64"><path d="M14 30c0-8 8-13 18-13s18 5 18 13v6c0 9-8 15-18 15S14 45 14 36z"/><path d="M24 17c0-4 4-6 8-6s8 2 8 6"/><circle cx="32" cy="9" r="2"/><path d="M50 30c5-2 8 1 7 5-1 3-4 4-7 4"/><path d="M14 29l-6-9 4-1M20 51h24"/><path d="M16 36h32" class="b"/></svg>',
    kyusu: '<svg viewBox="0 0 64 64"><path d="M16 30c0-5 7-9 16-9s16 4 16 9v4c0 8-7 13-16 13s-16-5-16-13z"/><path d="M24 21c1-3 4-5 8-5s7 2 8 5"/><path d="M47 33l9-6M16 33l-8-3"/><path d="M33 30l16-12" class="h"/><path d="M20 47h24"/></svg>',
    matcha: '<svg viewBox="0 0 64 64"><path d="M8 34h40c0 10-8 17-20 17S8 44 8 34z"/><path d="M16 51h24"/><path d="M14 34c2-3 8-4 14-4s12 1 14 4" class="b"/><path d="M52 10v12M48 22c0 6 2 12 4 12s4-6 4-12zM50 26l-1 8M54 26l1 8M52 26v8"/></svg>',
    gongfu: '<svg viewBox="0 0 64 64"><path d="M12 40h28"/><path d="M15 40c0-9 5-15 11-15s11 6 11 15"/><path d="M14 25h24"/><path d="M26 25c0-3-2-4-2-6h4c0 2-2 3-2 6"/><path d="M44 30h10v14c0 3-2 5-5 5s-5-2-5-5z"/><path d="M54 32l4-2"/><path d="M8 50h50" class="b"/><path d="M14 55h8M30 55h8M46 55h8"/></svg>',
    glass: '<svg viewBox="0 0 64 64"><path d="M20 8h24l-3 46H23z"/><path d="M22 24h20" class="b"/><path d="M28 44c2-4 6-5 8-2M30 34c1-3 4-4 6-2M27 52c2-3 5-3 7-1"/><path d="M18 58h28"/></svg>',
    mint: '<svg viewBox="0 0 64 64"><path d="M16 46c0-9 6-14 14-14s14 5 14 14H16z"/><path d="M22 32l8-12 8 12"/><circle cx="30" cy="17" r="2"/><path d="M44 42c6 0 9-8 14-16"/><path d="M16 42l-5-6"/><path d="M14 51h32"/><path d="M50 40h8l-1 14h-6z" class="b"/></svg>',
  };

  // Text helpers
  const per = (c) => c.qtyLine;

  const M = {
    western: {
      name: "Western teapot", aka: "A pot, a cup or a mug", origin: "Britain and the tea trade",
      blurb: "Leaf in, hot water on, a few minutes, then strain. The everyday method for black teas, blends and herbal infusions.",
      for: "Black teas, flavoured blends, rooibos and herbal infusions; any tea brewed by the cup.",
      example: "assam-orthodox", scene: "western",
      steps: [
        { id: "boil", title: "Freshly drawn water, brought to the boil", chip: (c) => c.temp, src: ["tia"],
          text: (c) => `Fill the kettle with fresh cold water and boil only what you need. ${c.hot ? `This tea takes it at ${c.temp}.` : `This tea takes it a little below the boil, at ${c.temp}.`}` },
        { id: "leaf", title: "Measure the leaf", chip: (c) => c.qty, src: ["tia"],
          text: (c) => `${per(c)}. The usual measure is one rounded teaspoon of loose tea, or one tea bag, for each cup.` },
        { id: "pour", title: "Pour the water onto the leaves", chip: (c) => c.temp, src: ["tia"],
          text: (c) => `Pour the water at ${c.temp} straight onto the leaves, and put the lid on.` },
        { id: "steep", title: "Let it brew", chip: (c) => c.time, src: ["tia"],
          text: (c) => `Brew for ${c.time} before pouring. Most black teas take 3–4 minutes; smoky Lapsang Souchong 4–5.` },
        { id: "serve", title: "Strain, and stop the brewing", src: ["tia"],
          text: () => "Pour through a strainer into the cups, or lift out the infuser or tea bag, so the leaves stop brewing." },
        { id: "milk", title: "Milk last, if you take it", src: ["tia"], when: (c) => c.kind === "black",
          text: () => "Brewing in a mug? The UK Tea & Infusions Association's advice is milk in last, after the tea has brewed." },
      ],
    },
    kyusu: {
      name: "Japanese kyusu", aka: "急須 · sencha, gyokuro, hojicha", origin: "Japan",
      blurb: "Cool the water in the cups, steep briefly, then pour a little into each cup in turn, to the last drop.",
      for: "Japanese green teas: sencha, fukamushi, gyokuro, tamaryokucha, kukicha, bancha, hojicha and genmaicha.",
      example: "sencha-kagoshima", scene: "kyusu",
      steps: [
        { id: "cool", chip: (c) => c.temp,
          title: (c) => (c.hot ? "Boiling water, straight from the kettle" : "Boil, then cool the water in the cups"),
          src: (c) => (c.hot ? ["kago"] : c.tMax <= 60 ? ["uji", "horii"] : ["uji", "kago"]),
          text: (c) => c.hot
            ? `Bring the water to a full boil. Hojicha, bancha and genmaicha are brewed with boiling water, so there is no cooling.`
            : `Bring the water to a full boil, then pour it into the cups you will serve: that measures the water and warms the cups. Each pour from one vessel to another cools it by about 5–10 °C; this tea wants ${c.temp}.${c.tMax <= 60 ? " For gyokuro, pour back and forth a few more times: about four pours bring it down to 40 °C." : ""}` },
        { id: "leaf", title: "Leaf into the kyusu", chip: (c) => c.qty, src: ["kago", "uji"],
          text: (c) => `${per(c)}. Kagoshima's guide puts it as 10 g, about two heaped tablespoons, for five cups.` },
        { id: "fill", chip: (c) => c.temp, src: ["kago", "uji"],
          title: (c) => (c.hot ? "Pour in the boiling water" : "Water from the cups into the pot"),
          text: (c) => (c.hot ? "Pour the boiling water straight onto the leaves." : "Pour the cooled water from the cups into the kyusu.") },
        { id: "wait", title: "Wait, without shaking the pot", chip: (c) => c.time, src: ["horii", "kago"],
          text: (c) => `Lid on, and steep ${c.time}. Leave the pot still while it brews.` },
        { id: "alternate", title: "A little into each cup, in turn", src: ["uji", "kago", "horii"],
          text: () => "Go back and forth along the cups, a little at a time, so every cup ends up equally strong." },
        { id: "last", title: "To the very last drop", src: ["kago", "uji"],
          text: (c) => `Pour out every drop, leaving none in the pot. ${c.hot ? "It is best drunk hot, at about 80 °C." : "Sencha is best drunk at 50–70 °C."}` },
        { id: "again", title: "The second brew", chip: (c) => c.second && c.second.temp, src: ["maff", "kago"], when: (c) => !!c.second,
          text: (c) => c.second.now
            ? `Same leaves, ${c.second.temp}, poured at once without steeping. After the second brew, use fresh leaves.`
            : `Same leaves, ${c.second.temp}, ${c.second.time}: later brews take slightly hotter water and a shorter wait.` },
      ],
    },
    matcha: {
      name: "Matcha (usucha)", aka: "抹茶 · 薄茶 · thin tea, whisked in a bowl", origin: "Japan",
      blurb: "Sift, scoop, add water and whisk to a fine froth. The whole leaf is drunk, so nothing is left to brew again.",
      for: "Matcha and other powdered green teas.",
      example: "matcha", scene: "matcha",
      steps: [
        { id: "warm", title: "Warm the bowl", src: ["horii"],
          text: () => "Pour hot water into the chawan to warm it, then pour it out and wipe the bowl dry." },
        { id: "sift", title: "Sift the matcha", src: ["horii"],
          text: () => "Sift it over the bowl: matcha that isn't sifted forms clumps." },
        { id: "scoop", title: "Two scoops", chip: (c) => c.qty, src: ["uji"],
          text: (c) => `${per(c)}: two scoops with the bamboo chashaku come to about 1.7 g.` },
        { id: "water", title: "Add the water", chip: (c) => c.temp, src: ["uji", "horii"],
          text: (c) => `${c.ml} ml at ${c.temp}, about a third of the bowl.` },
        { id: "whisk", title: "Whisk from the wrist", src: ["uji", "horii"],
          text: () => "Mix slowly at first, then whisk briskly, moving the wrist back and forth, until the surface is foamy all over." },
        { id: "finish", title: "Smooth it, and lift the whisk slowly", src: ["uji"],
          text: () => "Finish with a gentle stroke across the surface and lift the whisk out slowly. The froth should be fine and even." },
      ],
      notes: [{ t: "Koicha, the thick tea: 4 g of matcha with 40 ml at 90 °C, added in two halves and kneaded with the whisk until no lumps are left.", src: ["horii"] }],
    },
    gongfu: {
      name: "Gongfu cha (gaiwan)", aka: "功夫茶 · short infusions in a small vessel", origin: "China and Taiwan",
      blurb: "A lot of leaf in a small gaiwan or pot, short infusions, every drop poured off each time, and many rounds.",
      for: "Oolongs, pu-erh and dark teas, and Chinese and Himalayan black teas; any tea that offers the teapot style.",
      example: "tie-guan-yin", scene: "gongfu",
      steps: [
        { id: "warm", title: "Warm everything", src: ["w_gongfu"],
          text: () => "Pour hot water into the gaiwan to heat it, then through the pitcher and into the cups, and empty them over the tray." },
        { id: "leaf", title: "Add the leaf", chip: (c) => c.pot.leafChip, src: (c) => c.pot.src,
          text: (c) => c.pot.leafLine },
        { id: "rinse", title: "A quick rinse", chip: (c) => c.pot.rinse, src: ["w_gongfu", "w_puer"],
          text: (c) => `Cover the leaves with hot water and pour it away at once${c.pot.rinse ? ` (${c.pot.rinse})` : ""}. Common with pu-erh and oolong, and optional.` },
        { id: "brew", title: "First infusion", chip: (c) => c.pot.first, src: (c) => c.pot.src,
          text: (c) => `Water at ${c.pot.temp}, lid on, ${c.pot.first}.` },
        { id: "decant", title: "Pour off every drop", src: ["w_gongfu"],
          text: () => "Hold the lid slightly open as a strainer and empty the gaiwan into the pitcher (gong dao bei): the leaves stop steeping, and every cup gets the same tea." },
        { id: "cups", title: "Share it out", src: ["w_gongfu"],
          text: () => "Pour from the pitcher into the small cups, usually 25–100 ml each." },
        { id: "again", title: "Again, a little longer each time", chip: (c) => c.pot.count, src: (c) => c.pot.src,
          text: (c) => c.pot.more },
      ],
    },
    glass: {
      name: "Green tea in a glass", aka: "玻璃杯 · Longjing, Biluochun and other spring greens", origin: "China",
      blurb: "Water below the boil, the leaves added before or after part of it, then watched as they open and sink.",
      for: "Chinese green and yellow teas, and white teas; Biluochun and other downy buds go in after the water.",
      example: "longjing", scene: "glass",
      steps: [
        { id: "water", title: "Water below the boil", chip: (c) => c.temp, src: ["tideNews", "wfcci"],
          text: (c) => `${c.temp} for this tea. Tender spring buds don't take boiling water: most spring teas are brewed at 85–90 °C and never above 95 °C, and green and yellow teas often at 80–85 °C.` },
        { id: "first", src: ["tideNews"], chip: (c) => (c.top ? "7/10" : "1/3"),
          title: (c) => (c.top ? "Fill the glass to seven-tenths" : "A little water first"),
          text: (c) => (c.top
            ? "Fine, downy buds such as Biluochun go in after the water (top-pouring), so the water doesn't knock them about: fill the glass about seven-tenths first."
            : "For flat or firm leaf such as Longjing (middle-pouring), pour in a little water first.") },
        { id: "leaf", src: ["tideNews"], chip: (c) => c.qty,
          title: (c) => (c.top ? "Drop the leaves on top" : "Add the leaves and let them soak"),
          text: (c) => `${per(c)}. ${c.top ? "Sprinkle them onto the water and let them sink by themselves." : "Drop them in so they soak in the first water."}` },
        { id: "top", title: "Top up to seven-tenths", src: ["tideNews"], when: (c) => !c.top, chip: () => "7/10",
          text: () => "Then add water until the glass is about seven-tenths full." },
        { id: "watch", title: "Watch the leaves", src: ["tideNews", "wfcci"],
          text: () => "This is what the glass is for: you can see the leaves unfold, and the colour of the tea shows when it is ready." },
        { id: "drink", title: "Drink it fresh", src: ["tideNews"],
          text: () => "Don't leave it steeping for long: spring tea turns bitter and astringent." },
      ],
    },
    mint: {
      name: "Maghrebi mint tea", aka: "أتاي · atay, Moroccan mint tea", origin: "Morocco and the Maghreb",
      blurb: "Gunpowder green tea, fresh mint and sugar, brewed with boiling water and poured from high above.",
      for: "Gunpowder green tea and mint green blends.",
      example: "gunpowder", scene: "mint",
      steps: [
        { id: "rinse", title: "Rinse the tea", src: ["w_mint"],
          text: () => "Put the gunpowder green tea in the pot, pour on a little boiling water and pour it away." },
        { id: "mint", title: "Mint and sugar", src: ["w_mint"],
          text: () => "Add fresh mint leaves and sugar. The proportions, and the brewing time, vary widely from house to house." },
        { id: "boil", title: "Boiling water", chip: () => "100 °C", src: ["w_mint"],
          text: () => "Fill the pot with boiling water, as is done in the Maghreb, and let it brew." },
        { id: "high", title: "Pour from high above", src: ["w_mint"],
          text: () => "Pour into small glasses from high above them." },
        { id: "three", title: "Three servings", chip: () => "×3", src: ["w_mint"],
          text: () => "The leaves stay in the pot while the tea is drunk, and it is traditionally served three times." },
      ],
    },
  };
  const ORDER = ["western", "kyusu", "matcha", "gongfu", "glass", "mint"];

  // Which guides apply to a tea, best first
  const JP = /\b(sencha|gyokuro|hojicha|houjicha|genmaicha|bancha|kukicha|tamaryokucha|kabusecha|japanese|kagoshima|uji|shizuoka|yame)\b/i;
  const MINT = /\b(mint|menta|moroccan|marroqu|tuareg|touareg|maghreb|moruno)\b/i;
  const TOP = /bi ?luo ?chun|pi lo chun|xinyang|maojian/i;
  function methodsFor(t) {
    const names = [t.name, ...(t.aka || []), ...(t.names || []), (t.guide && t.guide.label) || ""].join(" ");
    if (t.type === "green" && !t.brew.s) return ["matcha"];
    const m = [];
    const jp = t.type === "green" && (/Japan/.test(t.country || "") || JP.test(names));
    if (t.type === "green" && (t.id === "gunpowder" || MINT.test(names))) m.push("mint");
    if (jp) m.push("kyusu");
    else if (!t.blend && ["green", "yellow", "white"].includes(t.type)) m.push("glass");
    if (!t.blend && ["oolong", "dark"].includes(t.type)) m.push("gongfu");
    if (!jp || t.blend) m.push("western");
    if (!t.blend && t.brew.re && t.brew.re.how === "pot" && !m.includes("gongfu")) m.push("gongfu");
    return [...new Set(m)];
  }
  const topPour = (t) => TOP.test([t.name, ...(t.aka || [])].join(" "));

  return { M, ORDER, ICON, methodsFor, topPour };
})();
