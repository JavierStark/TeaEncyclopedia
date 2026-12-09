/*
 * Tea Encyclopedia — brewing guides (step by step, drawn in 3D by js/stage3d.js)
 *
 * Every step names its sources (ids in TEA_DATA.SOURCES). Step text is written from a context `c` built from the
 * tea the guide was opened from (its own leaf, water and time), or from the guide's example tea.
 *   c.qty, c.qtyLine, c.temp, c.time, c.ml, c.hot (boiling water), c.second (2nd brew), c.pot (gaiwan figures),
 *   c.top (top-pouring, for downy buds such as Biluochun), c.kind (type of tea)
 */
window.TEA_TUTORIALS = (function () {
  const ICON = {
    western: '<svg class="gi" viewBox="0 0 64 64"><path class="s" d="M27 12c-2-3 2-4 0-7M33 13c-2-3 2-4 0-7"/><path d="M10 33c-6 0-8 4-7 8s5 5 8 4"/><path class="w" d="M41 35c5-1 7-6 11-11l2.5 1.5c-3 6-6 12-12 15z"/><path class="w" d="M9 37c0-10 8-15 18-15s18 5 18 15c0 9-7 15-18 15S9 46 9 37z"/><path class="b" d="M10 40c8 3 26 3 34 0"/><path class="w" d="M17 23c2-4 6-5 10-5s8 1 10 5"/><circle class="w" cx="27" cy="15.6" r="2.4"/><path class="w" d="M41 55.5c2 1.5 18 1.5 21 0"/><path class="w" d="M43 45h17c0 6-3.5 9-8.5 9S43 51 43 45z"/><path class="t" d="M44.5 46h14c-.4 1.2-3 2-7 2s-6.6-.8-7-2z"/><path d="M60 47c3 0 3.5 4 0 5"/></svg>',
    kyusu: '<svg class="gi" viewBox="0 0 64 64"><path class="s" d="M27 13c-2-3 2-4 0-7"/><path class="hf" d="M40 33l14-12.5c1.6-1.4 3.8-1.2 5 .3s1 3.6-.6 4.9L44.6 38z"/><path class="w" d="M13 36c-4-.5-7-3-9-6.5l2.6-1.4c1.6 2.4 4 3.9 6.9 4.2z"/><path class="w" d="M11 38c0-8 8-12 17-12s17 4 17 12-7 13-17 13-17-5-17-13z"/><path d="M18 50l-1 3h22l-1-3"/><path class="w" d="M18 27c2-3.5 6-4.6 10-4.6s8 1.1 10 4.6"/><path class="w" d="M26 22.4c0-2.6 1-3.6 2-3.6s2 1 2 3.6"/><path class="b" d="M12 39c7 2.5 25 2.5 32 0"/><path class="w" d="M48 42h11l-1 11.5c0 .8-.6 1.5-1.5 1.5h-6c-.9 0-1.5-.7-1.5-1.5z"/><path class="t" d="M48.6 44h9.8l-.2 2.2h-9.4z"/></svg>',
    matcha: '<svg class="gi" viewBox="0 0 64 64"><path class="s" d="M19 24c-2-3 2-4 0-7M26 24c-2-3 2-4 0-7"/><path class="w" d="M3 33h40c0 11-8.5 18-20 18S3 44 3 33z"/><path class="g" d="M5 33c1.5-1.8 8.5-2.8 18-2.8s16.5 1 18 2.8c-1.5 1.8-8.5 2.8-18 2.8S6.5 34.8 5 33z"/><path d="M3 33c2-2 10-3.2 20-3.2S41 31 43 33"/><path d="M15 50.5l1 3.5h14l1-3.5"/><path class="b" d="M6 39c8 3 26 3 34 0"/><path class="w" d="M50.5 7h4.5v21h-4.5z"/><path class="w" d="M50.5 28c-5 2.5-7.5 8-6.8 14.5.4 2 2.4 4 4.5 4.5h8.6c2.1-.5 4.1-2.5 4.5-4.5.7-6.5-1.8-12-6.8-14.5z"/><path d="M48.5 31.5c-2.2 3.4-2.8 8-1.6 13M51 30.5c-1.4 4-1.6 10-.4 16M54.5 30.5c1.4 4 1.6 10 .4 16M57 31.5c2.2 3.4 2.8 8 1.6 13"/><path class="b" d="M49 30.5h7.5"/><path d="M42 55h21"/></svg>',
    gongfu: '<svg class="gi" viewBox="0 0 64 64"><path class="s" d="M19 15c-2-3 2-4 0-7"/><path class="w" d="M2 47.5h60v4H2z"/><path d="M6 51.5v3.5M58 51.5v3.5M10 49.5h44"/><path class="w" d="M5 45c0-1.8 6.5-2.4 14.5-2.4S34 43.2 34 45s-6.5 2.5-14.5 2.5S5 46.8 5 45z"/><path class="w" d="M9.5 31h20c0 8-4 13.5-10 13.5S9.5 39 9.5 31z"/><path class="b" d="M11 35.5c4 1.4 13 1.4 17 0"/><path class="w" d="M8 31c0-5 5-8 11.5-8S31 26 31 31z"/><path class="w" d="M17.5 23c0-2.5 1-3.5 2-3.5s2 1 2 3.5"/><path class="w" d="M37 28h14l-1 17.2c-.1 1.2-1 2-2.2 2h-7.6c-1.2 0-2.1-.8-2.2-2z"/><path class="t" d="M37.6 35h12.8l-.6 10c-.1 1-.8 1.6-1.8 1.6h-7.6c-1 0-1.7-.6-1.8-1.6z"/><path d="M37 28l-3.5-2.2"/><path class="w" d="M53 41h9c0 4-2 6.5-4.5 6.5S53 45 53 41z"/><path class="t" d="M54 42h7c-.3.8-1.6 1.3-3.5 1.3S54.3 42.8 54 42z"/></svg>',
    glass: '<svg class="gi" viewBox="0 0 64 64"><path class="s" d="M29 9c-2-3 2-4 0-7M35 9c-2-3 2-4 0-7"/><path class="t" d="M20.8 22h22.4l-2.1 31H22.9z"/><path class="b" d="M20.8 22h22.4"/><path class="g" d="M25 23.5c2.5-2.2 6-2 7.5-.4-2.4 2-5.6 2.2-7.5.4zM33 24c2.4-1.6 5.2-1 6.2.6-2.2 1.4-4.8 1.2-6.2-.6zM29.5 31.5c.6 3 3 4.8 5 4.6-.4-2.8-2.8-4.8-5-4.6zM26 41c.2 3 2.2 5.2 4.2 5.2.2-2.8-1.8-5-4.2-5.2zM33.5 43c1.6 2.6 4.4 3.6 6.2 2.8-1.2-2.6-4-3.6-6.2-2.8zM27 50c2.6-1.6 5.6-1.2 6.8.4-2.6 1.6-5.4 1.4-6.8-.4zM34 50.5c2.4-1.4 5-1 6 .4-2.4 1.4-4.8 1.2-6-.4z"/><path d="M19 12h26l-3 43H22z"/><path d="M22.6 51.5h18.8"/><path d="M14 57.5h36"/></svg>',
    mint: '<svg class="gi" viewBox="0 0 64 64"><path d="M13 39c-6-1-8-7-5-11 2-2.5 5-2 7 0"/><path class="w" d="M35 41c6-2 9-8 13-14l2.6 1.4c-3.6 7-7.6 13-14.6 16.4z"/><path class="w" d="M10 42c0-7 5.5-11.5 13.5-11.5S37 35 37 42c0 5-4.5 8-13.5 8S10 47 10 42z"/><path class="b" d="M11 43.5c6 2.2 19 2.2 25 0M13 38c5-1.6 16-1.6 21 0"/><path d="M17 49.5l-1 3.5h15l-1-3.5"/><path class="w" d="M16 31L23.5 18 31 31z"/><path class="b" d="M18.5 26.5h10"/><circle class="w" cx="23.5" cy="16" r="2"/><path class="st" d="M50 28.5c.8 6 1.4 12 1.6 17.5"/><path class="w" d="M46 46h11.5l-1 9.5h-9.5z"/><path class="t" d="M46.3 49h10.9l-.7 6.5h-9.5z"/><path class="b" d="M46.6 51.5h10.3"/><path class="g" d="M56 27c1-3 4-4.5 6-3.5-.8 3-3.6 4.4-6 3.5zM55.5 33c.4-2.8 2.8-4.6 5-4.2-.4 2.8-2.8 4.5-5 4.2z"/><path d="M55 37c1-4 1.6-8 1-14"/></svg>',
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
      blurb: "Scoop, sift, add water and whisk to a fine froth. The whole leaf is drunk, so nothing is left to brew again.",
      for: "Matcha and other powdered green teas.",
      example: "matcha", scene: "matcha",
      steps: [
        { id: "warm", title: "Warm the bowl", src: ["horii"],
          text: () => "Pour hot water into the chawan to warm it, then pour it out and wipe the bowl dry." },
        { id: "scoop", title: "Two scoops", chip: (c) => c.qty, src: ["uji"],
          text: (c) => `${per(c)}: two scoops with the bamboo chashaku come to about 1.7 g. Put them in a fine sieve held over the bowl.` },
        { id: "sift", title: "Sift it into the bowl", src: ["horii"],
          text: () => "Shake and tap the sieve until all the powder has gone through: matcha that isn't sifted forms clumps." },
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
    return [...new Set(m)];
  }
  const topPour = (t) => TOP.test([t.name, ...(t.aka || [])].join(" "));

  return { M, ORDER, ICON, methodsFor, topPour };
})();
