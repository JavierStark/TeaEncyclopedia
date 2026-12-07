"""
Build js/catalog.js from raw shop catalogues.

The shops are used only as REFERENCE LISTS of which teas exist. Brewing values never come
from a shop: products are matched to a curated tea (js/teas.js) or, when no curated entry
exists, they get the category guideline for their tea type (flagged as general in the UI).
For flavoured blends the maker's ingredient list is kept, because the maker is the only
source for what a blend contains.

Usage:  python tools/build_catalog.py <raw-data-dir>
Raw data dir layout (created by the scraping step):
  catalog.json            Golden Tips / Tea Shop / La Tienda del Té products (normalised)
  shops2/<shop>.json      Shopify products.json dumps (rishi, rare, ippodo, redblossom, teamakers)
"""
import json, os, re, sys, unicodedata, html
from collections import OrderedDict

RAW = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "js", "catalog.js")

SHOPS = {
    "gt": ("Golden Tips (Málaga)", "es"), "ts": ("Tea Shop", "es"), "lt": ("La Tienda del Té", "es"),
    "rishi": ("Rishi Tea", "en"), "rare": ("Rare Tea Company", "en"), "ippodo": ("Ippodo Tea", "en"),
    "redblossom": ("Red Blossom Tea", "en"), "teamakers": ("The Tea Makers", "en"),
}
NAME_PRIORITY = ["redblossom", "rishi", "ippodo", "rare", "teamakers", "gt", "lt", "ts"]  # English, most standard names first

# Teas the curated list (js/teas.js) does not have yet, but that many shops sell under a plain generic name
GENERIC = {
    "darjeeling-ff": ("Darjeeling First Flush", "pure"), "darjeeling-sf": ("Darjeeling Second Flush", "pure"),
    "darjeeling": ("Darjeeling", "pure"), "hojicha": ("Hojicha", "pure"), "sencha": ("Sencha", "pure"),
    "silver-needle-yunnan": ("Yunnan Silver Needle", "pure"), "puerh-sheng": ("Pu-erh Sheng (Raw)", "pure"),
    "ceylon": ("Ceylon Black", "pure"), "moroccan-mint": ("Moroccan Mint Green Tea", "blend"),
    "masala-chai": ("Masala Chai", "blend"), "rooibos": ("Rooibos", "pure"), "green-rooibos": ("Green Rooibos", "pure"),
    "honeybush": ("Honeybush", "pure"),
}
TYPE_EN = {"green": "green tea", "white": "white tea", "yellow": "yellow tea", "oolong": "oolong", "black": "black tea",
           "dark": "pu-erh", "herbal": "rooibos", "whitegreen": "white and green tea"}
WORDS_EN = [  # Spanish words in product names -> English
    (r"\bDesteinado\b", "Decaf"), (r"\bIran[ií]\b", "Iranian"), (r"\bPakistan[ií]\b", "Pakistani"), (r"\bTailandia\b", "Thailand"),
    (r"\bJap[oó]n\b", "Japan"), (r"\bMonta[ñn]a de\b", "Mountain"), (r"\bBrotes Salvajes\b", "Wild Buds"),
    (r"\bPerla de Plata\b", "Silver Pearl"), (r"\bEscamas de Drag[oó]n\b", "Dragon Scales"), (r"\bDrag[oó]n de Oro\b", "Golden Dragon"),
    (r"\bOro de Nepal\b", "Nepal Gold"), (r"\bcon Jazm[ií]n\b", "with Jasmine"), (r"\bJazm[ií]n\b", "Jasmine"),
    (r"\bde Primavera\b", "Spring"), (r"\bPrimer Grado\b", "First Grade"), (r"\bEnrollado\b", "Rolled"), (r"\bEspecial\b", "Special"),
    (r"\bTemplo del Cielo\b", "Temple of Heaven"), (r"\bPerlas y Diamantes\b", "Pearls and Diamonds"), (r"\bPico de Pelo\b", "Hair Tip"),
    (r"\bChino\b", "Chinese"), (r"\bChina\b", "China"), (r"\bCeil[aá]n\b|\bCeyl[aá]n\b", "Ceylon"), (r"\bAhumado\b", "Smoked"),
    (r"\bAguja de Pino\b", "Pine Needle"), (r"\bAguja de Oro\b", "Golden Needle"),
]
TEA_WORD = re.compile(r"\b(tea|oolong|pu-?erh|pu'?er|rooibos|honeybush|matcha|sencha|gyokuro|bancha|kukicha|hojicha|houjicha|genmaicha|"
                      r"chai|cha|hongcha|koucha|black|green|white|yellow|red|wulong|tuocha|mao ?feng|yin zhen|shou mei|bai ?cha|"
                      r"dancong|rougui|baozhong|gao shan|yancha|maofeng)\b", re.I)


def norm(s):
    s = unicodedata.normalize("NFD", html.unescape(s or "")).encode("ascii", "ignore").decode().lower()
    s = s.replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def txt(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"<script.*?</script>|<style.*?</style>", "", s or "", flags=re.S)))).strip()


