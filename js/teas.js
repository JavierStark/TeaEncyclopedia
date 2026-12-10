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
    zimm2025: { name: "Heliyon 11 (2025) — “Let's have another cup of green tea!”: a 2nd infusion of 17 loose-leaf green teas", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11908554/", kind: "study" },
    hicks1996: { name: "Food Research International 29 (1996) — Caffeine over three successive brews of black, oolong and green tea", url: "https://doi.org/10.1016/0963-9969(96)00038-5", kind: "study" },
    fernando2015: { name: "Nutrition Journal 14 (2015) — Extraction from CTC black tea over brewing time", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4520228/", kind: "study" },

    // ---- Caffeine
    fscCaf: { name: "Food Safety Commission of Japan — Fact sheet: caffeine in food (2018), from Japan's Standard Tables of Food Composition", url: "https://www.fsc.go.jp/factsheets/index.data/factsheets_caffeine.pdf", kind: "official" },
    mextTea: { name: "Ministry of Education (MEXT), Japan — Standard Tables of Food Composition 2020: how the tea infusions were made and which teas were measured", url: "https://www.mext.go.jp/content/20201225-mxt_kagsei-mext_01110_011.pdf", kind: "official" },
    jetroTea: { name: "JETRO (Japan External Trade Organization) — About Japanese green tea: caffeine level of each tea", url: "https://japan-food.jetro.go.jp/greentea/uk/about.html", kind: "official" },
    maffTypes: { name: "Ministry of Agriculture, Forestry and Fisheries of Japan — Types of Japanese tea (gyokuro is rich in caffeine; bancha and hojicha vary)", url: "https://www.maff.go.jp/j/seisan/tokusan/cha/attach/pdf/tea_export-4.pdf", kind: "official" },
    shizuokaTea: { name: "Shizuoka Prefecture, Tea Promotion Division — Types of tea and their benefits (hojicha is low in caffeine)", url: "https://www.pref.shizuoka.jp/kensei/introduction/soshiki/1002123/1041029/chanomiyako/1040637/1027282.html", kind: "official" },
    kokusenCaf: { name: "National Consumer Affairs Center of Japan (2021) — Caffeine in drinks: hojicha and genmaicha also contain caffeine", url: "https://www.kokusen.go.jp/news/data/n-20211104_3.html", kind: "official" },
    canDecaf: { name: "Government of Canada, Food and Drug Regulations B.20.005 — Decaffeinated tea: not more than 0.4% caffeine", url: "https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.%2C_c._870/section-B.20.005-20060322.html", kind: "official" },
    sarcFaq: { name: "South African Rooibos Council — FAQ: rooibos is naturally caffeine free", url: "https://sarooibos.co.za/frequently-asked-questions/", kind: "industry" },
    chin2008: { name: "Journal of Analytical Toxicology 32 (2008) — Caffeine content of brewed teas: 14–61 mg a cup, no trend by kind of tea", url: "https://doi.org/10.1093/jat/32.8.702", kind: "study" },
    ayakdas2025: { name: "Foods 14, 2313 (2025) — Caffeine in green, white, yellow, oolong, black and pu-erh infusions by brewing time and temperature", url: "https://doi.org/10.3390/foods14132313", kind: "study" },
  };

  // Resteeping: brewing the same leaves again, at the same cup amount. Teas with their own sources get a plan here;
  // every other steeped tea falls back to RE_DEFAULT for its kind (matcha is whisked, so it has none). Two kinds:
  //   same  the brew above, repeated: `steeps` are the 2nd, 3rd... infusions; `up` = °C hotter than the 1st brew,
  //         `s` = seconds (0 = pour at once), `add` = seconds longer than the 1st brew, `same` = as the 1st brew
  //   none  not resteeped: `notes` say why
  // `gen` flags values that are general guidance (shown with *): `qty` (leaf), `temp`, `time`.
  // `notes` say what each source says, with its references.
  const UP_NOTE = { t: "“Slightly hotter” is shown here as 10 °C hotter per brew: pouring water from one vessel to another cools it by 5–10 °C.", src: ["maff"], gen: true };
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
    green: { how: "same", n: "2", steeps: [{ same: true }],
      notes: [{ t: "A 2nd cup with the same water and time still holds most of the first cup's catechins and caffeine (median 96% of EGCG, 83% of caffeine) and about half its theanine, the amino acid behind the sweet, savoury taste. Only two cups were tested.", src: ["zimm2025"] }] },
    // Oolong at 2 g per 100 ml of boiling water, a cup-strength ratio: infusion times from the study
    oolongRolled: { how: "same", n: "about 6", steeps: [90, 120, 150, 300, 600].map((x) => ({ s: [x, x] })),
      notes: [{ t: "Brewed at cup strength (2 g per 100 ml of boiling water), rolled oolong gave 6 infusions: 2.5, 1.5, 2, 2.5, 5 and 10 min. The 1st runs longer while the balls open; the first 3 were the sweetest.", src: ["nchu"] }] },
    oolongRoasted: { how: "same", n: "about 10", steeps: [90, 120, 150, 210, 300, 420, 600, 900, 1800].map((x) => ({ s: [x, x] })),
      notes: [{ t: "Brewed at cup strength (2 g per 100 ml of boiling water), roasted oolong stayed sweet and mellow over 10 infusions: 2.5, 1.5, 2, 2.5, 3.5, 5, 7, 10, 15 and 30 min, as roasting leaves taste compounds that dissolve slowly. The 8th and 10th were noticeably weaker.", src: ["nchu"] }] },
    black: { how: "same", n: "2", steeps: [{ add: 60, gen: ["time"] }],
      notes: [
        { t: "Over three successive brews, about 69%, 23% and 8% of the caffeine came out in the 1st, 2nd and 3rd: a 2nd cup is lighter, and a 3rd is nearly spent.", src: ["hicks1996"] },
        { t: "The 2nd cup is shown with the same water, 1 minute longer.", src: [], gen: true }] },
    dark: { how: "same", n: "4 or more", steeps: [{ add: 60 }, { add: 120 }, { add: 180 }].map((x) => Object.assign(x, { gen: ["time"] })),
      notes: [
        { t: "Raw pu-erh gives many infusions: brewed 14 times in a study (with more leaf, 5 g in 110 ml), it was best from the 3rd to the 7th.", src: ["peng2025"] },
        { t: "Later cups are shown with the same boiling water, each 1 minute longer.", src: [], gen: true },
        { t: "A quick rinse of a few seconds before the first infusion is common; good aged pu-erh gives many infusions.", src: ["w_puer"] }] },
  };
  RE.noneBroken = { how: "none", notes: [
    { t: "Not resteeped: CTC, broken-leaf and bagged black tea is cut small to infuse fast, and gives up its flavour in one steep.", src: ["unileverCtc", "fernando2015"] }] };
  RE.noneHerbal = { how: "none", notes: [
    { t: "Not resteeped: herbal and fruit infusions are made as a single infusion of 5–10 minutes in freshly boiled water.", src: ["teeverband"] }] };
  RE.noneMatcha = { how: "none", notes: [{ t: "Not resteeped: matcha is whisked and drunk whole, so no leaves are left to brew again.", src: ["maff"] }] };
  // Category-level copies: a method applied beyond the teas it was written for is general guidance
  const asGeneral = (r) => Object.assign({}, r, {
    gen: ["qty", "temp", "time"], notes: r.notes.map((n) => Object.assign({}, n, { gen: true })),
    steeps: r.steeps && r.steeps.map((st) => Object.assign({}, st, { gen: ["temp", "time"] })),
  });
  const withNote = (r, note) => Object.assign({}, r, { notes: [note, ...r.notes] });
  RE.whiteGen = asGeneral(RE.white);
  RE.greenGen = asGeneral(RE.green);
  RE.blackGen = asGeneral(RE.black);
  RE.oolong = asGeneral(RE.oolongRolled);
  RE.beauty = withNote(RE.oolong, { t: "The leaves can be steeped many times, each time a little longer.", src: ["w_dongfang"] });
  RE.dhp = withNote(asGeneral(RE.oolongRoasted), { t: "Boiling water; it keeps its flavour for nine steepings, and some find the 3rd and 4th the best. In a study of 14 infusions, 4 to 10 were worthwhile depending on the grade, and about 70% of the caffeine came out in the first 3.", src: ["w_dhp", "zhang2020"] });
  RE.makaibari = withNote(RE.blackGen, { t: "Second flush Darjeeling is ideal for multiple infusions; each brew brings out different notes.", src: ["makai"] });
  RE.junchi = withNote(RE.blackGen, { t: "The producer brews it many times over, until the taste turns bland.", src: ["junchi"] });
  RE.lapsang = withNote(RE.blackGen, { t: "Suited to multiple infusions.", src: ["w_lapsang"] });
  RE.puerh = RE.dark;
  RE.puerhShou = withNote(RE.dark, { t: "The study was on raw pu-erh; ripe pu-erh is brewed the same way here.", src: [], gen: true });
  // Default per kind of tea, for every steeped tea without its own resteeping figures (flagged as general)
  const RE_DEFAULT = {
    green: RE.greenGen, white: RE.whiteGen, yellow: RE.greenGen, oolong: RE.oolong,
    black: RE.blackGen, dark: asGeneral(RE.dark), herbal: RE.noneHerbal,
  };

  // Category-level guidance reused where no tea-specific figure exists (flagged in the UI)
  const GEN = {
    // Dilmah: "Use 2.5g of tea per 220ml water"; UK TIA: "1 rounded teaspoon of loose tea for each cup"
    qty: { g: 2.5, ml: 220 },
  };

  // Brewing guideline per kind of tea, for teas without their own curated entry (list built by
  // tools/build_catalog.py into js/catalog.js). Always shown as general guidance, never as tea-specific.
  const GUIDE = {
    black: { label: "black tea", brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 300], re: RE.blackGen },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["dilmah"] } },
    green: { label: "green tea", brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [75, 80], s: [120, 120], re: RE.greenGen },
      src: { qty: ["dilmah"], temp: ["dilmah", "tia"], time: ["dilmah"] } },
    green_jp: { label: "Japanese green tea (sencha style)", brew: { g: 3, ml: 60, gTsp: 1.7, t: [70, 80], s: [60, 90], re: RE.sencha },
      src: { qty: ["uji", "fukujuen"], temp: ["kago", "uji"], time: ["kago"] } },
    hojicha: { label: "hojicha (roasted green tea)", brew: { g: 3, ml: 130, gTsp: 2, t: [100, 100], s: [30, 30], inf: "Serve immediately.", re: RE.roast },
      src: { qty: ["kago", "fukujuen"], temp: ["kago", "fukujuen"], time: ["kago", "fukujuen"] } },
    matcha: { label: "matcha", brew: { g: 1.7, ml: 75, gTsp: 2, serving: true, t: [80, 90], s: null, method: "One bowl: sift, add water and whisk with a bamboo chasen until a fine froth forms." },
      src: { qty: ["uji"], temp: ["uji", "horii"], time: ["uji"] } },
    white: { label: "white tea", brew: { g: 2.5, ml: 220, gTsp: 1.5, t: [75, 80], s: [300, 300], sLabel: "up to 5 min", re: RE.whiteGen },
      src: { qty: ["dilmah"], temp: ["w_silver"], time: ["w_silver"] } },
    yellow: { label: "yellow tea", brew: { g: 2.5, ml: 220, gTsp: 1.5, t: [75, 75], s: [120, 120], re: RE.greenGen },
      src: { qty: ["dilmah"], temp: ["dilmah"], time: ["dilmah"] } },
    oolong: { label: "oolong", brew: { g: 2.5, ml: 220, gTsp: 3, t: [85, 95], s: [120, 300], re: RE.oolong },
      src: { qty: ["dilmah"], temp: ["dilmah", "tbrs"], time: ["dilmah", "tia"] } },
    dark: { label: "pu-erh / dark tea", brew: { g: 2.5, ml: 220, gTsp: 3, t: [100, 100], s: [300, 300], sLabel: "up to 5 min", re: asGeneral(RE.dark) },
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
      brew: { g: 2.5, ml: 240, gTsp: 2.5, t: [85, 90], s: [120, 180], inf: "Drink without milk.", re: RE.blackGen },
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
      brew: { g: 2.5, ml: 240, gTsp: 2.5, t: [85, 90], s: [120, 180], inf: "Drink without milk.", re: RE.blackGen },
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
      brew: { g: 2.5, ml: 240, gTsp: 2.5, t: [85, 90], s: [120, 180], inf: "Drink without milk.", re: RE.blackGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 240], inf: "With or without milk.", re: RE.blackGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 300], re: RE.blackGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [85, 85], s: [180, 180], re: RE.blackGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 95], s: [180, 300], re: RE.blackGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 180], inf: "With or without milk.", re: RE.blackGen },
      src: { qty: ["dilmah", "tia"], temp: ["tia"], time: ["tia"], origin: ["pct"] },
      general: ["qty"],
    },
    {
      id: "ceylon-dimbula",
      name: "Ceylon Dimbula", q: ["Ceilán Dimbula"], aka: ["Talawakele"],
      type: "black", country: "Sri Lanka", region: "Central Province — Dimbula (western slopes)",
      origin: [{ name: "Dimbula (Talawakele)", lat: 6.937, lng: 80.658 }],
      desc: "High-grown teas from the western slopes, shaped by the south-west monsoon. Crisp, refreshing and full-flavoured.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 98], s: [180, 240], inf: "With or without milk.", re: RE.blackGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 95], s: [180, 300], re: RE.blackGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 1.5, t: [75, 75], s: [120, 120], re: RE.greenGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 2, t: [75, 80], s: [120, 120], re: RE.greenGen },
      src: { qty: ["dilmah"], temp: ["dilmah", "tia"], time: ["dilmah"], origin: ["w_longjing"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "biluochun",
      name: "Dongting Bi Luo Chun", q: ["té verde Pi Lo Chun"], aka: ["碧螺春", "Pi Lo Chun", "Green Snail Spring"],
      type: "green", country: "China", region: "Jiangsu — Dongting Mountains, Suzhou",
      origin: [{ name: "Dongting Mountains, Suzhou", lat: 31.08, lng: 120.42 }],
      desc: "Tiny, tightly spiralled downy leaves from the hills on Lake Tai, grown among fruit trees. Fruity, floral and delicate.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [75, 80], s: [120, 120], re: RE.greenGen },
      src: { qty: ["dilmah"], temp: ["dilmah", "tia"], time: ["dilmah"], origin: ["w_biluochun"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "huangshan-maofeng",
      name: "Huangshan Mao Feng", q: ["té verde Mao Feng"], aka: ["黄山毛峰", "Yellow Mountain Fur Peak"],
      type: "green", country: "China", region: "Anhui — Huangshan (Fuxi town, Huizhou district)",
      origin: [{ name: "Huangshan", lat: 30.13, lng: 118.17 }],
      desc: "Spring green tea from the misty Yellow Mountains: slender, downy leaf-and-bud sets with a sweet, orchid-like aroma.",
      brew: { g: 2.5, ml: 220, gTsp: 2, t: [75, 80], s: [120, 120], re: RE.greenGen },
      src: { qty: ["dilmah"], temp: ["dilmah", "tia"], time: ["dilmah"], origin: ["chinaculture", "w_maofeng"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "gunpowder",
      name: "Gunpowder (Pingshui Zhucha)", q: ["té verde Gunpowder", "té moruno"], aka: ["珠茶", "Pinhead", "Zhu Cha"],
      type: "green", country: "China", region: "Zhejiang — Pingshui (Shaoxing)",
      origin: [{ name: "Pingshui, Shaoxing", lat: 29.93, lng: 120.48 }],
      desc: "Green tea rolled into small, tight pellets that unfurl in the water. Strong, slightly smoky; the classic base for Maghrebi mint tea.",
      brew: { g: 3, ml: 150, gTsp: 3, t: [70, 80], s: [180, 240], re: RE.greenGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [75, 80], s: [120, 120], re: RE.greenGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [80, 80], s: [120, 180], re: RE.greenGen },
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
      brew: { g: 2.5, ml: 220, gTsp: 4, t: [90, 95], s: [180, 300], re: RE.oolong },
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
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 95], s: [180, 300], re: RE.blackGen },
      src: { qty: ["dilmah"], temp: ["dilmah"], time: ["dilmah"], origin: ["w_keemun", "w_qimen"] },
      general: ["qty", "temp", "time"],
    },
    {
      id: "dian-hong",
      name: "Dian Hong (Yunnan Black)", q: ["té negro Yunnan"], aka: ["滇红", "Yunnan Golden", "golden tips", "Pine Needle"],
      type: "black", country: "China", region: "Yunnan — Fengqing",
      origin: [{ name: "Fengqing, Lincang", lat: 24.58, lng: 99.93 }],
      desc: "Yunnan black tea made from large-leaf assamica bushes. Golden buds, malty-sweet with notes of honey and cocoa.",
      brew: { g: 2.5, ml: 220, gTsp: 2.5, t: [90, 95], s: [180, 300], re: RE.blackGen },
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

  // Caffeine: a 4-step scale for a cup brewed as shown (0 = caffeine-free). Anchored on Japan's official
  // figures per 100 ml of brewed tea: gyokuro 160 mg, matcha about 70 mg (48 mg in a 70 ml bowl),
  // black tea 30 mg, sencha and oolong 20 mg; "low" teas are rated low by JETRO, or decaffeinated.
  // Each rating: lvl, notes [{t, src}], gen = true when the figure is for the kind of tea, not this tea.
  const CAF_SCALE = [
    { lvl: 0, label: "Caffeine-free", text: "No caffeine: not made from the tea plant." },
    { lvl: 1, label: "Low", text: "Less than a cup of sencha: roasted, rice-blended or later-leaf teas, and decaffeinated tea." },
    { lvl: 2, label: "Moderate", text: "About 20 mg per 100 ml, as in sencha and oolong." },
    { lvl: 3, label: "High", text: "About 30 mg per 100 ml, as in black tea." },
    { lvl: 4, label: "Very high", text: "Shade-grown Japanese teas: about 70 mg per 100 ml in a bowl of matcha, 160 mg in gyokuro." },
  ];
  const CAF_VARIES = { t: "Caffeine depends as much on the tea and how it is brewed as on its kind: more leaf, hotter water, a longer steep or broken leaf in bags all give more. Measured teas varied more within a kind than between kinds.", src: ["chin2008", "ayakdas2025"] };
  const CAF_RESTEEP = { t: "A 2nd infusion of the same leaves holds much less: in one study about 69%, 23% and 8% of the caffeine came out in the 1st, 2nd and 3rd brews.", src: ["hicks1996"] };
  const caf = (lvl, notes, gen) => ({ lvl, notes, gen: !!gen });
  const CAF = {
    gyokuro: caf(4, [{ t: "The most caffeine of any common tea: about 160 mg per 100 ml (10 g of leaf in 60 ml at 60 °C, 2.5 min). Shading the bushes before picking raises it; the cool water keeps the bitterness down.", src: ["fscCaf", "maffTypes", "jetroTea"] }]),
    matcha: caf(4, [{ t: "The whole powdered leaf is drunk: matcha is 3.2% caffeine, so a 1.5 g bowl in 70 ml holds about 48 mg.", src: ["fscCaf", "jetroTea"] }]),
    matchaMix: caf(4, [{ t: "Rated like plain matcha, whose bowl of 1.5 g holds about 48 mg of caffeine. Latte and flavoured mixes have less matcha per spoon, so check the packet.", src: ["fscCaf"] }], true),
    sencha: caf(2, [{ t: "About 20 mg per 100 ml (10 g of leaf in 430 ml at 90 °C, 1 min): medium for a Japanese tea. Brewed stronger, as in a small cup, it holds more.", src: ["fscCaf", "jetroTea"] }]),
    senchaGen: caf(2, [{ t: "No figure was found for this tea itself; it is shown like sencha, about 20 mg per 100 ml.", src: ["fscCaf", "jetroTea"] }], true),
    hojicha: caf(1, [{ t: "Lower in caffeine than other green teas: it is roasted from bancha and stems. It is still not caffeine-free.", src: ["jetroTea", "shizuokaTea", "kokusenCaf"] }]),
    genmaicha: caf(1, [{ t: "Low: the toasted rice has no caffeine, so a spoonful holds less tea leaf. It is still not caffeine-free.", src: ["jetroTea", "kokusenCaf"] }]),
    bancha: caf(1, [{ t: "No figure was found for bancha itself, and its make-up varies widely. It is rated like hojicha and genmaicha, which are made from it and are low in caffeine.", src: ["maffTypes", "jetroTea"] }], true),
    black: caf(3, [{ t: "About 30 mg per 100 ml (5 g of leaf in 360 ml of boiling water, 1.5–4 min), measured on Dimbula, Uva and Ruhuna (Ceylon), Darjeeling, Assam and Kenyan teas.", src: ["fscCaf", "mextTea"] }]),
    blackGen: caf(3, [{ t: "No figure was found for this tea itself; it is shown like black tea, about 30 mg per 100 ml.", src: ["fscCaf", "mextTea"] }], true),
    blackBroken: caf(3, [
      { t: "Black tea holds about 30 mg per 100 ml.", src: ["fscCaf", "mextTea"] },
      { t: "Small, broken leaf gives up caffeine faster: brewed in the cup, black tea bags gave about 39 mg per 200 ml against 24 mg for loose leaf.", src: ["ayakdas2025"] }], true),
    oolong: caf(2, [{ t: "About 20 mg per 100 ml, like sencha (15 g of leaf in 650 ml at 90 °C, 30 s). In a study, oolong gave the least caffeine of six kinds of tea in short, cool steeps, and as much as green or black tea after 5 min with boiling water.", src: ["fscCaf", "ayakdas2025"] }], true),
    green: caf(2, [{ t: "Green tea: 2 g in 200 ml at 80 °C gave 11 mg of caffeine after 2 min and 23 mg after 5 min in a study, about as much as black tea brewed the same way. It is usually brewed cooler and shorter, so a cup tends to hold less.", src: ["ayakdas2025", "fscCaf"] }], true),
    white: caf(2, [{ t: "Often said to be low in caffeine, but the buds it is made from are rich in it. Brewed cool, a cup is moderate: 2 g in 200 ml at 80 °C gave 6 mg after 2 min and 26 mg after 5 min in a study, about as much as green tea.", src: ["ayakdas2025", "chin2008"] }], true),
    yellow: caf(2, [{ t: "Shown like green tea. In one study, the few yellow teas tested gave the most caffeine of six kinds (37 mg per 200 ml after 5 min at 80 °C), so it may be higher.", src: ["ayakdas2025"] }], true),
    dark: caf(3, [{ t: "Pu-erh gave about as much caffeine as black tea in a study (25 against 23 mg per 200 ml after 5 min at 80 °C), and more with longer, hotter steeps.", src: ["ayakdas2025"] }], true),
    rooibos: caf(0, [{ t: "Naturally caffeine-free: rooibos is a South African herb, not the tea plant.", src: ["sarcFaq"] }, { t: "No caffeine was detected in herbal teas.", src: ["chin2008"] }]),
    herbal: caf(0, [{ t: "Rooibos and honeybush are herbs, not the tea plant, and have no caffeine. A blend is caffeine-free if it adds no tea, mate, guarana or coffee: check the packet.", src: ["sarcFaq", "chin2008"] }], true),
    decaf: caf(1, [{ t: "Decaffeinated tea still keeps a little caffeine: measured decaf teas held under 12 mg a cup, and Canada allows up to 0.4% in the leaf.", src: ["chin2008", "canDecaf"] }]),
  };
  // Curated teas → rating
  const CAF_BY_ID = {
    "hojicha-kagoshima": CAF.hojicha, "sencha-kagoshima": CAF.sencha, "fukamushi-sencha": CAF.senchaGen, gyokuro: CAF.gyokuro,
    matcha: CAF.matcha, bancha: CAF.bancha, kukicha: CAF.senchaGen, genmaicha: CAF.genmaicha, tamaryokucha: CAF.senchaGen,
    "darjeeling-chamong-ff-op": CAF.black, "darjeeling-ff-badamtam": CAF.black, "darjeeling-ff-singell": CAF.black,
    "darjeeling-sf-makaibari": CAF.black, "assam-orthodox": CAF.black, "assam-ctc": CAF.blackBroken, nilgiri: CAF.blackGen,
    "nepal-jun-chiyabari": CAF.blackGen, "ceylon-nuwara-eliya": CAF.blackGen, "ceylon-kandy": CAF.blackGen, "ceylon-uva": CAF.black,
    "ceylon-dimbula": CAF.black, "ceylon-ruhuna": CAF.black, "kenya-black": CAF.black, "english-breakfast": CAF.blackBroken,
    "irish-breakfast": CAF.blackBroken, "earl-grey": CAF.blackGen, keemun: CAF.blackGen, "dian-hong": CAF.blackGen,
    "lapsang-souchong": CAF.blackGen, "silver-needle": CAF.white, "bai-mu-dan": CAF.white, "junshan-yinzhen": CAF.yellow,
    longjing: CAF.green, biluochun: CAF.green, "huangshan-maofeng": CAF.green, gunpowder: CAF.green, "chun-mee": CAF.green,
    jasmine: CAF.green, "tie-guan-yin": CAF.oolong, "da-hong-pao": CAF.oolong, "dong-ding": CAF.oolong, alishan: CAF.oolong,
    "oriental-beauty": CAF.oolong, "jin-xuan": CAF.oolong, "puerh-shou": CAF.dark,
  };
  // Catalogue teas → rating by the guideline they follow (always general)
  const CAF_BY_GUIDE = {
    black: CAF.blackGen, green: CAF.green, green_jp: CAF.senchaGen, hojicha: CAF.hojicha, matcha: CAF.matchaMix,
    white: CAF.white, yellow: CAF.yellow, oolong: CAF.oolong, dark: CAF.dark, rooibos: CAF.herbal,
    "tea:genmaicha": CAF.genmaicha, "tea:bancha": CAF.bancha,
  };
  T.forEach((t) => { t.caf = CAF_BY_ID[t.id]; });
  const CAFFEINE = { SCALE: CAF_SCALE, R: CAF, BY_GUIDE: CAF_BY_GUIDE, VARIES: CAF_VARIES, RESTEEP: CAF_RESTEEP };

  const RE_NONE = { broken: RE.noneBroken, herbal: RE.noneHerbal, matcha: RE.noneMatcha };
  return { SOURCES, T, GEN, GUIDE, GRADES, RE_DEFAULT, RE_NONE, CAFFEINE };
})();
