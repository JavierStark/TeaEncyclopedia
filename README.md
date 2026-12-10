# Tea Encyclopedia

A mobile-first web page with the three numbers you need to brew a tea (**leaf quantity, water temperature and steeping time**), plus its origin on a map, for teas from around the world.

**Live:** https://javiertorralbo.dev/TeaEncyclopedia/

## Features

- Search by name, alias (Japanese and Chinese names; Spanish and shop product names also match, though the app shows English names only), type, country or region
- Filter by tea type, or show only your saved teas
- Quantity in **grams or teaspoons**, temperature in **°C or °F**, scaled to your cup size
- Steeping timer with sound, vibration and a reset button
- **Resteeping** for every tea where it applies: pick the 2nd, 3rd ... infusion and the card and timer switch to its water and time. The leaf amount stays as for the first cup, so it works with a cup filter or scaled up for a teapot. Figures come from Japan's Ministry of Agriculture (Japanese teas) and from studies that brewed the same leaves several times at cup strength (green, oolong, black). Teas without their own figures, flavoured blends included, get the default for their kind (green, white, yellow, oolong, black, dark), flagged as general; a blend that mixes in a second base follows the base it is listed under. Not offered, with the reason shown, for matcha and other powders, broken-leaf/CTC, breakfast-style, chai and iced black teas, and herbal or fruit infusions. A food-safety note (NASA's tea guidance) advises not leaving wet leaves for more than 2 hours
- **Caffeine level** for every tea, on a four-bolt scale: Low (hojicha, genmaicha, bancha, decaf), Moderate (sencha, most green, white, yellow and oolong teas), High (black, pu-erh), Very high (gyokuro, matcha), or caffeine-free (rooibos, honeybush). Anchored on Japan's official figures per 100 ml (Food Safety Commission / MEXT food tables: gyokuro 160 mg, black 30 mg, sencha and oolong 20 mg, matcha 48 mg a bowl) and JETRO's caffeine levels, with lab studies for Chinese teas. Levels taken from the tea's kind are marked `*`; the page also explains that brewing changes caffeine as much as the kind of tea does
- Origin map for every tea (Leaflet with OpenStreetMap tiles) and a world map of all teas
- **Leaf grade** (OP, FOP, BOP ...): tea names leave grades out, since the same tea is sold in different grades. Where leaf size changes brewing (single-origin black teas), a whole/broken leaf switch adjusts the steep time, and each grade opens tappable letter tiles; a glossary page explains them all
- **Share a tea**: the share button draws the tea's tag (name, origin, caffeine, leaf, water and time, in the page's label style). On phones it opens the share sheet with the tag as a photo and the link in the caption, so WhatsApp, Instagram and others get the picture. On computers it copies a short link (`/t/<tea>`) and offers the image to copy or download, or a WhatsApp message. The link shows the same tag as its preview in chats and social media, then opens the tea. Links to the site itself get their own preview image too
- **Quick access**: star teas to keep them at the top; the list is saved on your device (localStorage)
- Every value cites its sources, each labelled by kind: Official, Producer, Industry body, Study or Reference
- About 630 teas: a curated core with tea-specific sources, plus the wider range of pure teas and flavoured blends sold by tea shops (search also matches their product names)
- **Installable**: add it to your phone's home screen; it opens full screen and works offline

## Data policy

Brewing values come, in order of preference, from:

1. Official and regional tea bodies, e.g. the Kagoshima Prefectural Tea Association, the Kyoto (Ujicha) tea chamber, Tea Board of India, Sri Lanka Tea Board, Taiwan TBRS
2. Tea producers, e.g. Makaibari, Jun Chiyabari, Fukujuen, Horii Shichimeien, Ippodo, Dilmah
3. Industry bodies, e.g. the UK Tea & Infusions Association and the Global Japanese Tea Association
4. Peer-reviewed studies, e.g. on how caffeine and catechins extract across successive infusions
5. Reference works (Wikipedia), mainly for origins

When no tea-specific figure exists, a category-level guideline is used and marked with `*` in the page.

Tea shops are used only to decide which teas to list, never as a source of brewing values. Teas without a curated entry get the sourced guideline for their kind of tea (green, Japanese green, matcha, white, yellow, oolong, black, pu-erh, rooibos), always flagged as general. For flavoured blends, the ingredient list comes from the blender's product page, the only place it exists.

## Structure

```
index.html      page shell
css/style.css   styles
js/teas.js      curated dataset: teas, sources and per-type guidelines
js/catalog.js   generated wider list (do not edit by hand)
js/app.js       search, units, maps, timer, favourites, sharing
js/share.js     draws a tea's share tag (photo and link-preview sizes)
t/, share/      generated link pages and preview images for shared teas, and the site's own preview (do not edit by hand)
sw.js           offline cache (service worker)
manifest.webmanifest, icons/   install as an app
tools/build_catalog.py         builds js/catalog.js from shop product lists
tools/build_share.py           builds t/ and share/ (needs Pillow, Playwright and Chrome)
tools/stamp.py                 stamps CSS/JS links in index.html with a content hash
```

It is a static site with no build step: serve the folder (the offline cache needs http, not `file://`). `js/catalog.js` is regenerated with `python tools/build_catalog.py <raw-data-dir>` when the shop lists are refreshed. Run `python tools/build_share.py` after changing teas or the tag's design, so link previews match. Visitors never download the preview images (about 20 KB each), only link-preview crawlers do. Run `python tools/stamp.py` before committing changes to `css/` or `js/`, so browsers and the CDN fetch the new files instead of cached ones.