# ---------------------------------------------------------------- load
def load():
    recs = []
    for o in json.load(open(os.path.join(RAW, "catalog.json"), encoding="utf-8")):
        cats = o.get("cats") or []
        if o["shop"] == "gt":
            ok = any(c.startswith("te") or c.startswith("rooibos") for c in cats)
        elif o["shop"] == "ts":
            ok = (cats[0] if cats else "") in {"Té Verde", "Té Negro", "Té Blanco", "Té Oolong (azul)", "Té Rojo (Pu Erh)", "Té Rojo Pu Erh", "Té Amarillo", "Rooibos", "Té Matcha"}
        else:
            ok = any(c.startswith("te-") or c.startswith("tes-") or c == "rooibos" for c in cats)
        if not ok:
            continue
        recs.append(dict(shop=o["shop"], name=html.unescape(o["name"]).strip(), url=o["url"], hint=" ".join(cats),
                         flavoured_hint=any("aromatizado" in c for c in cats), pure_hint=any(c.endswith("puro") for c in cats),
                         ingredients=(o.get("ingredients") or "").strip(), text=o.get("desc") or ""))
    for shop in ["rishi", "rare", "ippodo", "redblossom", "teamakers"]:
        p = os.path.join(RAW, "shops2", shop + ".json")
        if not os.path.exists(p):
            continue
        base = {"rishi": "https://www.rishi-tea.com", "rare": "https://rareteacompany.com", "ippodo": "https://ippodotea.com",
                "redblossom": "https://www.redblossomtea.com", "teamakers": "https://www.theteamakers.co.uk"}[shop]
        for pr in json.load(open(p, encoding="utf-8")):
            if (pr.get("product_type") or "") not in SHOPIFY_TYPES[shop]:
                continue
            tags = pr.get("tags") or []
            if isinstance(tags, str):
                tags = [t.strip() for t in tags.split(",")]
            body = txt(pr.get("body_html"))
            m = re.search(r"(?:Ingredients?|INGREDIENTS?)\s*:?\s*(.{5,300}?)(?:\.\s|$)", body)
            recs.append(dict(shop=shop, name=html.unescape(pr["title"]).strip(), url=f"{base}/products/{pr['handle']}",
                             hint=pr.get("product_type") or "", tagtype=tag_type(shop, pr.get("product_type") or "", tags),
                             flavoured_hint=any(t.lower() in ("scented", "flavoured", "flavored") for t in tags), pure_hint=False,
                             ingredients=m.group(1).strip() if m else "", text=body[:600]))
    return recs


SHOPIFY_TYPES = {
    "rishi": {"LOOSE LEAF", "SACHETS", "POWDERS"},
    "rare": {"Black Tea", "Green Tea", "Oolong Tea", "White Tea", "Matcha Tea", "Pu'er Tea", "Herbal Infusions"},
    "ippodo": {"Matcha", "Sencha", "Gyokuro", "Bancha", "Teabags"},
    "redblossom": {"Teas", "Pre-Packed"},
    "teamakers": {"Black Tea", "Teabags", "Green Tea", "White Tea", "Oolong Tea", "Pu Erh Tea", "Rooibos Tea", "Matcha Green Tea",
                  "Matcha Black Tea", "Flowering Tea", "Herbal Tea", "Teabag Envelopes", "Latte", "Fruit Tea", ""},
}


def tag_type(shop, ptype, tags):
    """Tea type from the shop's own product type / tags, used when the name alone does not say."""
    t = " ".join([ptype] + list(tags)).lower()
    if shop == "ippodo":
        return "green"
    if re.search(r"tisane|type:herbal|herbal|fruit tea", t):
        return "herbal"
    for typ, rx in [("dark", r"pu-?erh|pu'er|type:pu|pu erh"), ("oolong", r"oolong"), ("white", r"\bwhite\b|type:white"),
                    ("green", r"\bgreen\b|type:green|matcha"), ("black", r"\bblack\b|type:black|breakfast")]:
        if re.search(rx, t):
            return typ
    return None


# ---------------------------------------------------------------- filters
INSTANT_MIX = re.compile(r"\b(sweet|creamy)\b.*\bpowder\b|\blatte powder\b")
NOT_TEA = re.compile(r"\b(teapot|tetera|kettle|hervidor|cup|cups|mug|taza|tazas|glass|vaso|infuser|infusor|filter|filtro|strainer|"
                     r"gift ?card|tarjeta regalo|subscription|suscripcion|book|libro|whisk|chasen|batidor|bowl|cuenco|chawan|gaiwan|"
                     r"kyusu|tea ?ware|teaware|spoon|cuchar|scoop|chashaku|tray|caddy only|canister|lata vacia|thermos|termo|bottle|botella|"
                     r"coffee|cafe molido|cacao en polvo|chocolate bar|bombones|cookie tin|candle|vela|incense|incienso|"
                     r"tote|t shirt|apron|towel|sampler|sample|muestra|tasting set|discovery|selection box|gift set|gift box|set de|"
                     r"pack |bundle|kit|collection|coleccion|advent|calendar|calendario|mystery|caja|estuche|cuenco|soporte|recambio|"
                     r"kombucha \d|jarra|pitcher|cold brew bottle|brewer|teamaker|tea maker|dispenser|"
                     r"capsul|nespresso|stick monodosis)\b")
HERBAL_ONLY = re.compile(r"\b(tisana|infusion|herbal|chamomile|manzanilla|camomila|peppermint|hibiscus|hibisco|fruit tea|"
                         r"fruit infusion|yerba mate|\bmate\b|guayusa|lemongrass|valerian|tila|melisa|rooibos-free)\b")
