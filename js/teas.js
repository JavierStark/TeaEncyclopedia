/*
 * Tea Encyclopedia — curated dataset
 *
 * Every brewing value names the source(s) it comes from (see `src`).
 * Priority of sources: official / regional bodies > tea producers > industry bodies > reference works.
 * When no tea-specific figure was found, a category-level guideline is used and flagged in `general`.
 *
 * brew fields:
 *   g      grams of leaf for `ml` millilitres of water
 *   gTsp   approx. grams in one (rounded) teaspoon of this leaf — used for the teaspoon unit
 *   t      water temperature range °C [min, max]
 *   s      steeping time range in seconds [min, max] (null = not a steeped tea, see `method`)
 */
window.TEA_DATA = (function () {
  const SOURCES = {
    // ---- Official / regional bodies
    kago: { name: "Kagoshima Prefectural Tea Association — The Art of Brewing Delicious Kagoshima Tea", url: "https://kagoshima-cha.or.jp/english/brewing", kind: "official" },
    kagoArea: { name: "Kagoshima Prefectural Tea Association — Main producing areas (2025 production)", url: "https://kagoshima-cha.or.jp/knowledge/product-area/", kind: "official" },
    uji: { name: "Kyoto Prefecture Tea Industry Chamber (Ujicha) — How to brew", url: "https://ujicha.or.jp/knowledge/howto", kind: "official" },
    tbi: { name: "Tea Board of India — Darjeeling tea (GI region, 600–2000 m)", url: "https://www.teaboard.gov.in/TEABOARDCSM/MjI0MA==", kind: "official" },
    pct: { name: "Sri Lanka Tea Board (Pure Ceylon Tea) — Tea diversity: growing regions", url: "https://pureceylontea.com/tea-diversity/", kind: "official" },
    tbrs: { name: "Tea and Beverage Research Station, Taiwan (Ministry of Agriculture) — water temperature tests by tea type", url: "https://www.tbrs.gov.tw/ws.php?id=5283", kind: "official" },
    chinaculture: { name: "China Culture (Ministry of Culture and Tourism) — Huangshan Maofeng picking, Huizhou district", url: "https://en.chinaculture.org/a/202303/29/WS6423d643a31057c47ebb737e.html", kind: "official" },
    sarc: { name: "South African Rooibos Council", url: "https://sarooibos.co.za/", kind: "industry" },

    // ---- Producers
    fukujuen: { name: "Fukujuen (Kyoto tea producer, est. 1790) — Japanese tea guide", url: "https://global.fukujuen.com/pages/tea-guide", kind: "producer" },
    horii: { name: "Horii Shichimeien (Uji tea producer) — How to make Japanese tea", url: "https://horiishichimeien.com/en/pages/howto", kind: "producer" },
    ippodo: { name: "Ippodo Tea (Kyoto tea producer) — Standard gyokuro brew", url: "https://ippodotea.com/blogs/recipes-to-brew-japanese-tea/standard-gyokuro-brew", kind: "producer" },
    makai: { name: "Makaibari Tea Estate (Darjeeling) — Brewing guide for second flush muscatel", url: "https://makaibari.in/blogs/news/the-ideal-brewing-guide-for-second-flush-muscatel-tea-unlocking-the-essence-of-makaibari-s-summer-solstice", kind: "producer" },
    chamong: { name: "Chamong Tee Exports — Darjeeling gardens (Chamong estate group)", url: "https://chamong.com/darjeeling/", kind: "producer" },
    junchi: { name: "Jun Chiyabari Tea Estate (Nepal) — Brewing", url: "https://junchiyabari.com/index.php/brewing/", kind: "producer" },
    dilmah: { name: "Dilmah (Sri Lankan tea producer) — Tea brewing guide", url: "https://shop.dilmahtea.com.au/blogs/all/tea-brewing-guide", kind: "producer" },
    ktda: { name: "Kenya Tea Development Agency (smallholder producers' agency)", url: "https://ktdateas.com/", kind: "producer" },

    // ---- Industry bodies
    tia: { name: "UK Tea & Infusions Association — How to make a perfect brew", url: "https://tea.co.uk/make-a-perfect-brew", kind: "industry" },
    gjteaF: { name: "Global Japanese Tea Association — Fukuoka (Yame) producers", url: "https://gjtea.org/japanese-tea-marathon/fukuoka/", kind: "industry" },
    gjteaK: { name: "Global Japanese Tea Association — Kagoshima producers", url: "https://gjtea.org/japanese-tea-marathon/kagoshima/", kind: "industry" },

    // ---- Reference works (origin / where nothing better exists)
    w_chamong: { name: "Wikipedia — Chamong Tea Garden", url: "https://en.wikipedia.org/wiki/Chamong_Tea_Garden", kind: "reference" },
    w_darj: { name: "Wikipedia — Darjeeling tea", url: "https://en.wikipedia.org/wiki/Darjeeling_tea", kind: "reference" },
    w_makai: { name: "Wikipedia — Makaibari Tea Estate", url: "https://en.wikipedia.org/wiki/Makaibari_Tea_Estate", kind: "reference" },
    w_badam: { name: "Wikipedia — Badamtam Tea Estate", url: "https://en.wikipedia.org/wiki/Badamtam_Tea_Estate", kind: "reference" },
    w_yame: { name: "Wikipedia — Yame, Fukuoka", url: "https://en.wikipedia.org/wiki/Yame,_Fukuoka", kind: "reference" },
    w_ureshino: { name: "Wikipedia — Ureshino, Saga", url: "https://en.wikipedia.org/wiki/Ureshino,_Saga", kind: "reference" },
    w_assam: { name: "Wikipedia — Assam tea", url: "https://en.wikipedia.org/wiki/Assam_tea", kind: "reference" },
    w_nilgiri: { name: "Wikipedia — Nilgiri Mountains", url: "https://en.wikipedia.org/wiki/Nilgiri_Mountains", kind: "reference" },
    w_nuwara: { name: "Wikipedia — Nuwara Eliya", url: "https://en.wikipedia.org/wiki/Nuwara_Eliya", kind: "reference" },
    w_kericho: { name: "Wikipedia — Kericho", url: "https://en.wikipedia.org/wiki/Kericho", kind: "reference" },
    w_ebt: { name: "Wikipedia — English breakfast tea", url: "https://en.wikipedia.org/wiki/English_breakfast_tea", kind: "reference" },
    w_ibt: { name: "Wikipedia — Irish breakfast tea", url: "https://en.wikipedia.org/wiki/Irish_breakfast_tea", kind: "reference" },
    w_earl: { name: "Wikipedia — Earl Grey tea", url: "https://en.wikipedia.org/wiki/Earl_Grey_tea", kind: "reference" },
    w_silver: { name: "Wikipedia — Baihao Yinzhen (Silver Needle)", url: "https://en.wikipedia.org/wiki/Baihao_Yinzhen", kind: "reference" },
    w_baimudan: { name: "Wikipedia — Baimudan tea", url: "https://en.wikipedia.org/wiki/Baimudan_tea", kind: "reference" },
    w_fuding: { name: "Wikipedia — Fuding", url: "https://en.wikipedia.org/wiki/Fuding", kind: "reference" },
    w_longjing: { name: "Wikipedia — Longjing tea", url: "https://en.wikipedia.org/wiki/Longjing_tea", kind: "reference" },
    w_biluochun: { name: "Wikipedia — Biluochun", url: "https://en.wikipedia.org/wiki/Biluochun", kind: "reference" },
    w_maofeng: { name: "Wikipedia — Huangshan Maofeng", url: "https://en.wikipedia.org/wiki/Huangshan_Maofeng", kind: "reference" },
    w_gunpowder: { name: "Wikipedia — Gunpowder tea", url: "https://en.wikipedia.org/wiki/Gunpowder_tea", kind: "reference" },
    w_chunmee: { name: "Wikipedia — Chun Mee tea", url: "https://en.wikipedia.org/wiki/Chun_Mee_tea", kind: "reference" },
    w_jasmine: { name: "Wikipedia — Jasmine tea", url: "https://en.wikipedia.org/wiki/Jasmine_tea", kind: "reference" },
    w_junshan: { name: "Wikipedia — Junshan Island (Junshan Yinzhen)", url: "https://en.wikipedia.org/wiki/Junshan_Island", kind: "reference" },
    w_tgy: { name: "Wikipedia — Tieguanyin", url: "https://en.wikipedia.org/wiki/Tieguanyin", kind: "reference" },
    w_anxi: { name: "Wikipedia — Anxi County", url: "https://en.wikipedia.org/wiki/Anxi_County", kind: "reference" },
    w_dhp: { name: "Wikipedia — Da Hong Pao", url: "https://en.wikipedia.org/wiki/Da_Hong_Pao", kind: "reference" },
    w_wuyi: { name: "Wikipedia — Wuyi Mountains", url: "https://en.wikipedia.org/wiki/Wuyi_Mountains", kind: "reference" },
    w_oolong: { name: "Wikipedia — Oolong", url: "https://en.wikipedia.org/wiki/Oolong", kind: "reference" },
    w_dongding: { name: "Wikipedia — Dong Ding tea", url: "https://en.wikipedia.org/wiki/Dong_Ding_tea", kind: "reference" },
    w_alishan: { name: "Wikipedia — Alishan National Scenic Area", url: "https://en.wikipedia.org/wiki/Alishan_National_Scenic_Area", kind: "reference" },
    w_dongfang: { name: "Wikipedia — Dongfang meiren (Oriental Beauty)", url: "https://en.wikipedia.org/wiki/Dongfang_meiren", kind: "reference" },
    w_jinxuan: { name: "Wikipedia — Jin Xuan tea", url: "https://en.wikipedia.org/wiki/Jin_Xuan_tea", kind: "reference" },
    w_keemun: { name: "Wikipedia — Keemun", url: "https://en.wikipedia.org/wiki/Keemun", kind: "reference" },
    w_qimen: { name: "Wikipedia — Qimen County", url: "https://en.wikipedia.org/wiki/Qimen_County", kind: "reference" },
    w_dianhong: { name: "Wikipedia — Dianhong", url: "https://en.wikipedia.org/wiki/Dianhong", kind: "reference" },
    w_lapsang: { name: "Wikipedia — Lapsang souchong", url: "https://en.wikipedia.org/wiki/Lapsang_souchong", kind: "reference" },
    w_puer: { name: "Wikipedia — Pu'er tea", url: "https://en.wikipedia.org/wiki/Pu%27er_tea", kind: "reference" },
    tiaInf: { name: "UK Tea & Infusions Association — About infusions (rooibos is brewed like black tea)", url: "https://tea.co.uk/about/infusions", kind: "industry" },
    w_grading: { name: "Wikipedia — Tea leaf grading", url: "https://en.wikipedia.org/wiki/Tea_leaf_grading", kind: "reference" },
    twGrade: { name: "Twinings (UK tea blender) — Tea grading", url: "https://twinings.co.uk/blogs/news/tea-grading", kind: "producer" },
    dilmahNZ: { name: "Dilmah's tea expert Jon Houldsworth, in NZ Herald — Find the perfect morning cup of tea", url: "https://nzherald.co.nz/eatwell/food-news/find-the-perfect-morning-cup-of-tea/OQXGWTKJNEYBIWOHVIZS6UTEQU", kind: "producer" },
    twWeek: { name: "Twinings, quoted in The Week — Tea experts share recipe for the perfect brew", url: "https://theweek.com/75612/tea-experts-share-recipe-for-the-perfect-brew", kind: "producer" },
    tiaFaq: { name: "UK Tea & Infusions Association — FAQs about infusions (use freshly boiled water)", url: "https://tea.co.uk/faqs-about-infusions", kind: "industry" },

    // ---- Resteeping (later infusions)
    maff: { name: "Ministry of Agriculture, Forestry and Fisheries of Japan — The proper way to brew Nihoncha", url: "https://www.maff.go.jp/j/seisan/tokusan/cha/attach/pdf/tea_export-7.pdf", kind: "official" },
    tbrsEdu: { name: "Tea and Beverage Research Station, Taiwan (Ministry of Agriculture) — Taiwan tea teaching material (2024): brewing in a teapot", url: "https://fae.moa.gov.tw/redirect_files.php?id=40383", kind: "official" },
    tresBlack: { name: "Taiwan Tea Research and Extension Station, in Harvest Farm Magazine (vol. 57, no. 12) — Chinese-style brewing of whole-leaf black tea", url: "https://kmweb.moa.gov.tw/redirect_files.php?id=160417", kind: "official" },
    gjtea: { name: "Global Japanese Tea Association — Japanese tea brewing", url: "https://gjtea.org/?p=8701", kind: "industry" },
    w_gongfu: { name: "Wikipedia — Gongfu tea", url: "https://en.wikipedia.org/wiki/Gongfu_tea", kind: "reference" },
    w_gyokuro: { name: "Wikipedia — Gyokuro", url: "https://en.wikipedia.org/wiki/Gyokuro", kind: "reference" },
    teeverband: { name: "German Tea & Herbal Infusions Association (Teeverband) — Brewing infusions", url: "https://www.teeverband.de/alles-ueber-tee/zubereitung/aufguss/", kind: "industry" },
    // ---- Brewing guides (step-by-step methods)
    tideNews: { name: "Chao News (Zhejiang), 2025 — Spring tea brewing: glassware, water temperature, top- and middle-pouring", url: "https://tidenews.com.cn/news.html?id=3095701", kind: "reference" },
    wfcci: { name: "World Federation of Chinese Catering Industry, on Google Arts & Culture — How to brew a perfect cup of Chinese tea", url: "https://artsandculture.google.com/story/RAWx-foA64UQRw", kind: "industry" },
    w_mint: { name: "Wikipedia — Maghrebi mint tea", url: "https://en.wikipedia.org/wiki/Maghrebi_mint_tea", kind: "reference" },
    unileverCtc: { name: "Unilever (tea producer) — Patent US7108877: CTC tea and its fast infusion rate", url: "https://patents.google.com/patent/US7108877", kind: "producer" },
    nasaTea: { name: "NASA Human Research Program (2024) — Microbial survival in brewed tea", url: "https://ntrs.nasa.gov/api/citations/20240000669/downloads/MICROBIAL%20SURVIVAL%20IN%20BREWED%20TEA.pdf", kind: "official" },

    // ---- Peer-reviewed studies
    nchu: { name: "Journal of Agriculture and Forestry 67(2), National Chung Hsing University (2020) — How many infusions Taiwanese oolongs give", url: "https://canr.nchu.edu.tw/upload/files/jaf/67-2-3%20%E7%83%8F%E9%BE%8D%E8%8C%B6%E6%AF%94%E7%83%8F%E9%BE%8D%E8%8C%B6%E8%80%90%E6%B3%A1%E7%A0%94%E7%A9%B6.pdf", kind: "study" },
    zhang2020: { name: "Scientific Reports 10 (2020) — Successive infusions of Wuyi rock tea (Da Hong Pao)", url: "https://doi.org/10.1038/s41598-020-57623-5", kind: "study" },
    peng2025: { name: "Foods 14, 2510 (2025) — Fourteen successive infusions of raw pu-erh (Bingdao)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12294966/", kind: "study" },
    fernando2015: { name: "Nutrition Journal 14 (2015) — Extraction from CTC black tea over brewing time", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4520228/", kind: "study" },
  };

  // Resteeping: brewing the same leaves again. Teas with their own sources get a plan here; every other steeped
  // tea falls back to RE_DEFAULT for its kind (matcha is whisked, so it has none). Two kinds:
  //   same  the brew above, repeated: `steeps` are the 2nd, 3rd... infusions; `up` = °C hotter than the 1st brew,
  //         `s` = seconds (0 = pour at once), `same` = as the 1st brew
  //   pot   a teapot method with much more leaf (Chinese / Taiwanese style): `leaf` as shown on the card,
  //         `t` water, `first` 1st infusion, `add` seconds added per later infusion, `count` infusions offered,
  //         `rinseS` a timed rinse before the 1st infusion, `sched` seconds per infusion (instead of first/add)
  //   none  not resteeped: `notes` say why
  // `gen` flags values that are general guidance (shown with *): `qty` (leaf), `temp`, `time`.
  // `notes` say what each source says, with its references.
  const UP_NOTE = { t: "“Slightly hotter” is shown here as 10 °C hotter per brew: pouring water from one vessel to another cools it by 5–10 °C.", src: ["maff"], gen: true };
  const TW_POT = "Teapot method: first infusion about 60 s; for the 2nd, add hot or boiling water again, and steep each later infusion 15–20 s longer.";
  const RE = {
    sencha: { how: "same", n: "at least 3", steeps: [{ up: 10, s: [45, 45] }, { up: 20, s: [45, 45], gen: ["time"] }],
      notes: [
        { t: "2nd brew: slightly hotter water, about half the first time (about 45 s).", src: ["maff", "uji"] },
        { t: "Kagoshima's guide steeps the 2nd brew for only about 10 s; Fukujuen shortens the first time to 2/3.", src: ["kago", "fukujuen"] },
        { t: "The same leaves can be brewed at least 3 times; for later brews raise the temperature, lengthen the steep, or both.", src: ["gjtea"] },
        UP_NOTE] },
    fukamushi: { how: "same", n: "at least 3", steeps: [{ up: 10, s: [20, 20] }, { up: 20, s: [20, 20], gen: ["time"] }],
      notes: [
        { t: "2nd brew: slightly hotter water, about half the first time (about 20 s).", src: ["maff"] },
        { t: "The same leaves can be brewed at least 3 times; for later brews raise the temperature, lengthen the steep, or both.", src: ["gjtea"] },
        UP_NOTE] },
    gyokuro: { how: "same", n: "3 to 5", steeps: [{ up: 10, s: [60, 60] }, { up: 20, s: [20, 30] }],
      notes: [
        { t: "2nd brew: slightly hotter water, about half the first time (about 1 min).", src: ["maff"] },
        { t: "From the 2nd brew on, raise the temperature and shorten the wait; the 3rd brew is still good.", src: ["uji"] },
        { t: "Fukujuen shortens the 2nd steeping to 2/3 (150 s → 100 s).", src: ["fukujuen"] },
        { t: "Once the leaves have opened, they can be infused three or four more times for 20–30 s.", src: ["w_gyokuro"] },
        UP_NOTE] },
    tama: { how: "same", n: "several", steeps: [{ up: 10, s: [45, 45] }],
      notes: [
        { t: "Tamaryokucha leaves stay whole, so they give several steady infusions. 2nd brew: slightly hotter water, about half the first time (about 45 s).", src: ["maff"] },
        { t: "Kagoshima's guide steeps the 2nd brew for only about 10 s.", src: ["kago"] },
        UP_NOTE] },
    kukicha: { how: "same", steeps: [{ up: 10, s: [40, 40] }],
      notes: [
        { t: "2nd steeping: 2/3 of the first time.", src: ["fukujuen"] },
        { t: "2nd brew: slightly hotter water.", src: ["maff"] },
        UP_NOTE] },
    roast: { how: "same", n: "2", steeps: [{ t: [100, 100], s: 0 }],
      notes: [
        { t: "2nd brew: boiling water, poured at once without steeping.", src: ["maff", "kago"] },
        { t: "After the 2nd brew, throw the leaves away and use fresh ones.", src: ["kago"] }] },
    white: { how: "same", steeps: [{ s: [300, 300], sLabel: "up to 5 min" }],
      notes: [{ t: "Water below boiling (around 75–80 °C), up to 5 minutes per brew.", src: ["w_silver"] }] },
    greenPot: { how: "pot", leaf: { val: "¼–⅓", unit: "pot", sub: "filled with leaf" }, t: [75, 80], first: [60, 60], add: [15, 20], count: 3,
      notes: [{ t: "Green tea in a teapot: fill a quarter to a third of the pot with leaf (not more for tight leaf such as Longjing, or it cannot open), water cooled to 75–80 °C. " + TW_POT.replace("Teapot method: f", "F"), src: ["tbrsEdu"] }] },
    oolongRolled: { how: "pot", leaf: { val: "¼–⅓", unit: "pot", sub: "rolled leaf" }, t: [100, 100], first: [60, 60], add: [15, 20], count: 6, n: "about 6",
      notes: [
        { t: "Rolled oolong: fill a quarter to a third of the pot (overfilled, the balls cannot open and the tea turns bitter), boiling water. " + TW_POT.replace("Teapot method: f", "F"), src: ["tbrsEdu"] },
        { t: "Lightly roasted rolled oolong is sweetest in the first 3 infusions and gives about 6. The first steep can run longer than the 2nd, while the balls open.", src: ["nchu"] }] },
    oolong: { how: "pot", leaf: { val: "¼–⅔", unit: "pot", sub: "¼–⅓ rolled · ½–⅔ open leaf" }, t: [100, 100], first: [60, 60], add: [15, 20], count: 6,
      notes: [{ t: "Oolong in a teapot: a quarter to a third of the pot for rolled leaf, a half to two thirds for open, twisted leaf; boiling water. " + TW_POT.replace("Teapot method: f", "F"), src: ["tbrsEdu"] }] },
    beauty: { how: "pot", leaf: { val: "½–⅔", unit: "pot", sub: "open, fluffy leaf" }, t: [85, 90], first: [60, 60], add: [15, 20], count: 6,
      notes: [
        { t: "Oriental Beauty: fill half to two thirds of the pot, water cooled to 85–90 °C for a sweeter cup. " + TW_POT.replace("Teapot method: f", "F"), src: ["tbrsEdu"] },
        { t: "The leaves can be steeped many times, each time a little longer.", src: ["w_dongfang"] }] },
    dhp: { how: "pot", leaf: { val: "½–⅔", unit: "pot", sub: "open, twisted leaf" }, t: [100, 100], first: [60, 60], add: [15, 20], count: 9, n: "up to 9", gen: ["qty", "time"],
      notes: [
        { t: "Boiling water; it keeps its flavour for nine steepings, and some find the 3rd and 4th the best.", src: ["w_dhp"] },
        { t: "Tested over 14 infusions: 4 to 10 are worthwhile depending on the grade, and about 70% of the caffeine comes out in the first 3.", src: ["zhang2020"] },
        { t: "Leaf and times follow Taiwan's teapot method for open-leaf oolong. " + TW_POT, src: ["tbrsEdu"], gen: true }] },
    blackPot: { how: "pot", leaf: { val: "⅕–¼", unit: "pot", sub: "whole leaf" }, t: [90, 95], first: [30, 40], add: [15, 20], count: 4, n: "3 to 4",
      notes: [{ t: "Chinese-style method developed for whole-leaf black tea: fill a fifth to a quarter of the pot, 90–95 °C water, first infusion 30–40 s, each later one 15–20 s longer; 3 to 4 infusions.", src: ["tresBlack"] }] },
    junchi: { how: "pot", leaf: { val: "7–8", unit: "g", sub: "small pot or gaiwan" }, t: [95, 100], first: [10, 15], add: [10, 10], count: 6, n: "until the taste turns bland",
      notes: [{ t: "Gongfu method for Himalayan Imperial Black: 7–8 g of leaf, a quick rinse, pour after 10–15 s, then about 10 s longer each time until the taste turns bland.", src: ["junchi"] }] },
    lapsang: { how: "pot", leaf: { val: "5", unit: "g", sub: "in 110 ml" }, first: [30, 60], count: 4, n: "several",
      notes: [{ t: "Multiple infusions: 5 g in 110 ml, 30 s to 1 min each.", src: ["w_lapsang"] }] },
    puerh: { how: "pot", leaf: { val: "5", unit: "g", sub: "in 110 ml" }, t: [100, 100], sched: [20, 30, 45, 60, 80, 100, 120], count: 7, n: "7",
      rinseS: [2, 5],
      notes: [
        { t: "Raw pu-erh, 5 g in 110 ml of boiling water: 20, 30, 45, 60, 80, 100 and 120 s. It tastes best from the 3rd to the 7th infusion, so stop at 7.", src: ["peng2025"] },
        { t: "A quick rinse of 2–5 s before the first infusion is common; good aged pu-erh gives many infusions.", src: ["w_puer"] },
        { t: "Fully boiling water is typical for ripe and aged pu-erh.", src: ["w_gongfu"] }] },
  };
  RE.noneBroken = { how: "none", notes: [
    { t: "Not resteeped: CTC, broken-leaf and bagged black tea is cut small to infuse fast, and gives up its flavour in one steep.", src: ["unileverCtc", "fernando2015"] }] };
  RE.noneHerbal = { how: "none", notes: [
    { t: "Not resteeped: herbal and fruit infusions are made as a single infusion of 5–10 minutes in freshly boiled water.", src: ["teeverband"] }] };
  RE.noneMatcha = { how: "none", notes: [{ t: "Not resteeped: matcha is whisked and drunk whole, so no leaves are left to brew again.", src: ["maff"] }] };
  // Category-level copies: the teapot method applied beyond the teas it was written for is general guidance
  const asGeneral = (r) => Object.assign({}, r, {
    gen: ["qty", "temp", "time"], notes: r.notes.map((n) => Object.assign({}, n, { gen: true })),
    steeps: r.steeps && r.steeps.map((st) => Object.assign({}, st, { gen: ["temp", "time"] })),
  });
  RE.whiteGen = asGeneral(RE.white);
  RE.makaibari = Object.assign(asGeneral(RE.blackPot), {
    notes: [{ t: "Second flush Darjeeling is ideal for multiple infusions; each brew brings out different notes.", src: ["makai"] }, ...asGeneral(RE.blackPot).notes] });
  RE.puerhShou = Object.assign({}, RE.puerh, { gen: ["time"], notes: [
    { t: "The times come from a study of raw pu-erh; ripe pu-erh is brewed the same way here.", src: [], gen: true }, ...RE.puerh.notes] });
  RE.oolongRoasted = Object.assign({}, RE.oolongRolled, { count: 10, n: "about 10", notes: [RE.oolongRolled.notes[0],
    { t: "Roasted rolled oolong stays sweet for about 10 infusions: roasting leaves taste compounds that dissolve slowly. The first steep can run longer than the 2nd, while the balls open.", src: ["nchu"] }] });
  // Default per kind of tea, for every steeped tea without its own resteeping figures (flagged as general)
  const RE_DEFAULT = {
    green: asGeneral(RE.greenPot), white: RE.whiteGen, yellow: asGeneral(RE.greenPot), oolong: asGeneral(RE.oolong),
    black: asGeneral(RE.blackPot), dark: asGeneral(RE.puerh), herbal: RE.noneHerbal,
  };

  // Category-level guidance reused where no tea-specific figure exists (flagged in the UI)
  const GEN = {
    // Dilmah: "Use 2.5g of tea per 220ml water"; UK TIA: "1 rounded teaspoon of loose tea for each cup"
    qty: { g: 2.5, ml: 220 },
  };

  // Brewing guideline per kind of tea, for teas without their own curated entry (list built by
  // tools/build_catalog.py into js/catalog.js). Always shown as general guidance, never as tea-specific.
  const GUIDE = {
    black: { label: "black tea", brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 300], re: asGeneral(RE.blackPot) },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["dilmah"] } },
    green: { label: "green tea", brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [75, 80], s: [120, 120], re: asGeneral(RE.greenPot) },
      src: { qty: ["dilmah"], temp: ["dilmah", "tia"], time: ["dilmah"] } },
    green_jp: { label: "Japanese green tea (sencha style)", brew: { g: 3, ml: 60, gTsp: 1.7, t: [70, 80], s: [60, 90], re: RE.sencha },
      src: { qty: ["uji", "fukujuen"], temp: ["kago", "uji"], time: ["kago"] } },
    hojicha: { label: "hojicha (roasted green tea)", brew: { g: 3, ml: 130, gTsp: 2, t: [100, 100], s: [30, 30], inf: "Serve immediately.", re: RE.roast },
      src: { qty: ["kago", "fukujuen"], temp: ["kago", "fukujuen"], time: ["kago", "fukujuen"] } },
    matcha: { label: "matcha", brew: { g: 1.7, ml: 75, gTsp: 2, serving: true, t: [80, 90], s: null, method: "One bowl: sift, add water and whisk with a bamboo chasen until a fine froth forms." },
      src: { qty: ["uji"], temp: ["uji", "horii"], time: ["uji"] } },
    white: { label: "white tea", brew: { g: 2.5, ml: 220, gTsp: 1.5, t: [75, 80], s: [300, 300], sLabel: "up to 5 min", re: RE.whiteGen },
      src: { qty: ["dilmah"], temp: ["w_silver"], time: ["w_silver"] } },
    yellow: { label: "yellow tea", brew: { g: 2.5, ml: 220, gTsp: 1.5, t: [75, 75], s: [120, 120], re: asGeneral(RE.greenPot) },
      src: { qty: ["dilmah"], temp: ["dilmah"], time: ["dilmah"] } },
    oolong: { label: "oolong", brew: { g: 2.5, ml: 220, gTsp: 3, t: [85, 95], s: [120, 300], re: asGeneral(RE.oolong) },
      src: { qty: ["dilmah"], temp: ["dilmah", "tbrs"], time: ["dilmah", "tia"] } },
    dark: { label: "pu-erh / dark tea", brew: { g: 2.5, ml: 220, gTsp: 3, t: [100, 100], s: [300, 300], sLabel: "up to 5 min", re: asGeneral(RE.puerh) },
      src: { qty: ["dilmah"], temp: ["w_puer"], time: ["w_puer"] } },
    rooibos: { label: "rooibos / honeybush", brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [100, 100], s: [180, 300] },
      src: { qty: ["tiaInf", "tia"], temp: ["tiaFaq"], time: ["tiaInf", "tia"] } },
  };

  // Leaf grade letters (the orthodox "Orange Pekoe" system used for Indian, Sri Lankan and other black teas).
  // `parts` spell a code letter by letter; each part key is explained in `letters`.
  const GRADES = {
    note: { text: "Grade letters describe the size and look of the leaf (whole or broken, how many tips), not its flavour; quality is judged by tasting.", src: ["twGrade", "pct"] },
    letters: {
      S: { l: "S", word: "Special", text: "Only the very best leaves of the FTGFOP grade.", src: ["w_grading"] },
      Fi: { l: "F", word: "Finest", text: "The finest quality among the tippy, golden, flowery grades.", src: ["w_grading"] },
      T: { l: "T", word: "Tippy", text: "An abundance of tips: the unopened buds of the shoot.", src: ["w_grading"] },
      G: { l: "G", word: "Golden", text: "Very young buds picked early in the season, usually golden in colour.", src: ["w_grading", "pct"] },
      F: { l: "F", word: "Flowery", text: "Large leaves with plenty of tips.", src: ["w_grading", "pct"] },
      B: { l: "B", word: "Broken", text: "The leaf is broken into smaller pieces, which brew faster and stronger than whole leaf.", src: ["w_grading", "twGrade", "pct"] },
      O: { l: "O", word: "Orange", text: "Not an orange flavour. Where the word comes from is unclear: perhaps the Dutch House of Orange-Nassau, perhaps the coppery colour of the leaf.", src: ["w_grading", "pct"] },
      P: { l: "P", word: "Pekoe", text: "The bud and the youngest leaves. The word probably comes from the Amoy (Xiamen) Chinese name for the white down on young buds.", src: ["w_grading", "pct"] },
      Fa: { l: "F", word: "Fannings", text: "Small particles left after the larger grades have been sifted out; used mostly in tea bags.", src: ["w_grading", "twGrade", "pct"] },
      D: { l: "D", word: "Dust", text: "The finest particles, which infuse very quickly.", src: ["w_grading", "pct"] },
      Cr: { l: "C", word: "Crush", text: "CTC (crush, tear, curl) is a machine process that cuts the leaf into small, even pellets, mainly for tea bags. CTC teas have their own grade scale.", src: ["w_grading", "twGrade"] },
      Te: { l: "T", word: "Tear", text: "CTC (crush, tear, curl) is a machine process that cuts the leaf into small, even pellets, mainly for tea bags.", src: ["w_grading", "twGrade"] },
      Cu: { l: "C", word: "Curl", text: "CTC (crush, tear, curl) is a machine process that cuts the leaf into small, even pellets, mainly for tea bags.", src: ["w_grading", "twGrade"] },
      one: { l: "1", word: "First grade", text: "Only the best leaves within that grade (for example FTGFOP1 within FTGFOP).", src: ["w_grading"] },
      EXS: { l: "EXS", word: "Extra special", text: "A further mark of the best lots within a grade, as in FBOPF EXS.", src: ["w_grading", "pct"] },
      Fst: { l: "F", word: "First", text: "First flush: the first picking of spring, light and flowery.", src: ["w_darj"] },
      Snd: { l: "S", word: "Second", text: "Second flush: the early-summer picking, fuller-bodied.", src: ["w_darj"] },
      Aut: { l: "A", word: "Autumn", text: "Autumn flush: the last picking after the monsoon.", src: ["w_darj"] },
      Fl: { l: "F", word: "Flush", text: "A flush is a picking season: a wave of new shoots harvested together. The highest grades come from new flushes.", src: ["w_grading", "w_darj"] },
    },
    codes: {
      OP: { parts: ["O", "P"], text: "Long, wiry whole leaves without tips: the basic whole-leaf grade.", src: ["w_grading", "pct"] },
      FOP: { parts: ["F", "O", "P"], text: "Long leaf with a few tips.", src: ["w_grading"] },
      GFOP: { parts: ["G", "F", "O", "P"], text: "More tips than FOP.", src: ["w_grading"] },
      TGFOP: { parts: ["T", "G", "F", "O", "P"], text: "The highest share of tips; the main grade in Darjeeling, Assam and Nepal.", src: ["w_grading"] },
      FTGFOP: { parts: ["Fi", "T", "G", "F", "O", "P"], text: "The highest-quality grade.", src: ["w_grading"] },
      SFTGFOP: { parts: ["S", "Fi", "T", "G", "F", "O", "P"], text: "Only the very best leaves of the FTGFOP grade.", src: ["w_grading"] },
      BOP: { parts: ["B", "O", "P"], text: "The main broken-leaf grade.", src: ["w_grading", "pct"] },
      FBOP: { parts: ["F", "B", "O", "P"], text: "Coarser broken leaf with some tips.", src: ["w_grading", "pct"] },
      GFBOP: { parts: ["G", "F", "B", "O", "P"], text: "Broken leaf with golden tips.", src: ["w_grading"] },
      TGFBOP: { parts: ["T", "G", "F", "B", "O", "P"], text: "Broken leaf with many golden tips.", src: ["w_grading"] },
      BOPF: { parts: ["B", "O", "P", "Fa"], text: "Small, even black particles without tips; ideal for tea bags.", src: ["pct", "w_grading"] },
      FBOPF: { parts: ["F", "B", "O", "P", "Fa"], text: "Broken leaf with a high share of tips, from Sri Lanka's low country. Sources disagree on the last F: the Sri Lanka Tea Board reads it as Fannings, Wikipedia as Flowery (and the first F as Finest).", src: ["pct", "w_grading"] },
      BP: { parts: ["B", "P"], text: "Broken Pekoe.", src: ["w_grading"] },
      PF: { parts: ["P", "Fa"], text: "Pekoe Fannings: small particles.", src: ["w_grading"] },
      PD: { parts: ["P", "D"], text: "Pekoe Dust: very fine particles, mainly produced in India.", src: ["w_grading"] },
      CTC: { parts: ["Cr", "Te", "Cu"], text: "Machine-processed leaf (crush, tear, curl), cut into small even pellets, mainly for tea bags.", src: ["w_grading", "twGrade"] },
      FF: { parts: ["Fst", "Fl"], harvest: true, text: "First flush: the first picking of spring, light and flowery.", src: ["w_darj"] },
      SF: { parts: ["Snd", "Fl"], harvest: true, text: "Second flush: the early-summer picking, fuller-bodied.", src: ["w_darj"] },
      AF: { parts: ["Aut", "Fl"], harvest: true, text: "Autumn flush: the last picking after the monsoon.", src: ["w_darj"] },
    },
    // Leaf size is the part of a grade that changes brewing: smaller leaf infuses faster, so it needs a shorter steep.
    // Shown on single-origin black teas whose own steep time runs past the broken-leaf time.
    leaf: {
      whole: { label: "Whole leaf", codes: ["OP", "FOP", "GFOP", "TGFOP", "FTGFOP", "SFTGFOP"],
        text: "Whole-leaf grades: the brewing values above apply." },
      broken: { label: "Broken leaf", codes: ["BOP", "FBOP", "GFBOP", "TGFBOP", "BOPF", "PF", "PD"],
        s: [180, 180], src: ["dilmahNZ"],
        text: "Broken leaf and fannings infuse faster than whole leaf, so the steep is shorter: about three minutes, as for tea bags.",
        textSrc: ["pct", "twWeek", "dilmahNZ"] },
    },
    ladders: [
      { title: "Whole leaf, from basic to finest", codes: ["OP", "FOP", "GFOP", "TGFOP", "FTGFOP", "SFTGFOP"] },
      { title: "Broken leaf", codes: ["BOP", "FBOP", "GFBOP", "TGFBOP", "BP"] },
      { title: "Small particles, mostly for tea bags", codes: ["BOPF", "FBOPF", "PF", "PD", "CTC"] },
      { title: "Harvest (not a grade)", codes: ["FF", "SF", "AF"] },
    ],
  };

  const T = [
    // ======================= JAPAN =======================
    {
      id: "hojicha-kagoshima",
      name: "Kagoshima Hojicha", q: ["té verde tostado"], aka: ["Hōjicha", "ほうじ茶", "Houjicha", "roasted green tea"],
      type: "green", country: "Japan", region: "Kagoshima — Minamikyūshū (Chiran), Kirishima",
      origin: [{ name: "Minamikyūshū (Chiran)", lat: 31.38, lng: 130.44 }, { name: "Kirishima", lat: 31.74, lng: 130.76 }],
      desc: "Bancha or lower-grade sencha roasted until the leaf turns reddish-brown. The roast removes most bitterness and gives a toasty, sweet, low-astringency cup. Kagoshima is one of Japan's two largest tea prefectures; Minamikyūshū (home of the Chiran brand) alone produces almost half of its tea.",
      brew: { g: 3, ml: 130, gTsp: 2, t: [100, 100], s: [30, 30], inf: "Serve immediately.", re: RE.roast },
      src: { qty: ["kago", "fukujuen"], temp: ["kago", "fukujuen"], time: ["kago", "fukujuen"], origin: ["kagoArea", "gjteaK"] },
      alts: [
        { src: "kago", text: "15 g for 5 people (2–3 heaped tablespoons), boiling water, ~30 s." },
        { src: "horii", text: "12 g / 150 ml, 80 °C, 10 s." },
        { src: "uji", text: "10 g in about 300–400 ml, about 30 s." },
      ],
    },
    {
      id: "sencha-kagoshima",
      name: "Kagoshima Sencha (Satsuma)", q: ["té verde japonés"], aka: ["煎茶", "Chiran-cha", "知覧茶"],
      type: "green", country: "Japan", region: "Kagoshima — Minamikyūshū, Shibushi, Kirishima",
      origin: [{ name: "Minamikyūshū (Chiran)", lat: 31.38, lng: 130.44 }, { name: "Shibushi", lat: 31.48, lng: 131.1 }, { name: "Kirishima", lat: 31.74, lng: 130.76 }],
      desc: "Steamed, rolled Japanese green tea — the everyday tea of Japan. Kagoshima's mild climate gives the earliest harvests in mainland Japan; Minamikyūshū, Shibushi and Kirishima are its top three producing areas.",
      brew: { g: 3, ml: 60, gTsp: 1.7, t: [70, 80], s: [60, 90], re: RE.sencha },
      src: { qty: ["uji", "fukujuen"], temp: ["kago", "uji"], time: ["kago"], origin: ["kagoArea"] },
      alts: [
        { src: "kago", text: "Regular sencha: 10 g for 5 cups, 80 °C, 1 min. Premium sencha: 6 g for 3 cups, 70 °C, 1 min 30 s." },
        { src: "uji", text: "10 g for 3 people (180 ml), 70–80 °C, 45 s–1 min." },
        { src: "fukujuen", text: "3 g / 60 ml, 70 °C, 90 s." },
        { src: "tia", text: "Sencha: 2 to 2.5 minutes (Western-style brewing)." },
      ],
    },
    {
      id: "fukamushi-sencha",
      name: "Fukamushi Sencha (Deep-steamed)", aka: ["Fukamushicha", "深蒸し茶", "Yame sencha", "八女茶"],
      type: "green", country: "Japan", region: "Kagoshima (Chiran) · Fukuoka (Yame)",
      origin: [{ name: "Minamikyūshū (Chiran)", lat: 31.38, lng: 130.44 }, { name: "Yame", lat: 33.21194, lng: 130.55778 }],
      desc: "Sencha steamed two to three times longer than usual. The leaf breaks into finer particles, giving a deep green, rich, less astringent cup that brews quickly. It is the main tea style of Yame (Fukuoka) and is widely made in Kagoshima.",
      brew: { g: 5, ml: 160, gTsp: 2.5, t: [70, 80], s: [30, 30], re: RE.fukamushi },
      src: { qty: ["gjteaK"], temp: ["gjteaK", "kago"], time: ["kago"], origin: ["gjteaK", "gjteaF", "w_yame"] },
      alts: [
        { src: "kago", text: "Same method as sencha, but steep 30 s instead of 60 s." },
        { src: "gjteaK", text: "Oritaen (organic producer, Chiran): 5 g / about 160 ml, about 70 °C, 2–3 min." },
      ],
    },
    {
      id: "gyokuro",
      name: "Gyokuro", q: ["té verde de sombra"], aka: ["玉露", "jade dew", "shaded green tea"],
      type: "green", country: "Japan", region: "Fukuoka (Yame) · Kyoto (Uji) · Kagoshima",
      origin: [{ name: "Yame", lat: 33.21194, lng: 130.55778 }, { name: "Uji", lat: 34.884, lng: 135.8 }],
      desc: "Japan's most prized leaf tea. The bushes are shaded for about three weeks before picking, which raises the amino acids (umami) and lowers bitterness. Brewed with a lot of leaf, little water and low temperatures. Yame produces the largest share of Japan's gyokuro, and Uji is its historic home.",
      brew: { g: 10, ml: 65, gTsp: 1.7, serving: true, t: [40, 60], s: [90, 150], inf: "Served in small cups: the amount is one serving, whatever your cup size.", re: RE.gyokuro },
      src: { qty: ["uji"], temp: ["uji"], time: ["ippodo", "fukujuen"], origin: ["gjteaF", "uji"] },
      alts: [
        { src: "uji", text: "10 g (2 heaped tablespoons) with 60–70 ml at 40–60 °C; drinking alone: 5 g with 20–30 ml." },
        { src: "ippodo", text: "10 g / 80 ml, 60 °C, 90 s." },
        { src: "horii", text: "6 g / 50 ml, 40 °C, 80 s." },
        { src: "fukujuen", text: "3 g / 30 ml, 40 °C, 150 s." },
        { src: "gjteaF", text: "Yame producer (Kumaen): 3 g / about 30 ml, 50 °C, 2 min." },
      ],
    },
    {
      id: "matcha",
      name: "Matcha (Usucha)", q: ["té matcha"], aka: ["抹茶", "薄茶", "thin matcha", "powdered green tea"],
      type: "green", country: "Japan", region: "Kyoto (Uji)",
      origin: [{ name: "Uji", lat: 34.884, lng: 135.8 }],
      desc: "Shade-grown tencha leaf stone-ground to a fine powder and whisked into the water, so the whole leaf is drunk. Usucha is the thin, frothy everyday preparation; koicha is the thick ceremonial version.",
      brew: { g: 1.7, ml: 75, gTsp: 2, serving: true, t: [80, 90], s: null, method: "One bowl: sift, add water and whisk with a bamboo chasen until a fine froth forms.", re: RE.noneMatcha },
      src: { qty: ["uji"], temp: ["uji", "horii"], time: ["uji"], origin: ["uji"] },
      alts: [
        { src: "uji", text: "About 1.7 g (2 chashaku scoops) with 70–80 ml at about 80 °C." },
        { src: "horii", text: "Usucha: 2 g / 60 ml, 90 °C. Koicha: 4 g / 40 ml at 90 °C, kneaded." },
      ],
    },
    {
      id: "bancha",
      name: "Bancha", q: ["té bancha"], aka: ["番茶", "late harvest sencha"],
      type: "green", country: "Japan", region: "Kagoshima",
      origin: [{ name: "Kagoshima Prefecture", lat: 31.56, lng: 130.56 }],
      desc: "Late-harvest sencha made from larger, more mature leaves. Lighter in caffeine and umami, and brewed hot and quick. Bancha is also the base for hojicha and genmaicha.",
      brew: { g: 3, ml: 130, gTsp: 2, t: [100, 100], s: [30, 30], re: RE.roast },
      src: { qty: ["kago", "fukujuen"], temp: ["kago"], time: ["kago"], origin: ["kago", "kagoArea"] },
      alts: [{ src: "kago", text: "15 g for 5 cups (2–3 heaped tablespoons), boiling water, 30 s. Cup volume (130 ml) taken from Fukujuen's guide for the same tea family." }],
    },
    {
      id: "kukicha",
      name: "Kukicha (Stem tea)", aka: ["茎茶", "Bōcha", "棒茶", "Shiraore", "Karigane", "twig tea"],
      type: "green", country: "Japan", region: "Fukuoka (Yame)",
      origin: [{ name: "Yame", lat: 33.21194, lng: 130.55778 }],
      desc: "Made from the stems and stalks sorted out during sencha or gyokuro processing. Sweet, nutty and light, with less caffeine than leaf tea. Stems from gyokuro are called karigane or shiraore.",
      brew: { g: 5, ml: 150, gTsp: 2.5, t: [70, 70], s: [60, 60], re: RE.kukicha },
      src: { qty: ["gjteaF"], temp: ["gjteaF"], time: ["gjteaF"], origin: ["gjteaF"] },
      alts: [
        { src: "gjteaF", text: "Ushijima Seicha (Yame) gyokuro kukicha: 5 g / about 150 ml, 70 °C, about 1 min." },
        { src: "fukujuen", text: "Kariganecha: 3 g / 60 ml, 80 °C, 60 s." },
      ],
    },
    {
      id: "genmaicha",
      name: "Genmaicha", q: ["té con arroz tostado"], aka: ["玄米茶", "brown rice tea", "popcorn tea"],
      type: "green", country: "Japan", region: "Made throughout Japan (shown: Kagoshima)",
      origin: [{ name: "Kagoshima Prefecture", lat: 31.56, lng: 130.56 }],
      desc: "Bancha (or sencha) blended with roasted rice, some of which pops during roasting. Toasty, savoury and gentle.",
      brew: { g: 4, ml: 130, gTsp: 2, t: [100, 100], s: [30, 30], re: RE.roast },
      src: { qty: ["fukujuen", "kago"], temp: ["kago", "fukujuen"], time: ["kago", "fukujuen"], origin: ["kago"] },
      alts: [
        { src: "kago", text: "15 g for 5 cups, boiling water, 30 s." },
        { src: "horii", text: "12 g / 150 ml, 80 °C, 10 s." },
        { src: "tia", text: "3 to 4 minutes (Western-style brewing)." },
      ],
    },
    {
      id: "tamaryokucha",
      name: "Tamaryokucha", aka: ["玉緑茶", "Guricha", "curly sencha", "Ureshino tea"],
      type: "green", country: "Japan", region: "Kyushu — Saga (Ureshino), Kagoshima",
      origin: [{ name: "Ureshino", lat: 33.1, lng: 129.99 }, { name: "Kagoshima Prefecture", lat: 31.56, lng: 130.56 }],
      desc: "A Kyushu speciality: steamed green tea that skips the final straight-needle rolling, so the leaves stay curly ('comma' shaped). Smooth and mellow, with less astringency than sencha.",
      brew: { g: 2, ml: 60, gTsp: 1.7, t: [70, 80], s: [60, 60], re: RE.tama },
      src: { qty: ["kago", "uji"], temp: ["kago"], time: ["kago"], origin: ["kago", "w_ureshino"] },
      alts: [{ src: "kago", text: "Same method as sencha: 10 g for 5 cups, 70 °C (premium) or 80 °C (regular), about 1 min. Cup volume (60 ml) from the Uji guide." }],
    },

    // ======================= INDIA · NEPAL =======================
    {
      id: "darjeeling-chamong-ff-op",
      name: "Darjeeling First Flush (Chamong)", aka: ["Chamong FF", "Chamong Tea Estate"],
      q: ["Darjeeling Chamong FF OP", "Darjeeling Chamong First Flush OP", "Orange Pekoe", "Darjeeling primera cosecha", "té negro Darjeeling"], // search only: grades vary by lot
      type: "black", country: "India", region: "Darjeeling, West Bengal — Chamong Tea Garden",
      origin: [{ name: "Chamong Tea Garden", lat: 26.957435, lng: 88.153343 }],
      alt: "1,150–1,850 m", season: "First flush · spring (March–April)",
      desc: "Spring harvest from Chamong, a Darjeeling garden founded in 1871 and certified organic, part of the Chamong group of thirteen Darjeeling estates (100% China-variety bushes). First flushes are lightly oxidised: pale golden liquor with floral, green and fresh notes. OP (Orange Pekoe) is a whole-leaf grade.",
      brew: { g: 2.5, ml: 240, gTsp: 2.5, t: [85, 90], s: [120, 180], inf: "Drink without milk.", re: asGeneral(RE.blackPot) },
      src: { qty: ["makai"], temp: ["w_darj", "dilmah"], time: ["w_darj"], origin: ["w_chamong", "chamong", "tbi"] },
      alts: [
        { src: "makai", text: "Makaibari (Darjeeling producer): about 1 teaspoon (2–3 g) per 240 ml cup. Their 90–95 °C / 3–5 min refers to second flush." },
        { src: "w_darj", text: "First flushes: 85–90 °C, 2–3 min; 2–3 g per 150 ml." },
        { src: "dilmah", text: "Light, floral high-grown black teas can be brewed at 85 °C." },
        { src: "tia", text: "Darjeeling: 3 to 4 minutes, without milk." },
      ],
    },
    {
      id: "darjeeling-ff-badamtam",
      name: "Darjeeling First Flush (Badamtam)", q: ["primera cosecha"], aka: ["Darjeeling FF", "Lebong valley"],
      type: "black", country: "India", region: "Darjeeling — Lebong valley, Badamtam Tea Estate",
      origin: [{ name: "Badamtam Tea Estate", lat: 27.0944, lng: 88.2997 }],
      alt: "305–1,830 m", season: "First flush · spring (March–April)",
      desc: "A Goodricke-owned estate in the Lebong valley, about 17 km from Darjeeling town, known especially for its first flush teas. Bright, flowery and brisk.",
      brew: { g: 2.5, ml: 240, gTsp: 2.5, t: [85, 90], s: [120, 180], inf: "Drink without milk.", re: asGeneral(RE.blackPot) },
      src: { qty: ["makai"], temp: ["w_darj"], time: ["w_darj"], origin: ["w_badam", "tbi"] },
      alts: [
        { src: "w_darj", text: "First flushes: 85–90 °C, 2–3 min." },
        { src: "tia", text: "Darjeeling: 3 to 4 minutes, without milk." },
      ],
    },
    {
      id: "darjeeling-ff-singell",
      name: "Darjeeling First Flush (Singell)", q: ["primera cosecha"], aka: ["Darjeeling first flush 2026", "Kurseong"],
      type: "black", country: "India", region: "Darjeeling — Kurseong, Singell Tea Estate",
      origin: [{ name: "Singell Tea Estate, Kurseong (approx.)", lat: 26.89, lng: 88.28 }],
      season: "First flush · spring 2026 (March–April)",
      desc: "Organic first flush from the Singell estate on the slopes below Kurseong, in the southern part of the Darjeeling GI region. First flushes are the year's first spring picking: light, green-leaning, flowery and brisk.",
      brew: { g: 2.5, ml: 240, gTsp: 2.5, t: [85, 90], s: [120, 180], inf: "Drink without milk.", re: asGeneral(RE.blackPot) },
      src: { qty: ["makai"], temp: ["w_darj"], time: ["w_darj"], origin: ["tbi", "w_darj"] },
      alts: [
        { src: "w_darj", text: "First flushes: 85–90 °C, 2–3 min." },
        { src: "tia", text: "Darjeeling: 3 to 4 minutes, without milk." },
      ],
    },
    {
      id: "darjeeling-sf-makaibari",
      name: "Darjeeling Second Flush (Makaibari)", q: ["segunda cosecha"], aka: ["muscatel", "Darjeeling SF", "Kurseong"],
      type: "black", country: "India", region: "Darjeeling — Kurseong, Makaibari Tea Estate",
      origin: [{ name: "Makaibari Tea Estate", lat: 26.855478, lng: 88.267652 }],
      alt: "600–1,500 m", season: "Second flush · early summer (May–June)",
      desc: "Summer harvest from one of Darjeeling's oldest estates (opened 1859). Second flushes are more oxidised than first flushes: amber liquor and the famous 'muscatel' fruitiness.",
      brew: { g: 2.5, ml: 240, gTsp: 2.5, t: [90, 95], s: [180, 300], inf: "No milk or sugar.", re: RE.makaibari },
      src: { qty: ["makai"], temp: ["makai"], time: ["makai"], origin: ["w_makai", "tbi"] },
      alts: [{ src: "makai", text: "About 1 teaspoon (2–3 g) per 240 ml cup, 90–95 °C, 3–5 min." }],
    },
    {
      id: "assam-orthodox",
      name: "Assam Orthodox", q: ["Assam TGFOP", "té negro Assam"], aka: ["Assam first flush", "Assam whole leaf", "Camellia sinensis var. assamica"],
      type: "black", country: "India", region: "Assam — Brahmaputra valley (Upper Assam)",
      origin: [{ name: "Dibrugarh, Upper Assam", lat: 27.48, lng: 94.91 }],
      desc: "Whole-leaf black tea from the low, hot Brahmaputra valley, made from the native assamica variety. Malty, full-bodied and brisk; takes milk well.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 240], inf: "With or without milk.", re: asGeneral(RE.blackPot) },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["tia"], origin: ["w_assam"] },
      general: ["qty"],
    },
    {
      id: "assam-ctc",
      name: "Assam CTC", q: ["Assam BOP", "té negro Assam CTC"], aka: ["crush tear curl"],
      type: "black", country: "India", region: "Assam — Brahmaputra valley",
      origin: [{ name: "Dibrugarh, Upper Assam", lat: 27.48, lng: 94.91 }],
      desc: "Assam leaf processed by 'crush, tear, curl' machines into small granules. Brews fast, dark and strong — the backbone of breakfast blends and Indian chai.",
      brew: { g: 2.5, ml: 220, gTsp: 3, t: [90, 98], s: [180, 240], inf: "Best with milk.", re: RE.noneBroken },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["tia"], origin: ["w_assam"] },
      general: ["qty"],
    },
    {
      id: "nilgiri",
      name: "Nilgiri Black", q: ["té negro Nilgiri"], aka: ["Blue Mountains tea"],
      type: "black", country: "India", region: "Tamil Nadu — Nilgiri Hills",
      origin: [{ name: "Nilgiri Hills", lat: 11.375, lng: 76.758 }],
      alt: "around 2,000 m (average elevation of the range)",
      desc: "High-grown South Indian black tea. Bright, fragrant and smooth, with a clean finish; good both hot and iced.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 300], re: asGeneral(RE.blackPot) },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["dilmah"], origin: ["w_nilgiri"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "nepal-jun-chiyabari",
      name: "Jun Chiyabari Himalayan Black (Nepal)", q: ["té negro Nepal"], aka: ["Himalayan Imperial Black", "Dhankuta", "Hile"],
      type: "black", country: "Nepal", region: "Koshi Province — Hile, Dhankuta hills",
      origin: [{ name: "Jun Chiyabari Tea Garden", lat: 27.017, lng: 87.317 }],
      alt: "1,650–2,200 m",
      desc: "A small garden founded in 2000 in the hills of East Nepal, near the Darjeeling border, known for refined hand-crafted teas. Its black teas are honeyed and fruity.",
      brew: { g: 3, ml: 200, gTsp: 2.5, t: [95, 100], s: [240, 300], re: RE.junchi },
      src: { qty: ["junchi"], temp: ["junchi"], time: ["junchi"], origin: ["junchi"] },
      alts: [
        { src: "junchi", text: "1–2 teaspoons (3 g) per 200 ml. Bring water to a boil and switch off the heat. Imperial Black, HRHT, Himalayan Orange: 4–5 min. Himalayan Bouquet: 3–4 min." },
        { src: "junchi", text: "Cold brew (mizudashi): 9 g in about 1 litre cold water, 12 hours in the fridge." },
      ],
    },

    // ======================= SRI LANKA =======================
    {
      id: "ceylon-nuwara-eliya",
      name: "Ceylon Nuwara Eliya", q: ["Ceilán", "té negro Ceilán"], aka: ["Ceylon high grown"],
      type: "black", country: "Sri Lanka", region: "Central Province — Nuwara Eliya",
      origin: [{ name: "Nuwara Eliya", lat: 6.96667, lng: 80.76667 }],
      alt: "above 1,800 m (over 6,000 ft)",
      desc: "Sri Lanka's highest tea region. Light, bright, delicately floral 'champagne of Ceylon' teas.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [85, 85], s: [180, 180], re: asGeneral(RE.blackPot) },
      src: { qty: ["dilmah"], temp: ["dilmah"], time: ["dilmah"], origin: ["pct", "w_nuwara"] },
      general: ["time"],
      alts: [{ src: "dilmah", text: "Light, floral high-grown teas: 85 °C. Black tea: 3 min normal, 5 min strong." }],
    },
    {
      id: "ceylon-kandy",
      name: "Ceylon Kandy", q: ["Ceylon FOP", "Ceilán Kandy"], aka: ["Ceylon mid grown"],
      type: "black", country: "Sri Lanka", region: "Central Province — Kandy",
      origin: [{ name: "Kandy", lat: 7.2906, lng: 80.6337 }],
      alt: "600–1,200 m (2,000–4,000 ft)",
      desc: "Mid-grown tea from Sri Lanka's oldest growing district. Full, coppery and strong; good with milk.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 95], s: [180, 300], re: asGeneral(RE.blackPot) },
      src: { qty: ["dilmah"], temp: ["dilmah"], time: ["dilmah"], origin: ["pct"] },
      general: ["temp", "time"],
      alts: [{ src: "dilmah", text: "Black tea: 90–95 °C; 3 min normal, 5 min strong." }],
    },
    {
      id: "ceylon-uva",
      name: "Ceylon Uva", q: ["Ceilán Uva"], aka: ["Badulla"],
      type: "black", country: "Sri Lanka", region: "Uva Province",
      origin: [{ name: "Uva (Badulla)", lat: 6.9934, lng: 81.055 }],
      desc: "From the eastern slopes of the central hills. The dry seasonal winds give Uva teas a distinctive brisk, mellow character.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 180], inf: "With or without milk.", re: asGeneral(RE.blackPot) },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["tia"], origin: ["pct"] },
      general: ["qty"],
    },
    {
      id: "ceylon-dimbula",
      name: "Ceylon Dimbula", q: ["Ceilán Dimbula"], aka: ["Talawakele"],
      type: "black", country: "Sri Lanka", region: "Central Province — Dimbula (western slopes)",
      origin: [{ name: "Dimbula (Talawakele)", lat: 6.937, lng: 80.658 }],
      desc: "High-grown teas from the western slopes, shaped by the south-west monsoon. Crisp, refreshing and full-flavoured.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 240], inf: "With or without milk.", re: asGeneral(RE.blackPot) },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["tia"], origin: ["pct"] },
      general: ["qty"],
    },
    {
      id: "ceylon-ruhuna",
      name: "Ceylon Ruhuna (low grown)", q: ["Ceilán Ruhuna"], aka: ["Vithanakande"],
      type: "black", country: "Sri Lanka", region: "Southern Province — Ruhuna",
      origin: [{ name: "Ruhuna (Deniyaya)", lat: 6.343, lng: 80.558 }],
      alt: "low-lying (below 600 m)",
      desc: "Low-grown teas from the south of the island. Large black leaves and a heavy, sweet, malty cup.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 95], s: [180, 300], re: asGeneral(RE.blackPot) },
      src: { qty: ["dilmah"], temp: ["dilmah"], time: ["dilmah"], origin: ["pct"] },
      general: ["temp", "time"],
    },

    // ======================= AFRICA =======================
    {
      id: "kenya-black",
      name: "Kenya Black", q: ["té negro Kenia"], aka: ["Kericho", "Kenyan tea"],
      type: "black", country: "Kenya", region: "Rift Valley — Kericho highlands",
      origin: [{ name: "Kericho", lat: -0.36917, lng: 35.28389 }],
      desc: "Kenya is one of the world's largest tea exporters. Its highland teas, mostly grown by smallholders, are bright, brisk and strongly coloured, and are a key part of breakfast blends.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 240], inf: "With milk.", re: RE.noneBroken },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["tia"], origin: ["w_kericho", "ktda"] },
      general: ["qty"],
    },

    // ======================= CLASSIC BLENDS =======================
    {
      id: "english-breakfast",
      name: "English Breakfast", q: ["té negro English Breakfast", "desayuno inglés"], aka: ["breakfast tea"],
      type: "black", blend: true, country: "Blend", region: "Typically Assam, Ceylon and Kenyan teas",
      origin: [{ name: "Assam", lat: 27.48, lng: 94.91 }, { name: "Sri Lanka", lat: 7.2906, lng: 80.6337 }, { name: "Kenya", lat: -0.36917, lng: 35.28389 }],
      desc: "A robust black tea blend made to stand up to milk. Recipes vary, but Assam, Ceylon and African teas are the usual base.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 300], inf: "With milk; add milk after brewing.", re: RE.noneBroken },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["dilmah"], origin: ["w_ebt"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "irish-breakfast",
      name: "Irish Breakfast", q: ["té negro Irish Breakfast", "desayuno irlandés"], aka: ["Irish blend"],
      type: "black", blend: true, country: "Blend", region: "Mostly Assam teas",
      origin: [{ name: "Assam", lat: 27.48, lng: 94.91 }, { name: "Kenya", lat: -0.36917, lng: 35.28389 }],
      desc: "A strong, malty blend, usually dominated by Assam. Meant to be drunk with milk.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 300], inf: "With milk.", re: RE.noneBroken },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["dilmah"], origin: ["w_ibt"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "earl-grey",
      name: "Earl Grey", q: ["té negro Earl Grey"], aka: ["bergamot tea", "Lord Grey"],
      type: "black", blend: true, country: "Blend", region: "Black tea scented with bergamot (Calabria, Italy)",
      origin: [{ name: "Bergamot — Calabria", lat: 38.11, lng: 15.65 }],
      desc: "Black tea flavoured with oil of bergamot, a citrus grown mainly on the Calabrian coast of Italy. Named after the 2nd Earl Grey.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 240], inf: "With or without milk." },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["tia"], origin: ["w_earl"] },
      general: ["qty"],
    },

    // ======================= CHINA — WHITE · YELLOW =======================
    {
      id: "silver-needle",
      name: "Bai Hao Yin Zhen (Silver Needle)", q: ["té blanco Silver Needle", "aguja de plata"], aka: ["白毫银针", "Baihao Yinzhen"],
      type: "white", country: "China", region: "Fujian — Fuding & Zhenghe",
      origin: [{ name: "Fuding", lat: 27.2, lng: 120.2 }, { name: "Zhenghe", lat: 27.37, lng: 118.86 }],
      desc: "White tea made only from unopened, downy buds, simply withered and dried. Delicate, honeyed and sweet. The classic origins are Fuding and Zhenghe in north-east Fujian.",
      brew: { g: 2.5, ml: 220, gTsp: 1.5, t: [75, 80], s: [300, 300], sLabel: "up to 5 min", re: RE.white },
      src: { qty: ["dilmah"], temp: ["w_silver"], time: ["w_silver"], origin: ["w_silver", "w_fuding"] },
      general: ["qty"],
      alts: [{ src: "w_silver", text: "Around 75–80 °C; up to 5 minutes per brew, and more leaf than usual can be used." }],
    },
    {
      id: "bai-mu-dan",
      name: "Bai Mu Dan (White Peony)", q: ["té blanco Pai Mu Tan"], aka: ["白牡丹", "Pai Mu Tan"],
      type: "white", country: "China", region: "Fujian — Fuding & Zhenghe",
      origin: [{ name: "Fuding", lat: 27.2, lng: 120.2 }, { name: "Zhenghe", lat: 27.37, lng: 118.86 }],
      desc: "White tea of one bud and one or two young leaves (Fuding Da Bai and Zhenghe Da Bai cultivars). Fuller than Silver Needle, with floral, fresh-hay notes.",
      brew: { g: 2.5, ml: 220, gTsp: 1.5, t: [70, 80], s: [300, 300], sLabel: "up to 5 min", re: RE.whiteGen },
      src: { qty: ["dilmah"], temp: ["w_baimudan"], time: ["w_silver"], origin: ["w_baimudan"] },
      general: ["qty", "time"],
    },
    {
      id: "junshan-yinzhen",
      name: "Junshan Yinzhen (Yellow tea)", q: ["té amarillo"], aka: ["君山银针", "Junshan Silver Needle"],
      type: "yellow", country: "China", region: "Hunan — Junshan Island, Dongting Lake (Yueyang)",
      origin: [{ name: "Junshan Island", lat: 29.355, lng: 113.0025 }],
      desc: "One of China's rare yellow teas: buds gently 'smothered' (menhuang) after fixing, which mellows the green-tea grassiness into a soft, sweet cup. Grown on a small island in Dongting Lake.",
      brew: { g: 2.5, ml: 220, gTsp: 1.5, t: [75, 75], s: [120, 120], re: asGeneral(RE.greenPot) },
      src: { qty: ["dilmah"], temp: ["dilmah"], time: ["dilmah"], origin: ["w_junshan"] },
      general: ["qty", "temp", "time"],
      note: "No tea-specific brewing source found; the values shown are the general guideline for green tea.",
    },

    // ======================= CHINA — GREEN · SCENTED =======================
    {
      id: "longjing",
      name: "Xihu Longjing (Dragonwell)", q: ["té verde Lung Ching"], aka: ["西湖龙井", "Lung Ching", "Long Jing"],
      type: "green", country: "China", region: "Zhejiang — West Lake, Hangzhou",
      origin: [{ name: "West Lake, Hangzhou", lat: 30.24, lng: 120.12 }],
      desc: "China's most famous green tea, pan-fired and pressed flat by hand. Sweet, nutty (chestnut-like) and fresh, with a yellow-green infusion; good over several infusions.",
      brew: { g: 2.5, ml: 220, gTsp: 2, t: [75, 80], s: [120, 120], re: asGeneral(RE.greenPot) },
      src: { qty: ["dilmah"], temp: ["dilmah", "tia"], time: ["dilmah"], origin: ["w_longjing"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "biluochun",
      name: "Dongting Bi Luo Chun", q: ["té verde Pi Lo Chun"], aka: ["碧螺春", "Pi Lo Chun", "Green Snail Spring"],
      type: "green", country: "China", region: "Jiangsu — Dongting Mountains, Suzhou",
      origin: [{ name: "Dongting Mountains, Suzhou", lat: 31.08, lng: 120.42 }],
      desc: "Tiny, tightly spiralled downy leaves from the hills on Lake Tai, grown among fruit trees. Fruity, floral and delicate.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [75, 80], s: [120, 120], re: asGeneral(RE.greenPot) },
      src: { qty: ["dilmah"], temp: ["dilmah", "tia"], time: ["dilmah"], origin: ["w_biluochun"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "huangshan-maofeng",
      name: "Huangshan Mao Feng", q: ["té verde Mao Feng"], aka: ["黄山毛峰", "Yellow Mountain Fur Peak"],
      type: "green", country: "China", region: "Anhui — Huangshan (Fuxi town, Huizhou district)",
      origin: [{ name: "Huangshan", lat: 30.13, lng: 118.17 }],
      desc: "Spring green tea from the misty Yellow Mountains: slender, downy leaf-and-bud sets with a sweet, orchid-like aroma.",
      brew: { g: 2.5, ml: 220, gTsp: 2, t: [75, 80], s: [120, 120], re: asGeneral(RE.greenPot) },
      src: { qty: ["dilmah"], temp: ["dilmah", "tia"], time: ["dilmah"], origin: ["chinaculture", "w_maofeng"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "gunpowder",
      name: "Gunpowder (Pingshui Zhucha)", q: ["té verde Gunpowder", "té moruno"], aka: ["珠茶", "Pinhead", "Zhu Cha"],
      type: "green", country: "China", region: "Zhejiang — Pingshui (Shaoxing)",
      origin: [{ name: "Pingshui, Shaoxing", lat: 29.93, lng: 120.48 }],
      desc: "Green tea rolled into small, tight pellets that unfurl in the water. Strong, slightly smoky; the classic base for Maghrebi mint tea.",
      brew: { g: 3, ml: 150, gTsp: 3, t: [70, 80], s: [180, 240], re: asGeneral(RE.greenPot) },
      src: { qty: ["w_gunpowder"], temp: ["w_gunpowder"], time: ["tia"], origin: ["w_gunpowder"] },
      alts: [
        { src: "w_gunpowder", text: "1 teaspoon per 150 ml, 70–80 °C, about one minute (first and second brews)." },
        { src: "tia", text: "Gunpowder: 3 to 4 minutes, without milk." },
      ],
    },
    {
      id: "chun-mee",
      name: "Chun Mee", q: ["té verde Chun Mee"], aka: ["珍眉", "Precious Eyebrows"],
      type: "green", country: "China", region: "Zhejiang — Taishun County (originally Jiangxi)",
      origin: [{ name: "Taishun County", lat: 27.56, lng: 119.72 }],
      desc: "Green tea rolled into curved 'eyebrow' shapes. Plum-like, slightly tart and buttery.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [75, 80], s: [120, 120], re: asGeneral(RE.greenPot) },
      src: { qty: ["dilmah"], temp: ["dilmah", "tia"], time: ["dilmah"], origin: ["w_chunmee"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "jasmine",
      name: "Jasmine Green Tea", q: ["té verde jazmín"], aka: ["茉莉花茶", "Chun Hao", "Dragon Pearls"],
      type: "green", country: "China", region: "Fujian — Fuzhou",
      origin: [{ name: "Fuzhou", lat: 26.07, lng: 119.3 }],
      alt: "600–1,000 m (tea gardens)",
      desc: "Green tea scented by layering it with fresh jasmine blossoms, often several times. Fuzhou is the traditional centre of jasmine tea making.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [80, 80], s: [120, 180], re: asGeneral(RE.greenPot) },
      src: { qty: ["dilmah"], temp: ["tia"], time: ["tia"], origin: ["w_jasmine"] },
      general: ["qty", "temp"],
    },

    // ======================= CHINA · TAIWAN — OOLONG =======================
    {
      id: "tie-guan-yin",
      name: "Anxi Tie Guan Yin", q: ["té oolong"], aka: ["铁观音", "Tieguanyin", "Iron Goddess of Mercy", "Tie Kuan Yin"],
      type: "oolong", country: "China", region: "Fujian — Anxi County",
      origin: [{ name: "Anxi County", lat: 25.05, lng: 118.183 }],
      desc: "Rolled, lightly oxidised oolong from southern Fujian. Floral (orchid), creamy and long-lasting over many infusions.",
      brew: { g: 2.5, ml: 220, gTsp: 4, t: [90, 95], s: [180, 300], re: asGeneral(RE.oolongRolled) },
      src: { qty: ["dilmah"], temp: ["w_tgy"], time: ["tia"], origin: ["w_tgy", "w_anxi"] },
      general: ["qty", "time"],
    },
    {
      id: "da-hong-pao",
      name: "Wuyi Da Hong Pao", q: ["té oolong"], aka: ["大红袍", "Big Red Robe", "Wuyi rock tea", "yancha"],
      type: "oolong", country: "China", region: "Fujian — Wuyi Mountains",
      origin: [{ name: "Wuyi Mountains", lat: 27.717, lng: 117.683 }],
      alt: "about 200–2,158 m (range)",
      desc: "The most celebrated 'rock tea' from the cliffs of the Wuyi Mountains. Heavily roasted, mineral and dark-fruity.",
      brew: { g: 2.5, ml: 220, gTsp: 3, t: [100, 100], s: [180, 300], re: RE.dhp },
      src: { qty: ["dilmah"], temp: ["w_dhp"], time: ["tia"], origin: ["w_dhp", "w_wuyi"] },
      general: ["qty", "time"],
    },
    {
      id: "dong-ding",
      name: "Dong Ding Oolong", q: ["té oolong Formosa"], aka: ["凍頂烏龍", "Tung Ting", "Frozen Summit", "Taiwan oolong"],
      type: "oolong", country: "Taiwan", region: "Nantou — Lugu",
      origin: [{ name: "Lugu, Nantou", lat: 23.75, lng: 120.75 }],
      desc: "Taiwan's classic rolled oolong, medium-oxidised and roasted. Warm, nutty and sweet.",
      brew: { g: 2.5, ml: 220, gTsp: 4, t: [95, 100], s: [180, 300], re: RE.oolongRoasted },
      src: { qty: ["dilmah"], temp: ["tbrs"], time: ["tia"], origin: ["w_dongding"] },
      general: ["qty", "time"],
      alts: [{ src: "tbrs", text: "Tests at 80, 90 and 100 °C: high-mountain and Dong Ding oolongs taste better with boiling water." }],
    },
    {
      id: "alishan",
      name: "Alishan High Mountain Oolong", aka: ["阿里山高山茶", "Gao Shan", "Formosa oolong"],
      type: "oolong", country: "Taiwan", region: "Chiayi — Alishan",
      origin: [{ name: "Alishan", lat: 23.517, lng: 120.8 }],
      alt: "about 1,000–1,400 m (tea gardens)",
      desc: "Lightly oxidised, rolled 'high mountain' oolong (gaoshan) grown in cool, misty air. Creamy, floral and buttery.",
      brew: { g: 2.5, ml: 220, gTsp: 4, t: [95, 100], s: [180, 300], re: RE.oolongRolled },
      src: { qty: ["dilmah"], temp: ["tbrs"], time: ["tia"], origin: ["w_oolong", "w_alishan"] },
      general: ["qty", "time"],
    },
    {
      id: "oriental-beauty",
      name: "Oriental Beauty (Dongfang Meiren)", aka: ["東方美人", "Bai Hao oolong", "Formosa oolong", "Champagne oolong"],
      type: "oolong", country: "Taiwan", region: "Hsinchu — Beipu & Emei",
      origin: [{ name: "Beipu / Emei, Hsinchu", lat: 24.7, lng: 121.06 }],
      alt: "300–800 m",
      desc: "Heavily oxidised oolong made from leaves bitten by tea jassids (leafhoppers), which triggers a honey and ripe-fruit aroma. No pesticides can be used, or the insects would not come.",
      brew: { g: 2.5, ml: 220, gTsp: 1.5, t: [80, 90], s: [60, 120], re: RE.beauty },
      src: { qty: ["dilmah"], temp: ["tbrs", "w_dongfang"], time: ["w_dongfang"], origin: ["w_dongfang"] },
      general: ["qty"],
      alts: [{ src: "tbrs", text: "Oriental Beauty tastes better at 80–90 °C than with boiling water." }],
    },
    {
      id: "jin-xuan",
      name: "Jin Xuan (Milk Oolong)", q: ["té oolong Tailandia"], aka: ["金萱", "Jinxuan", "Tai Cha #12", "Doi Mae Salong"],
      type: "oolong", country: "Taiwan · Thailand", region: "Taiwan · Northern Thailand (Doi Mae Salong, Chiang Rai)",
      origin: [{ name: "Nantou, Taiwan", lat: 23.83, lng: 120.8 }, { name: "Doi Mae Salong, Thailand", lat: 20.17, lng: 99.62 }],
      desc: "A Taiwanese cultivar (Tai Cha #12) known for a natural creamy, milky note. Now also widely grown in northern Thailand.",
      brew: { g: 2.5, ml: 220, gTsp: 4, t: [85, 95], s: [180, 300], re: RE.oolongRolled },
      src: { qty: ["dilmah"], temp: ["w_jinxuan"], time: ["tia"], origin: ["w_jinxuan"] },
      general: ["qty", "time"],
    },

    // ======================= CHINA — BLACK · DARK =======================
    {
      id: "keemun",
      name: "Keemun (Qimen Hongcha)", q: ["té negro Keemun"], aka: ["祁门红茶", "Keemun black"],
      type: "black", country: "China", region: "Anhui — Qimen County",
      origin: [{ name: "Qimen County", lat: 29.854, lng: 117.717 }],
      desc: "A famous Chinese black tea, with a winey, fruity, slightly smoky 'Keemun aroma'; a traditional component of English breakfast blends.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 95], s: [180, 300], re: asGeneral(RE.blackPot) },
      src: { qty: ["dilmah"], temp: ["dilmah"], time: ["dilmah"], origin: ["w_keemun", "w_qimen"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "dian-hong",
      name: "Dian Hong (Yunnan Black)", q: ["té negro Yunnan"], aka: ["滇红", "Yunnan Golden", "golden tips", "Pine Needle"],
      type: "black", country: "China", region: "Yunnan — Fengqing",
      origin: [{ name: "Fengqing, Lincang", lat: 24.58, lng: 99.93 }],
      desc: "Yunnan black tea made from large-leaf assamica bushes. Golden buds, malty-sweet with notes of honey and cocoa.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 95], s: [180, 300], re: asGeneral(RE.blackPot) },
      src: { qty: ["dilmah"], temp: ["dilmah"], time: ["dilmah"], origin: ["w_dianhong"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "lapsang-souchong",
      name: "Lapsang Souchong (Zhengshan Xiaozhong)", q: ["té negro ahumado"], aka: ["正山小种", "smoked tea", "Tarry Lapsang"],
      type: "black", country: "China", region: "Fujian — Tongmu, Wuyi Mountains",
      origin: [{ name: "Tongmu, Wuyi", lat: 27.73, lng: 117.65 }],
      desc: "Black tea from the Wuyi Mountains, traditionally dried over pinewood fires for its smoky aroma. Considered by many to be the first black tea.",
      brew: { g: 2.5, ml: 150, gTsp: 2.5, t: [95, 95], s: [120, 180], re: RE.lapsang },
      src: { qty: ["w_lapsang"], temp: ["w_lapsang"], time: ["w_lapsang"], origin: ["w_lapsang", "w_wuyi"] },
      alts: [
        { src: "w_lapsang", text: "2–3 g per 150 ml, 95 °C, 2–3 min." },
        { src: "tia", text: "Lapsang Souchong: 4 to 5 minutes, without milk." },
      ],
    },
    {
      id: "puerh-shou",
      name: "Pu-erh Shou (Ripe)", q: ["té rojo"], aka: ["普洱熟茶", "Pu'er", "tuocha"],
      type: "dark", country: "China", region: "Yunnan — Xishuangbanna (Menghai), Pu'er",
      origin: [{ name: "Menghai, Xishuangbanna", lat: 21.96, lng: 100.45 }, { name: "Jingmai Mountain", lat: 22.184, lng: 100.007 }],
      desc: "Yunnan large-leaf tea that goes through accelerated pile fermentation (wo dui). Earthy, smooth and dark; called 'té rojo' in Spain. Often pressed into cakes or tuocha.",
      brew: { g: 2.5, ml: 220, gTsp: 3, t: [100, 100], s: [300, 300], sLabel: "up to 5 min", re: RE.puerhShou },
      src: { qty: ["dilmah"], temp: ["w_puer"], time: ["w_puer"], origin: ["w_puer"] },
      general: ["qty"],
    },
  ];

  const RE_NONE = { broken: RE.noneBroken, herbal: RE.noneHerbal, matcha: RE.noneMatcha };
  return { SOURCES, T, GEN, GUIDE, GRADES, RE_DEFAULT, RE_NONE };
})();
