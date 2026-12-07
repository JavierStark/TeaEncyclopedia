# Tea Encyclopedia

A mobile-first web page with the three numbers you need to brew a tea (**leaf quantity, water temperature and steeping time**), plus its origin on a map, for teas from around the world.

**Live:** https://javierstark.github.io/TeaEnciclopedia/

## Features

- Search by name, alias (Japanese, Chinese and Spanish names included), type, country or region
- Filter by tea type, or show only your saved teas
- Quantity in **grams or teaspoons**, temperature in **°C or °F**, scaled to your cup size
- Steeping timer with sound and vibration
- Origin map for every tea (Leaflet with OpenStreetMap tiles) and a world map of all teas
- **Quick access**: star teas to keep them at the top; the list is saved on your device (localStorage)
- Every value cites its sources, each labelled by kind: Official, Producer, Industry body or Reference

## Data policy

Brewing values come, in order of preference, from:

1. Official and regional tea bodies, e.g. the Kagoshima Prefectural Tea Association, the Kyoto (Ujicha) tea chamber, Tea Board of India, Sri Lanka Tea Board, Taiwan TBRS
2. Tea producers, e.g. Makaibari, Jun Chiyabari, Fukujuen, Horii Shichimeien, Ippodo, Dilmah
3. Industry bodies, e.g. the UK Tea & Infusions Association and the Global Japanese Tea Association
4. Reference works (Wikipedia), mainly for origins

When no tea-specific figure exists, a category-level guideline is used and marked with `*` in the page.

## Structure

```
index.html      page shell
css/style.css   styles
js/teas.js      dataset: teas and sources
js/app.js       search, units, maps, timer, favourites
```

It is a static site with no build step: open `index.html` or serve the folder.