FLAVOUR_WORDS = re.compile(
    r"\b(vanilla|vainilla|chocolate|choco|cacao|cocoa|caramel|caramelo|toffee|fudge|fruit|fruta|frutas|strawberr\w*|fresa|fresas|olive|pomelo|gin?g?seng|manuka|"
    r"mango|maracuya|passion|coco|coconut|canela|cinnamon|mint|menta|hierbabuena|peppermint|lemon|limon|lima|lime|orange|naranja|"
    r"mandarin|mandarina|berry|berries|bayas|frutos|blueberr\w*|arandano|raspberr\w*|frambuesa|cherry|cereza|peach|melocoton|apricot|"
    r"albaricoque|apple|manzana|pear|pera|pineapple|pina|banana|platano|almond|almendra|nut|nuez|nueces|hazelnut|avellana|pistach\w*|"
    r"honey|miel|cream|crema|creme|nata|yogurt|yogur|kefir|ginger|jengibre|cardamom|cardamomo|clove|clavo|pepper|pimienta|spice|"
    r"especia|chai|masala|rose|rosa|rosas|lavender|lavanda|bergamot|bergamota|earl|grey|gray|citrus|citrico|citrica|yuzu|bergamota|"
    r"tropical|colada|tarta|panettone|pastel|pie|muffin|cookie|galleta|brownie|cheesecake|tiramisu|praline|turron|marzipan|mazapan|"
    r"christmas|navidad|xmas|ginseng|ginkgo|aloe|curcuma|turmeric|kombucha|"
    r"amaretto|ron|rum|champagne|champan|cava|sangria|wine|melon|watermelon|sandia|papaya|guava|guayaba|goji|acai|pomegranate|granada|"
    r"lychee|lichi|plum|ciruela|fig|higo|higos|date|datil|rhubarb|ruibarbo|elderflower|sauco|hibiscus|hibisco|blossom|osmanthus|"
    r"jasmine|jazmin|magnolia|lotus|loto|sakura|flor|flower|flores|petal|petalos|calendula|cornflower|aciano|azahar|violet|violeta|"
    r"liquorice|licorice|regaliz|anise|anis|fennel|hinojo|smoke flavour|bourbon|truffle|trufa|butter|mantequilla|marron|castana|"
    r"tonka|maple|arce|sesame|sesamo|popcorn|wellness|detox|slim|fitness|deportista|yoga|digest|relax|calma|energy|energia|"
    r"latte|probiotic|probiotico|collagen|colageno|sweet|dulce|dessert|postre|delight|paradise|dream|sueno|suenos|magic|magia)\b")
EXTRA_INGREDIENT = re.compile(r"\baromas? (natural|naturales|de|a)\b|\baromatizad\w*|\bflavou?ring|\bnatural flavou?r|\bsabor (a|de)\b|"
                              r"\b(trozos|piezas|pieces|piel|peel|petalos|petals|granulos|azucar|sugar|especias|spices|semillas|seeds|"
                              r"raiz|root|corteza|bark|canela|cinnamon|vainilla|vanilla|naranja|orange|limon|lemon|fresas?|mango|coco|"
                              r"chocolate|cacao|jengibre|ginger|menta|mint|frutos|manzana|apple|pina|almendras?|cardamomo|clavo|pimienta|"
                              r"regaliz|hibisco|cereza|cerezas|melocoton|frambuesa|arandanos?|caramelo|nata|crema|yogur|miel de)\b")
KNOWN_TEA = re.compile(r"\b(mao ?feng|pi lo chun|ya bao|white monkey|silver|plata|pearls?|perlas?|mu dan|shou mei|gaba|milky|jade|"
                       r"tuyet|kim tuyen|pekoe|gabalong|g?f?op1?|t?g?fop1?|ftgfop1?|sftgfop1?|f?bopf?|ctc|ruanzhi|desteinado|decaf\w*|sencha|"
                       r"bancha|kukicha|genmaicha|gyokuro|matcha|hojicha|oolong|pu ?erh|tuocha|wu ?lu|huang|ming|wild|brotes|buds|"
                       r"twisted|enrollado|haicha|four seasons?|dragon|tie|kuan|guan|yin|zhen|jun|hong|cha)\b")
SCENT_CLASSICS = re.compile(r"\b(jasmine|jazmin|molihua|dragon pearls|chun hao|chung feng)\b")

# ---------------------------------------------------------------- type detection
def detect_type(r):
    if "tagtype" in r:  # Shopify shops: the name decides when it can, then the shop's own type tags
        by_name = detect_type_text(r["name"], "")
        tt = r["tagtype"]
        explicit = re.search(r"\b(black|green|white|yellow) tea(bags?)?\b|\boolong\b|\bpu ?erh\b|\bpu ?er\b|\brooibos\b|\bhoneybush\b", norm(r["name"]))
        if explicit or not tt:
            return by_name
        return None if tt == "herbal" else tt
    return detect_type_text(r["name"], r["hint"])


def detect_type_text(name, hint):
    r = dict(name=name, hint=hint)
    n = norm(r["name"] + " " + r["hint"])
    nm = norm(r["name"])
    if re.search(r"\b(rooibos|redbush|red bush|honeybush)\b", nm) or "rooibos" in norm(r["hint"]):
        return "herbal"
    if re.search(r"\b(pu ?erh|puer|pu er|puerh|te rojo|tuocha|tuo cha|shou(?! mei)|sheng|hei ?cha|liu ?bao|dark tea)\b", n):
        return "dark"
    if re.search(r"\b(oolong|wulong|te azul|tie ?(guan|kuan) ?yin|tieguanyin|da hong pao|dan ?cong|dong ding|tung ting|"
                 r"oriental beauty|ali ?shan|li ?shan|jin ?xuan|milky|four seasons?|baozhong|bao zhong|wuyi|rock tea|yancha|"
                 r"rou gui|shui xian|gaba)\b", n):
        return "oolong"
    if re.search(r"\b(white tea|te blanco|blanco|bai mu dan|pai mu tan|white peony|silver needle|silver needles|bai hao yin zhen|"
                 r"yin zhen|shou mei|gong mei|moonlight white|yue guang bai|white monkey|white)\b", n) and "white chocolate" not in n:
        return "white"
    if re.search(r"\b(yellow|amarillo|huang ?ya|junshan)\b", n):
        return "yellow"
    if re.search(r"\b(green|verde|sencha|gyokuro|matcha|hojicha|houjicha|genmaicha|bancha|kukicha|karigane|tamaryokucha|"
                 r"kabusecha|fukamushi|shincha|tencha|long ?jing|lung ?ching|dragon ?well|bi ?luo ?chun|pi lo chun|mao ?feng|"
                 r"gunpowder|chun ?mee|jasmine|jazmin|sanpin|moruno|maghreb|moroccan)\b", n):
        return "green"
    if re.search(r"\b(black|negro|assam|darjeeling|ceylon|ceylan|ceilan|earl grey|breakfast|desayuno|chai|keemun|qimen|lapsang|"
                 r"souchong|dian ?hong|hong ?cha|kenya|nilgiri|english|irish|afternoon|yunnan gold|golden|red tea)\b", n):
        return "black"
    return None


# ---------------------------------------------------------------- curated matches (pure teas only)
CANON = [
    ("darjeeling-chamong-ff-op", r"^(?!.*(second|\bsf\b)).*chamong", None),
    ("darjeeling-ff-badamtam", r"badamtam", "black"),
    ("darjeeling-ff-singell", r"singell", "black"),
    ("darjeeling-sf-makaibari", r"makaibari", "black"),
    ("darjeeling-ff", r"darjeeling.*\b(ff|first flush|1st flush|1a cosecha|primera cosecha|spring)\b|\b(ff|first flush)\b.*darjeeling", "black"),
    ("darjeeling-sf", r"darjeeling.*\b(sf|second flush|2nd flush|segunda cosecha|summer)\b|muscatel", "black"),
    ("darjeeling", r"darjeeling", "black"),
    ("hojicha-kagoshima", r"kagoshima hojicha|hojicha kagoshima", "green"),
    ("hojicha", r"\b(hojicha|houjicha|hoji cha)\b", "green"),
    ("gyokuro", r"\bgyokuro\b", "green"),
    ("kukicha", r"\b(kukicha|karigane|bocha|shiraore|stem tea)\b", "green"),
    ("genmaicha", r"\bgenmai", "green"),
    ("bancha", r"\bbancha\b", "green"),
    ("tamaryokucha", r"\b(tamaryokucha|tamariokucha|guricha)\b", "green"),
    ("matcha", r"\bmatcha\b", "green"),
    ("fukamushi-sencha", r"\b(fukamushi|deep steamed|yame sencha)\b", "green"),
    ("sencha-kagoshima", r"\b(satsuma|kagoshima|chiran|kirishima)\b", "green"),
    ("sencha", r"\b(sencha|shincha)\b(?!.*\bchin)", "green"),
    ("silver-needle-yunnan", r"yunnan.*(silver needle|yin zhen)|(silver needle|yin zhen).*yunnan|aguja de oro", "white"),
    ("silver-needle", r"\b(silver needles?|bai hao yin zhen|baihao yinzhen|yin zhen|aguja de plata)\b", "white"),
    ("bai-mu-dan", r"\b(pai mu tan|bai mu dan|white peony|baimudan)\b", "white"),
    ("junshan-yinzhen", r"\bjunshan\b", "yellow"),
    ("longjing", r"\b(long ?jing|lung ?ching|dragon ?well)\b", "green"),
    ("biluochun", r"\b(pi lo chun|bi ?luo ?chun|biluochun)\b(?!.*taiwan)", "green"),
    ("huangshan-maofeng", r"huangshan", "green"),
    ("gunpowder", r"\b(gunpowder|pinhead|zhu ?cha)\b", "green"),
    ("chun-mee", r"\bchun ?mee\b", "green"),
    ("jasmine", r"\b(jasmine|jazmin|molihua|dragon pearls|chun hao|chung feng)\b", "green"),
    ("moroccan-mint", r"\b(moruno|marruecos|maghreb|moroccan|hierbabuena|nana mint)\b", "green"),
    ("tie-guan-yin", r"\b(tie ?(guan|kuan) ?yin|tieguanyin|iron goddess)\b", "oolong"),
    ("da-hong-pao", r"\b(da hong pao|big red robe)\b", "oolong"),
    ("dong-ding", r"\b(dong ding|tung ting|dongding)\b", "oolong"),
    ("alishan", r"\bali ?shan\b", "oolong"),
    ("oriental-beauty", r"\b(oriental beauty|dongfang meiren|bai hao oolong|white tip oolong)\b", "oolong"),
    ("jin-xuan", r"\b(jin ?xuan|jinxuan)\b", "oolong"),
    ("keemun", r"\b(keemun|qimen)\b", "black"),
    ("lapsang-souchong", r"\b(lapsang|souchong|zheng ?shan|ahumado|tarry)\b", "black"),
    ("dian-hong", r"\b(dian ?hong|dianhong|yunnan (black|golden|negro|gold)|golden (sunny|tips yunnan|monkey)|pine needle|aguja de pino|wild honey)\b", "black"),
    ("puerh-sheng", r"\b(sheng|raw|crudo)\b|pu ?erh \(?verde", "dark"),
    ("puerh-shou", r"\b(pu ?erh|puer|pu er|puerh|te rojo|tuocha|tuo cha|shou(?! mei)|ripe)\b", "dark"),
    ("assam-ctc", r"^(?!.*formosa).*(\bassam\b.*\bctc\b|\bctc\b.*\bassam\b)", "black"),
    ("assam-orthodox", r"^(?!.*(formosa|rbt)).*\bassam\b", "black"),
    ("nilgiri", r"\bnilgiri\b", "black"),
    ("ceylon-nuwara-eliya", r"nuwara", "black"),
    ("ceylon-uva", r"\buva\b", "black"),
    ("ceylon-dimbula", r"dimbula", "black"),
    ("ceylon-kandy", r"\bkandy\b", "black"),
    ("ceylon-ruhuna", r"\b(ruhuna|vithanakande|low grown)\b", "black"),
    ("ceylon", r"\b(ceylon|ceylan|ceilan|sri lanka)\b", "black"),
    ("kenya-black", r"\b(kenya|kericho)\b", "black"),
    ("nepal-jun-chiyabari", r"chiyabari", "black"),
    ("irish-breakfast", r"\b(irish|irlandes)\b", "black"),
    ("english-breakfast", r"\b(english breakfast|london breakfast|desayuno ingles|british blend|escoces)\b", "black"),
    ("earl-grey", r"^(rare )?(earl grey|lord grey|lord of grey)( (special|superior|classic|delux|deluxe|royal|supreme))?( tea)?$", "black"),
    ("masala-chai", r"^(masala chai|chai|chai latte|chai nepali|goa chai|spicy masala chai)$", "black"),
    ("rooibos", r"^(rooibos|redbush|red bush|south african( wild)? rooibos)$", "herbal"),
    ("green-rooibos", r"^(green rooibos|rooibos verde)$", "herbal"),
    ("honeybush", r"^((south african )?honeybush)$", "herbal"),
]

PREFIX = re.compile(r"^(te|tea|the)\s+(verde|negro|blanco|rojo|amarillo|azul|oolong)\s+|^(te|tea)\s+|^(organic|bio|organico|ecologico)\s+|"
                    r"^(green|black|white|yellow|oolong|pu erh|puerh|red)\s+tea\s+|^te rojo \(?pu erh\)?\s+|^pu erh\s+(?=\w)")
NOISE = re.compile(r"\b(\d+\s*(g|gr|gramos|grams|oz|kg|ml|uds?|bags?|sachets?|pyramids?|bolsitas)|tea ?bags?|teabags|bolsitas|piramides?|"
                   r"sachets?|loose leaf|loose|hoja suelta|refill|pouch|tin|caddy|lata|bio|organic|organico|ecologico|biologico|premium|"
                   r"superior|special|especial|extra|selected|select|grade|grado|quality|classic|clasico|original|reserve|reserva|"
                   r"limited|edicion|edition|new|nuevo|nueva|vintage|\d{4}|ftgfop1?|sftgfop1?|tgfop1?|gfop1?|fop1?|f?bopf?|op1?|"
                   r"fbopfexs|f b o p f e x s|nop|tgfp1|tea|te|the|de|del|la|el|los|las|"
                   r"con|y|and|with|of|a|en|sabor|flavour|flavor|aroma|blend|mezcla|leaf|hoja|dry|seco|flush|cosecha|"
                   r"verde|negro|blanco|rojo|azul|green|black|white|red|yellow|amarillo|oolong|pu|erh|puerh|rooibos)\b")
PACKAGING = re.compile(r"\b(\d+\s*(g|gr|gramos|grams|oz|kg|uds?|bags?)|loose leaf tea|loose leaf|tea ?bags?|teabags|teabag envelopes|"
                       r"triune|envelopes|sachets?|tin|can|box|bag|refill|bio|biologico|organic|organico|ecologico|natural|puro|pure|"
                       r"original|superior|tea|te|the)\b")
NATURAL_AROMA = re.compile(r"\b(persimmon blossom|honey orchid|mi lan xiang|zhi lan xiang|xing ren xiang|honey ?scent\w*|wild honey)\b")
TRANSLATE = {
    "houjicha": "hojicha", "gift": "", "regalo": "",
    "first": "ff", "1st": "ff", "primera": "ff", "1a": "ff", "second": "sf", "2nd": "sf", "segunda": "sf",
    "vanilla": "vainilla", "strawberry": "fresa", "strawberries": "fresa", "fresas": "fresa", "cinnamon": "canela",
    "orange": "naranja", "lemon": "limon", "ginger": "jengibre", "mint": "menta", "coconut": "coco", "caramel": "caramelo",
    "cream": "crema", "creme": "crema", "nata": "crema", "rose": "rosa", "rosas": "rosa", "peach": "melocoton", "cherry": "cereza",
    "raspberry": "frambuesa", "frambuesas": "frambuesa", "apple": "manzana", "berries": "frutos", "berry": "frutos",
    "bosque": "", "almond": "almendra", "almendras": "almendra", "almendrado": "almendra", "honey": "miel", "pineapple": "pina",
    "christmas": "navidad", "xmas": "navidad", "chocolate": "choco", "cocoa": "cacao", "lime": "lima", "melon": "melon",
    "watermelon": "sandia", "pistachio": "pistacho", "pistachos": "pistacho", "nuts": "nuez", "nueces": "nuez", "walnut": "nuez",
    "mango": "mango", "passion": "maracuya", "pastel": "tarta", "pie": "tarta", "cake": "tarta", "spiced": "especias",
    "spices": "especias", "spicy": "especias", "smoky": "ahumado", "jasmine": "jazmin", "pakistani": "pakistani",
    "bourbon": "", "turron": "turron", "truffle": "trufa", "butter": "mantequilla", "yogurt": "yogur", "yogurtea": "yogur",
}


def flavour_key(name, typ):
    n = norm(name)
    n = PREFIX.sub("", n)
    toks = [TRANSLATE.get(t, t) for t in NOISE.sub(" ", n).split()]
    toks = sorted(set(t for t in toks if t and len(t) > 1))
    return (typ or "?") + "|" + " ".join(toks)


# Leaf grade codes (OP, FOP, TGFOP1, F.T.G.F.O.P., FBOPF EXS ...). They describe one lot's leaf size, and shops sell
# the same tea in different grades, so they are kept out of the standard name (product names keep them, for search).
GRADE_CODE = re.compile(r"(?<![\w.])(?:(?:[A-Z]\.){2,}[A-Z]?\.?|(?:S?F?T?G?F?B?OPF?|BOPF|BP|PF|PD|NOP|F?TGFP)1?(?:\s*EX\.?\s?SP?L?\.?)?)(?![\w.])")


# English names for blends that only have Spanish shop titles (the app is in English; shop titles stay search-only)
NAMES_EN = {k: v for k, v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "names_en.json"), encoding="utf-8")).items() if not k.startswith("_")}


def standard_name(name, shop, typ, flav):
    """A clean, standard display name: no shop prefixes, packaging, sizes, certification words or leaf grades."""
    n = GRADE_CODE.sub(" ", nice_name(name, shop))
    mixed = re.match(r"^T[ée]\s+Blanco\s+y\s+Verde\s+", n, flags=re.I)
    if mixed:  # white and green tea together
        n, typ = n[mixed.end():], "whitegreen"
    n = re.sub(r"^T[ée]\s+Rojo\s*(\((Pu[ -]?Erh)\)|Pu[ -]?erh)?\s+", "", n, flags=re.I)
    n = re.sub(r"^T[ée]\s+(Verde|Negro|Blanco|Amarillo|Azul|Oolong)(\s*\(azul\))?\s*,?\s+", lambda m: "Oolong " if m.group(1).lower() == "oolong" and not re.search(r"oolong", n[m.end():], re.I) else "", n, flags=re.I)
    n = re.sub(r"^(T[ée]|Verde)\s+", "", n, flags=re.I)
    n = re.sub(r"\s*[-–]\s*(Rare )?(Loose Leaf Tea|Loose Leaf|Triune Teabags|Teabags|Tea ?Bags|Teabag Envelopes|Envelopes)$", "", n, flags=re.I)
    n = re.sub(r"\s*\(\d+\s*(g|gr)\b[^)]*\)", "", n, flags=re.I)
    n = re.sub(r"\s+(Loose Leaf Tea|Tea ?Bags|Teabags)$", "", n, flags=re.I)
    n = re.sub(r"\b(Bio|BIO|Organic|Org[aá]nico|Biol[oó]gico)\b", "", n)
    n = re.sub(r"^(Rare|Extremely Rare)\s+", "", n)
    n = re.sub(r"^(con|with|y)\s+", "", n, flags=re.I)
    n = re.sub(r"\s*\((GIFT|regalo)\)|\s+\d+\s*g\b", "", n, flags=re.I)
    n = n.replace("«", "").replace("»", "").replace("‘", "").replace("’", "'").replace("“", "").replace("”", "")
    for rx, en in WORDS_EN:
        n = re.sub(rx, en, n, flags=re.I)
    n = re.sub(r"\s{2,}", " ", n).strip(" ,.-")
    if not TEA_WORD.search(n):
        n = f"{n} ({TYPE_EN.get(typ, 'tea')})" if flav else f"{n} {TYPE_EN.get(typ, 'tea')}"
    return n[:1].upper() + n[1:]


def nice_name(name, shop):
    n = html.unescape(name).strip()
    if shop == "gt" or n.isupper():
        small = {"de", "del", "la", "el", "y", "con", "en", "los", "las"}
        keep_upper = {"FF", "SF", "OP", "FOP", "BIO", "CTC", "TGFOP", "FTGFOP1", "GFOP", "II"}
        words = []
        for i, w in enumerate(n.split()):
            if w.upper() in keep_upper and w.upper() != "BIO":
                words.append(w.upper())
            elif i > 0 and w.lower() in small:
                words.append(w.lower())
            else:
                words.append(w[:1].upper() + w[1:].lower() if not w.startswith("«") else "«" + w[1:2].upper() + w[2:].lower())
        n = " ".join(words)
        n = re.sub(r"\bPu-erh\b", "Pu-erh", n, flags=re.I)
    n = re.sub(r"\s+\d+\s*(g|gr|gramos)\.?$", "", n, flags=re.I)
    n = re.sub(r",?\s*\d+\s*gr\.?$", "", n, flags=re.I)
    return n.strip(" ,")


# ---------------------------------------------------------------- origins named in product names
PLACES = [
    (r"darjeeling", "India", "Darjeeling", 27.04, 88.26), (r"assam", "India", "Assam", 27.48, 94.91),
    (r"nilgiri", "India", "Nilgiri Hills", 11.375, 76.758), (r"sikkim|temi", "India", "Sikkim", 27.25, 88.43),
    (r"nuwara", "Sri Lanka", "Nuwara Eliya", 6.967, 80.767), (r"\buva\b", "Sri Lanka", "Uva", 6.99, 81.06),
    (r"dimbula", "Sri Lanka", "Dimbula", 6.94, 80.66), (r"kandy", "Sri Lanka", "Kandy", 7.29, 80.63),
    (r"ceylon|ceylan|ceilan|sri lanka", "Sri Lanka", "Sri Lanka", 7.0, 80.7),
    (r"nepal|ilam|dhankuta|chiyabari|gurense|shangri", "Nepal", "East Nepal", 27.0, 87.6),
    (r"kenya|kericho", "Kenya", "Kericho", -0.37, 35.28), (r"rwanda|rukeri", "Rwanda", "Rwanda", -2.0, 29.9),
    (r"tanzania|luponde", "Tanzania", "Southern Highlands", -9.0, 34.8), (r"malawi|satemwa", "Malawi", "Malawi", -16.1, 35.6),
    (r"new zealand|waikato", "New Zealand", "Waikato", -37.8, 175.3), (r"bhutan", "Bhutan", "Bhutan", 27.5, 90.4),
    (r"georgia", "Georgia", "Western Georgia", 41.95, 42.0), (r"java|sunda|indonesia", "Indonesia", "West Java", -6.9, 107.6),
    (r"colombia", "Colombia", "Colombia", 4.6, -75.6), (r"azores|acores", "Portugal", "Azores", 37.8, -25.5),
    (r"vietnam|lao cai|ha giang|shan tuyet|kim tuyen", "Vietnam", "Northern Vietnam", 22.4, 104.4),
    (r"thailand|tailandia|thai|doi|mae salong|chiang rai", "Thailand", "Chiang Rai", 20.17, 99.62),
    (r"korea|corea|jeju|hadong|boseong|joonjak", "South Korea", "South Korea", 34.77, 127.08),
    (r"taiwan|formosa|ali ?shan|li ?shan|nantou|dong ding|oriental beauty", "Taiwan", "Taiwan", 23.8, 120.9),
    (r"kagoshima|satsuma|chiran|kirishima", "Japan", "Kagoshima", 31.56, 130.56),
    (r"\buji\b|kyoto", "Japan", "Uji, Kyoto", 34.88, 135.8), (r"shizuoka|shizu", "Japan", "Shizuoka", 34.97, 138.38),
    (r"yame|fukuoka", "Japan", "Yame, Fukuoka", 33.21, 130.56), (r"miyazaki", "Japan", "Miyazaki", 32.0, 131.3),
    (r"ureshino|saga", "Japan", "Saga", 33.1, 129.99), (r"japan|japon|japanese|japones", "Japan", "Japan", 34.5, 135.5),
    (r"yunnan|pu ?erh|puer|lincang|menghai|jingmai|fengqing", "China", "Yunnan", 24.0, 100.5),
    (r"fujian|wuyi|anxi|fuding|zhenghe|fuzhou", "China", "Fujian", 26.5, 118.5),
    (r"zhejiang|hangzhou|xihu|anji", "China", "Zhejiang", 30.0, 120.0), (r"anhui|huangshan|qimen|keemun|lu an|taiping", "China", "Anhui", 30.0, 118.0),
    (r"jiangsu|dongting|suzhou", "China", "Jiangsu", 31.1, 120.4), (r"guangdong|phoenix|dan ?cong|chaozhou", "China", "Guangdong", 23.9, 116.6),
    (r"hunan|junshan", "China", "Hunan", 28.1, 112.9), (r"sichuan|mengding|emei", "China", "Sichuan", 29.9, 103.0),
    (r"guangxi|hengxian", "China", "Guangxi", 22.7, 108.4), (r"china|chino|chinese", "China", "China", 30.0, 113.0),
    (r"iran|irani|persia", "Iran", "Gilan", 37.2, 49.6), (r"turkey|turkish|rize", "Turkey", "Rize", 41.02, 40.52),
    (r"rooibos|honeybush|cederberg|south africa", "South Africa", "Cederberg, Western Cape", -32.2, 18.9),
    (r"hawaii", "USA", "Hawaii", 19.7, -155.1), (r"argentina|misiones", "Argentina", "Misiones", -27.4, -55.0),
]


def find_place(*texts):
    n = norm(" ".join(texts))
    for rx, country, region, lat, lng in PLACES:
        if re.search(r"\b(" + rx + r")", n):
            return dict(country=country, region=region, lat=lat, lng=lng)
    return None


GUIDE_BY_TYPE = {"green": "green", "white": "white", "yellow": "yellow", "oolong": "oolong", "black": "black", "dark": "dark", "herbal": "rooibos"}


def guide_for(name, typ, place):
    n = norm(name)
    # blends on genmaicha, bancha or kukicha brew like that tea (hotter than sencha): use the curated tea's values
    for base, rx in (("genmaicha", r"\b(genmaicha|genmatcha)\b"), ("bancha", r"\bbancha\b"), ("kukicha", r"\bkukicha\b")):
        if typ == "green" and re.search(rx, n):
            return "tea:" + base
    if typ == "green" and re.search(r"\b(matcha|powder|powdered|polvo)\b", n):
        return "matcha"  # powdered teas (matcha, hojicha powder) are whisked, not steeped
    if typ == "green" and re.search(r"\b(hojicha|houjicha|hoji cha)\b", n):
        return "hojicha"  # roasted: boiling water and a short steep, not the sencha ratio
    if typ == "green" and (place and place["country"] == "Japan" or re.search(r"\b(sencha|gyokuro|bancha|kukicha|hojicha|genmaicha|tamaryokucha|shincha)\b", n)):
        return "green_jp"
    return GUIDE_BY_TYPE.get(typ, "black")


# ---------------------------------------------------------------- build
def main():
    recs = load()
    canon_hits = {}  # canon id -> list of recs
    groups = OrderedDict()
    skipped = []
    for r in recs:
        r["name"] = re.sub(r"\s*\((teapot|cup) size[^)]*\)", "", r["name"])
        nm = norm(r["name"])
        if INSTANT_MIX.search(nm):  # sweetened drink powders (Thai tea, latte, cocoa mixes) are not brewed tea
            skipped.append(r["name"]); continue
        if NOT_TEA.search(" " + nm + " ") or HERBAL_ONLY.search(nm) and not re.search(r"rooibos|honeybush|te |tea|verde|green|negro|black", nm):
            skipped.append(r["name"]); continue
        typ = detect_type(r)
        if not typ:
            skipped.append(r["name"]); continue
        bare = re.sub(r"\s*\(.*?\)", " ", r["name"]) if re.match(r"\s*\w", r["name"].split("(")[0]) else r["name"]
        core = NOISE.sub(" ", PREFIX.sub("", NATURAL_AROMA.sub(" ", norm(bare))))  # dancong aroma names are not added flavours
        named_tea = any(re.search(rx, nm) for _, rx, _ in CANON if not rx.startswith("^"))
        flav = bool(FLAVOUR_WORDS.search(core)) or (r["flavoured_hint"] and not named_tea)
        if not flav and not r["pure_hint"] and r["shop"] in ("gt", "lt", "ts"):
            ing = norm(r["ingredients"])
            if ing and EXTRA_INGREDIENT.search(ing):
                flav = True  # the maker lists more than tea
            elif not ing and not find_place(r["name"]) and not named_tea and not KNOWN_TEA.search(nm):
                flav = True  # a made-up name with no tea, cultivar or place in it: a house blend
        if SCENT_CLASSICS.search(nm) and not FLAVOUR_WORDS.search(SCENT_CLASSICS.sub(" ", core)):
            flav = False  # jasmine-scented green tea is a classic, matched below
        if re.search(r"\b(latte|powder|polvo|flowering|bulbs?|blooming|elixir|brownie\w*|ashwagandha)\b", nm):
            flav = True
        r["type"] = typ
        matched = None
        plain = " ".join(PACKAGING.sub(" ", PREFIX.sub("", nm)).split())  # name without packaging words
        wide = nm + " " + norm(r["hint"]) if r["shop"] == "ippodo" else nm  # Ippodo names products, its type says the tea
        for cid, rx, ctype in CANON:
            if ctype and ctype != typ:
                continue
            target = plain if rx.startswith("^(") else wide
            if re.search(rx, target):
                if flav and cid not in ("earl-grey", "masala-chai", "moroccan-mint", "jasmine"):
                    continue  # a flavoured product is not the plain tea, but may still be one of these classic blends
                if cid != "jasmine" and SCENT_CLASSICS.search(nm):
                    break  # jasmine-scented white/oolong etc. are their own teas
                matched = cid; break
        if not matched and typ == "herbal":
            flav = True  # rooibos/honeybush with anything added
        if matched:
            canon_hits.setdefault(matched, []).append(r); continue
        key = flavour_key(r["name"], typ) + ("|blend" if flav else "|pure")
        groups.setdefault(key, []).append(dict(r, flav=flav))

    entries = []
    used_ids = set()
    for key, rs in groups.items():
        rs.sort(key=lambda x: NAME_PRIORITY.index(x["shop"]))
        first = rs[0]
        typ = first["type"]
        flav = any(x["flav"] for x in rs)
        es_name = standard_name(first["name"], first["shop"], typ, flav)
        name = NAMES_EN.get(es_name, es_name)
        place = None
        for x in rs:
            place = find_place(x["name"]) or place
            if place: break
        if not place and not flav:
            place = find_place(*(x["text"][:200] for x in rs))
        ing = next(((x["ingredients"], x["shop"], x["url"]) for x in rs if x["ingredients"] and len(x["ingredients"]) > 8), None)
        base = re.sub(r"[^a-z0-9]+", "-", norm(name)).strip("-")[:60] or "tea"
        eid, i = base, 2
        while eid in used_ids:
            eid = f"{base}-{i}"; i += 1
        used_ids.add(eid)
        e = OrderedDict(id=eid, name=name, type=typ, kind="blend" if flav else "pure", guide=guide_for(name, typ, place))
        aka = sorted(set(nice_name(x["name"], x["shop"]) for x in rs) - {name})
        twin = next((o for o in entries if o["type"] == typ and o["name"].lower() == name.lower()), None)
        if twin:  # same tea under another product title (e.g. loose leaf and tea bags): one entry
            twin["aka"] = sorted(set(twin.get("aka", [])) | set(aka))
            if flav: twin["kind"] = "blend"
            if place and "place" not in twin: twin["place"] = place
            continue
        if aka: e["aka"] = aka
        if place: e["place"] = place
        entries.append(e)

    curated = set(re.findall(r'\bid: "([a-z0-9-]+)"', open(os.path.join(ROOT, "js", "teas.js"), encoding="utf-8").read()))
    canon_names = {}
    for cid, rs in canon_hits.items():
        names = sorted(set(nice_name(r["name"], r["shop"]) for r in rs))
        if cid in curated:
            canon_names[cid] = names
            continue
        gname, kind = GENERIC[cid]
        typ = rs[0]["type"]
        place = find_place(gname) or next((find_place(r["name"]) for r in rs if find_place(r["name"])), None)
        e = OrderedDict(id=cid, name=gname, type=typ, kind=kind, guide=guide_for(gname, typ, place), aka=[n for n in names if n != gname])
        if place and kind == "pure": e["place"] = place
        entries.append(e)

    entries.sort(key=lambda e: (e["kind"] != "pure", e["name"].lower()))
    data = dict(aliases=canon_names, entries=entries)
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("/* Generated by tools/build_catalog.py — do not edit by hand. */\n")
        f.write("window.TEA_CATALOG = ")
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    pure = sum(1 for e in entries if e["kind"] == "pure"); blends = len(entries) - pure
    print(f"products: {len(recs)}  skipped: {len(skipped)}  matched to curated: {sum(len(v) for v in canon_hits.values())} "
          f"({len(canon_hits)} teas)  generated: {len(entries)} (pure {pure}, blends {blends})")
    with open(os.path.join(RAW, "build_report.txt"), "w", encoding="utf-8") as f:
        f.write("SKIPPED\n" + "\n".join(skipped) + "\n\nCANON\n")
        for cid, ns in sorted(canon_names.items()):
            f.write(f"{cid}: {' | '.join(ns)}\n")
        f.write("\nGENERATED\n")
        for e in entries:
            f.write(f"{e['kind']}|{e['type']}|{e['guide']}|{e['name']}|{' / '.join(e.get('aka', []))}|{(e.get('place') or {}).get('region','')}\n")


if __name__ == "__main__":
    main()
