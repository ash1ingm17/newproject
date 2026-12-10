const CATEGORIES = ["Sights", "Food", "Outdoors", "Culture", "Nightlife"];
const ICONS = { All: "🌍", Sights: "🏛️", Food: "🍜", Outdoors: "🌿", Culture: "🎭", Nightlife: "🌙", Saved: "♥" };
const PLACE_EMOJI = {
  "Paris, France": "🗼", "Tokyo, Japan": "🗾", "New York City, USA": "🗽", "Rome, Italy": "🏛️",
  "Cape Town, South Africa": "⛰️", "Bali, Indonesia": "🌴", "Sydney, Australia": "🦘", "Reykjavík, Iceland": "🌋",
};

/* ---------- Curated destinations: [category, title, description, minUSD, maxUSD] ---------- */
const DESTINATIONS = {
  "Paris, France": {
    blurb: "The city of light: world-class art, cafés and riverside walks.",
    things: [
      ["Sights", "Eiffel Tower at sunset", "Book a summit ticket ahead, or picnic on the Champ de Mars.", 12, 36],
      ["Culture", "The Louvre", "Go on a late-opening evening to dodge the crowds.", 20, 25],
      ["Food", "Le Marais food crawl", "Falafel, pastries and cheese shops in one walkable neighbourhood.", 15, 35],
      ["Outdoors", "Seine river cruise", "A relaxed way to see the main landmarks from the water.", 15, 25],
      ["Nightlife", "Jazz in Saint-Germain", "Small, atmospheric clubs with live music most nights.", 15, 40],
    ],
  },
  "Tokyo, Japan": {
    blurb: "Neon-lit streets next to quiet shrines, with incredible food everywhere.",
    things: [
      ["Culture", "Senso-ji Temple", "Tokyo's oldest temple, in Asakusa. Visit early morning.", 0, 0],
      ["Food", "Tsukiji Outer Market", "Fresh sushi, tamagoyaki and street snacks for breakfast.", 10, 30],
      ["Sights", "Shibuya Crossing & Sky", "Watch the famous scramble from above at sunset.", 15, 20],
      ["Outdoors", "Shinjuku Gyoen", "Huge garden, spectacular during cherry blossom and autumn leaves.", 3, 3],
      ["Nightlife", "Golden Gai", "Tiny bars seating a handful of people each.", 15, 40],
    ],
  },
  "New York City, USA": {
    blurb: "Endless neighbourhoods, museums, theatre and pizza slices.",
    things: [
      ["Outdoors", "Central Park", "Rent a bike or rowboat, and walk up to Bethesda Terrace.", 0, 20],
      ["Culture", "The Met", "Pick two or three wings rather than trying to see it all.", 30, 30],
      ["Sights", "Brooklyn Bridge walk", "Start in Brooklyn for the skyline views.", 0, 0],
      ["Food", "Slice and bagel tour", "Try a classic slice, then a fresh bagel with lox.", 10, 25],
      ["Nightlife", "Broadway show", "Same-day TKTS booth discounts are worth a look.", 60, 200],
    ],
  },
  "Rome, Italy": {
    blurb: "Ancient ruins, baroque piazzas and pasta worth travelling for.",
    things: [
      ["Sights", "Colosseum & Roman Forum", "Buy a combined ticket and arrive at opening.", 18, 25],
      ["Culture", "Vatican Museums", "Sistine Chapel is the finale. Book skip-the-line.", 20, 35],
      ["Food", "Trastevere dinner", "Cacio e pepe and carbonara in a lively old quarter.", 20, 40],
      ["Sights", "Trevi Fountain at night", "Far fewer people after 10pm.", 0, 0],
      ["Outdoors", "Villa Borghese", "Rolling gardens and a lake close to the centre.", 0, 15],
    ],
  },
  "Cape Town, South Africa": {
    blurb: "Mountains meeting ocean, with wine country on the doorstep.",
    things: [
      ["Outdoors", "Table Mountain", "Hike up or take the cable car. Check wind and cloud first.", 0, 30],
      ["Outdoors", "Boulders Beach penguins", "Walk among African penguins at Simon's Town.", 8, 10],
      ["Food", "Stellenbosch wine tasting", "Beautiful estates only a 45-minute drive away.", 5, 20],
      ["Culture", "Robben Island", "Guided tour of Mandela's former prison. Book early.", 30, 35],
      ["Sights", "Chapman's Peak Drive", "One of the world's great coastal drives.", 3, 5],
    ],
  },
  "Bali, Indonesia": {
    blurb: "Rice terraces, temples, surf and wellness retreats.",
    things: [
      ["Outdoors", "Tegallalang rice terraces", "Go early for soft light and fewer visitors.", 1, 3],
      ["Culture", "Uluwatu Temple kecak dance", "Cliff-top temple with a sunset fire dance.", 8, 12],
      ["Outdoors", "Surf lesson in Canggu", "Beginner-friendly waves and plenty of schools.", 20, 40],
      ["Food", "Warung meal in Ubud", "Try nasi campur or babi guling at a local eatery.", 2, 6],
      ["Nightlife", "Beach clubs in Seminyak", "Sunset drinks with a DJ on the sand.", 0, 30],
    ],
  },
  "Sydney, Australia": {
    blurb: "Harbour life, beaches and laid-back cafés.",
    things: [
      ["Sights", "Opera House & Harbour Bridge", "Take a ferry for the best photos.", 0, 35],
      ["Outdoors", "Bondi to Coogee coastal walk", "Around 6 km of clifftop views and ocean pools.", 0, 0],
      ["Food", "Fish market lunch", "Fresh oysters and seafood platters at Sydney Fish Market.", 15, 40],
      ["Culture", "Art Gallery of NSW", "Free general entry, with great Indigenous art.", 0, 0],
      ["Nightlife", "The Rocks pubs", "Historic pubs with harbour views.", 10, 40],
    ],
  },
  "Reykjavík, Iceland": {
    blurb: "Gateway to glaciers, geysers and the northern lights.",
    things: [
      ["Outdoors", "Golden Circle", "Þingvellir, Geysir and Gullfoss in a single day trip.", 0, 120],
      ["Outdoors", "Northern lights tour", "Best September to March. Pick a clear night.", 60, 100],
      ["Sights", "Hallgrímskirkja tower", "Panoramic views over the colourful rooftops.", 8, 10],
      ["Food", "Hot dog at Bæjarins Beztu", "A Reykjavík institution. Order 'one with everything'.", 4, 6],
      ["Outdoors", "Blue Lagoon or Sky Lagoon", "Geothermal soak. Book in advance.", 60, 100],
    ],
  },
};

/* ---------- Price estimation for searched places ---------- */
// Typical cost relative to a US/UK-level baseline, by ISO country code.
const COST_TIERS = [
  [1.4, "CH NO IS LU DK SG BM"],
  [1.0, "US GB IE FR DE NL BE AT SE FI CA AU NZ JP AE IL HK"],
  [0.8, "ES IT PT KR CY MT SI EE QA SA"],
  [0.6, "GR CZ PL HU HR SK LT LV CL UY CN BR AR CR PA"],
  [0.45, "MX TR RO BG RS ZA MY CO PE JO MA"],
  [0.3, "TH VN ID IN PH EG LK KH LA NP PK BD KE TZ GE AL"],
];
const costMultiplier = (cc) => {
  for (const [m, list] of COST_TIERS) if (list.split(" ").includes(cc)) return m;
  return 0.6;
};

// [pattern, category, base USD at multiplier 1.0]. First match wins.
const RULES = [
  [/zoo|aquarium|theme park|amusement|water park/, "Outdoors", 30],
  [/botanical|arboretum/, "Outdoors", 8],
  [/national park|nature reserve|beach|lake|river|waterfall|mountain|hill|island|forest|trail|canyon|bay|cave/, "Outdoors", 0],
  [/park|garden|square|plaza|promenade|boulevard/, "Outdoors", 0],
  [/opera|theat(re|er)|concert hall|auditorium/, "Culture", 45],
  [/museum/, "Culture", 18],
  [/gallery/, "Culture", 12],
  [/castle|palace|fort(ress)?|abbey|ruins|archaeolog|citadel|mansion/, "Culture", 12],
  [/cathedral|church|basilica|temple|mosque|synagogue|shrine|monastery|chapel/, "Culture", 4],
  [/tower|observation|skyscraper|viewpoint|lighthouse|ferris/, "Sights", 15],
  [/stadium|arena/, "Sights", 25],
  [/market|restaurant|caf[eé]|bakery|brewery|winery|distillery/, "Food", 18],
  [/nightclub|night club|bar\b|pub\b|casino|club\b/, "Nightlife", 20],
  [/bridge|fountain|statue|monument|memorial|street|gate|library|university|landmark/, "Sights", 0],
];
const EXCLUDE = /railway|station|school|hospital|district|neighbou?rhood|village|municipality|company|bank\b|hotel|apartment|office|suburb|borough|airport|subway|metro|prison|cemetery|county|province|commune|\bcity\b|\btown\b/i;

function classify(title, description) {
  const text = `${description} ${title}`.toLowerCase();
  for (const [re, category, base] of RULES) if (re.test(text)) return { category, base };
  return { category: "Sights", base: 8 };
}
function estimate(base, mult) {
  if (base === 0) return [0, 0];
  const min = Math.max(1, Math.round(base * mult * 0.6));
  const max = Math.max(min, Math.round(base * mult * 1.5));
  return [min, max];
}
const fmtPrice = (min, max) =>
  max === 0 ? "Free" : min === 0 ? `Free – $${max}` : min === max ? `$${min}` : `$${min}–$${max}`;

/* ---------- Data sources (CORS-enabled, no API key) ---------- */
async function geocode(query, count = 8) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=${count}&language=en&format=json&name=` + encodeURIComponent(query);
  const res = await fetch(url);
  if (!res.ok) throw new Error("Location search failed");
  return (await res.json()).results || [];
}

async function fetchAttractions(place) {
  const params = new URLSearchParams({
    action: "query", format: "json", origin: "*", formatversion: "2",
    generator: "geosearch", ggscoord: `${place.latitude}|${place.longitude}`,
    ggsradius: "10000", ggslimit: "50", ggsnamespace: "0",
    prop: "description|pageviews|info|pageimages", inprop: "url", pvipdays: "30",
    piprop: "thumbnail", pithumbsize: "600",
  });
  const res = await fetch("https://en.wikipedia.org/w/api.php?" + params);
  if (!res.ok) throw new Error("Could not load recommendations");
  const pages = (await res.json()).query?.pages || [];
  const mult = costMultiplier(place.country_code);

  return pages
    .map((p) => {
      const description = p.description || "";
      const views = Object.values(p.pageviews || {}).reduce((a, b) => a + (b || 0), 0);
      return { p, description, views };
    })
    .filter(({ p, description }) => description && !EXCLUDE.test(description) && !/^list of/i.test(p.title))
    .sort((a, b) => b.views - a.views)
    .slice(0, 12)
    .map(({ p, description }, idx) => {
      const { category, base } = classify(p.title, description);
      const [min, max] = estimate(base, mult);
      const desc = description.charAt(0).toUpperCase() + description.slice(1) + ".";
      return { category, title: p.title, desc, min, max, url: p.fullurl, image: p.thumbnail?.source, top: idx < 3 };
    });
}

/* ---------- State & storage ---------- */
/* ---------- Photos (Wikipedia article images, freely licensed) ---------- */
const PLACE_WIKI = {
  "Paris, France": "Paris", "Tokyo, Japan": "Tokyo", "New York City, USA": "New York City", "Rome, Italy": "Rome",
  "Cape Town, South Africa": "Cape Town", "Bali, Indonesia": "Bali", "Sydney, Australia": "Sydney", "Reykjavík, Iceland": "Reykjavík",
};
const ACTIVITY_WIKI = {
  "Eiffel Tower at sunset": "Eiffel Tower", "The Louvre": "Louvre", "Le Marais food crawl": "Le Marais",
  "Seine river cruise": "Seine", "Jazz in Saint-Germain": "Saint-Germain-des-Prés",
  "Senso-ji Temple": "Sensō-ji", "Tsukiji Outer Market": "Tsukiji fish market", "Shibuya Crossing & Sky": "Shibuya Crossing",
  "Shinjuku Gyoen": "Shinjuku Gyoen National Garden", "Golden Gai": "Golden Gai",
  "Central Park": "Central Park", "The Met": "Metropolitan Museum of Art", "Brooklyn Bridge walk": "Brooklyn Bridge",
  "Slice and bagel tour": "New York-style pizza", "Broadway show": "Broadway theatre",
  "Colosseum & Roman Forum": "Colosseum", "Vatican Museums": "Vatican Museums", "Trastevere dinner": "Trastevere",
  "Trevi Fountain at night": "Trevi Fountain", "Villa Borghese": "Villa Borghese gardens",
  "Table Mountain": "Table Mountain", "Boulders Beach penguins": "Boulders Beach", "Stellenbosch wine tasting": "Stellenbosch",
  "Robben Island": "Robben Island", "Chapman's Peak Drive": "Chapman's Peak",
  "Tegallalang rice terraces": "Tegallalang", "Uluwatu Temple kecak dance": "Uluwatu Temple", "Surf lesson in Canggu": "Canggu",
  "Warung meal in Ubud": "Ubud", "Beach clubs in Seminyak": "Seminyak",
  "Opera House & Harbour Bridge": "Sydney Opera House", "Bondi to Coogee coastal walk": "Bondi to Coogee coastal walk",
  "Fish market lunch": "Sydney Fish Market", "Art Gallery of NSW": "Art Gallery of New South Wales", "The Rocks pubs": "The Rocks, New South Wales",
  "Golden Circle": "Golden Circle (Iceland)", "Northern lights tour": "Aurora", "Hallgrímskirkja tower": "Hallgrímskirkja",
  "Hot dog at Bæjarins Beztu": "Bæjarins Beztu Pylsur", "Blue Lagoon or Sky Lagoon": "Blue Lagoon (Iceland)",
};

// Returns Map(requested title -> thumbnail URL). Failures just mean no photos.
async function fetchImages(titles) {
  const out = new Map();
  if (!titles.length) return out;
  const params = new URLSearchParams({
    action: "query", format: "json", origin: "*", formatversion: "2", redirects: "1",
    prop: "pageimages", piprop: "thumbnail", pithumbsize: "600", titles: titles.join("|"),
  });
  try {
    const res = await fetch("https://en.wikipedia.org/w/api.php?" + params);
    if (!res.ok) return out;
    const q = (await res.json()).query || {};
    const byTitle = new Map((q.pages || []).filter((p) => p.thumbnail).map((p) => [p.title, p.thumbnail.source]));
    const alias = new Map();
    for (const r of [...(q.normalized || []), ...(q.redirects || [])]) alias.set(r.from, r.to);
    for (const t of titles) {
      let k = t;
      for (let n = 0; n < 3 && alias.has(k); n++) k = alias.get(k);
      if (byTitle.has(k)) out.set(t, byTitle.get(k));
    }
  } catch { /* photos are optional */ }
  return out;
}

function addPhoto(tile, url) {
  if (!url || tile.querySelector("img")) return;
  const img = document.createElement("img");
  img.alt = ""; // decorative: the heading beside it names the place
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  img.addEventListener("error", () => img.remove());
  img.src = url;
  tile.append(img);
}

const STORAGE_KEY = "wanderlist-user-tips";
const $ = (id) => document.getElementById(id);
let current = null; // { key, name, blurb, items }
let activeFilter = "All";

const loadTips = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
};
const saveTips = (t) => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(t)); } catch { /* storage unavailable */ } };
const SAVED_KEY = "wanderlist-saved";
const loadSaved = () => {
  try { return new Set(JSON.parse(localStorage.getItem(SAVED_KEY)) || []); }
  catch { return new Set(); }
};
const storeSaved = (set) => { try { localStorage.setItem(SAVED_KEY, JSON.stringify([...set])); } catch { /* storage unavailable */ } };
const itemId = (i) => `${current.key}::${i.title}`;
const setStatus = (msg) => { $("status").textContent = msg; };

/* ---------- UI ---------- */
const imageTiles = new Map(); // wiki title -> tiles that should show its photo

function wantPhoto(title, tile) {
  if (!title) return;
  if (!imageTiles.has(title)) imageTiles.set(title, []);
  imageTiles.get(title).push(tile);
}

function makeTile(cat, emoji) {
  const tile = document.createElement("div");
  tile.className = "tile";
  tile.dataset.cat = cat;
  tile.setAttribute("aria-hidden", "true");
  tile.textContent = emoji;
  return tile;
}

function priceNode(min, max, estimated) {
  const wrap = document.createElement("span");
  wrap.className = "price";
  if (max === 0) {
    const f = document.createElement("span");
    f.className = "free";
    f.textContent = "Free";
    wrap.append(f);
    return wrap;
  }
  const from = document.createElement("span");
  from.className = "from";
  from.textContent = "From ";
  const strong = document.createElement("strong");
  strong.textContent = `$${min}`;
  const per = document.createElement("span");
  per.className = "per";
  per.textContent = " per person";
  wrap.append(from, strong, per);
  if (max > min) {
    const small = document.createElement("small");
    small.textContent = `${estimated ? "Est. " : ""}$${min}–$${max}`;
    wrap.append(small);
  } else if (estimated) {
    const small = document.createElement("small");
    small.textContent = "Estimated price";
    wrap.append(small);
  }
  return wrap;
}

function buildRails() {
  // Popular destinations
  $("popular").replaceChildren();
  for (const name of Object.keys(DESTINATIONS)) {
    const [city, country] = name.split(", ");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dest-card";
    const tile = makeTile("Place", PLACE_EMOJI[name] || "📍");
    wantPhoto(PLACE_WIKI[name], tile);
    const strong = document.createElement("strong");
    strong.textContent = city;
    const sub = document.createElement("span");
    sub.className = "sub";
    sub.textContent = country;
    b.append(tile, strong, sub);
    b.addEventListener("click", () => showCurated(name));
    $("popular").append(b);
  }

  // Curated activity rails: free things, and great value under $20
  const all = Object.entries(DESTINATIONS).flatMap(([dest, d]) =>
    d.things.map(([category, title, , min, max]) => ({ dest, category, title, min, max })));
  const fill = (id, list) => {
    $(id).replaceChildren();
    for (const a of list) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "act-card";
      const tile = makeTile(a.category, ICONS[a.category]);
      wantPhoto(ACTIVITY_WIKI[a.title], tile);
      const cat = document.createElement("div");
      cat.className = "cat";
      cat.textContent = a.category;
      const strong = document.createElement("strong");
      strong.textContent = a.title;
      const where = document.createElement("span");
      where.className = "where";
      where.textContent = a.dest.split(", ")[0];
      b.append(tile, cat, strong, where, priceNode(a.min, a.max, true));
      b.setAttribute("aria-label", `${a.title} in ${a.dest.split(", ")[0]}, ${a.max === 0 ? "free" : "from $" + a.min}`);
      b.addEventListener("click", () => showCurated(a.dest));
      $(id).append(b);
    }
  };
  fill("rail-free", all.filter((a) => a.max === 0));
  fill("rail-cheap", all.filter((a) => a.max > 0 && a.min <= 20).sort((x, y) => x.min - y.min).slice(0, 10));

  // Arrow buttons
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".rail-ctl button").forEach((btn) => {
    const track = $(btn.dataset.rail);
    const dir = Number(btn.dataset.dir);
    btn.addEventListener("click", () => track.scrollBy({ left: dir * track.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" }));
    const update = () => {
      btn.disabled = dir < 0 ? track.scrollLeft <= 2 : track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    };
    track.addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  });

  // Photos for everything on the home page in one request
  fetchImages([...imageTiles.keys()]).then((imgs) =>
    imgs.forEach((url, t) => imageTiles.get(t).forEach((tile) => addPhoto(tile, url))));
}

function init() {
  buildRails();
  $("tip-category").innerHTML = CATEGORIES.map((c) => `<option>${c}</option>`).join("");
  $("search-form").addEventListener("submit", onSearch);
  $("tip-form").addEventListener("submit", addTip);
  $("logo").addEventListener("click", (e) => { e.preventDefault(); goHome(); });
  $("crumb-home").addEventListener("click", (e) => { e.preventDefault(); goHome(); });
  $("sort").addEventListener("change", () => current && render());
  $("price-filter").addEventListener("change", () => current && render());
  initSuggest();
}

function goHome() {
  current = null;
  closeSuggest();
  hideMatches();
  setStatus("");
  $("query").value = "";
  $("destination").hidden = true;
  $("catbar").hidden = true;
  $("home").hidden = false;
  window.scrollTo(0, 0);
}

async function onSearch(e) {
  e.preventDefault();
  const q = $("query").value.trim();
  if (!q) return;
  closeSuggest();
  hideMatches();
  setStatus(`Searching for “${q}”…`);
  try {
    const results = await geocode(q);
    if (!results.length) { setStatus(`No locations found for “${q}”. Try a different spelling.`); return; }
    if (results.length === 1) { await showPlace(results[0]); return; }
    showMatches(results);
    setStatus(`${results.length} locations found. Choose one:`);
  } catch {
    setStatus("Sorry, location search isn't available right now. Check your connection or pick a popular destination.");
  }
}

/* ---------- Search suggestions (ARIA combobox) ---------- */
let suggestions = [], activeOpt = -1, suggestSeq = 0, suggestTimer;

function closeSuggest() {
  clearTimeout(suggestTimer);
  suggestSeq++; // ignore any in-flight response
  suggestions = [];
  activeOpt = -1;
  $("suggest").hidden = true;
  $("suggest").replaceChildren();
  $("query").setAttribute("aria-expanded", "false");
  $("query").removeAttribute("aria-activedescendant");
}

function setActive(n) {
  const opts = $("suggest").querySelectorAll('[role="option"]');
  opts.forEach((o, idx) => o.setAttribute("aria-selected", String(idx === n)));
  activeOpt = n;
  const input = $("query");
  if (n >= 0) { input.setAttribute("aria-activedescendant", opts[n].id); opts[n].scrollIntoView({ block: "nearest" }); }
  else input.removeAttribute("aria-activedescendant");
}

function renderSuggest() {
  const ul = $("suggest");
  ul.replaceChildren();
  suggestions.forEach((r, idx) => {
    const li = document.createElement("li");
    li.id = `opt-${idx}`;
    li.setAttribute("role", "option");
    li.setAttribute("aria-selected", "false");
    const pin = document.createElement("span");
    pin.className = "pin";
    pin.setAttribute("aria-hidden", "true");
    pin.textContent = "📍";
    const text = document.createElement("span");
    const strong = document.createElement("strong");
    strong.textContent = r.name;
    const small = document.createElement("small");
    small.textContent = [r.admin1, r.country].filter(Boolean).join(", ");
    text.append(strong, document.createElement("br"), small);
    li.append(pin, text);
    li.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus in the input
    li.addEventListener("click", () => chooseSuggestion(idx));
    ul.append(li);
  });
  ul.hidden = !suggestions.length;
  $("query").setAttribute("aria-expanded", String(suggestions.length > 0));
  $("suggest-status").textContent = suggestions.length
    ? `${suggestions.length} suggestions available. Use the up and down arrow keys to review.` : "";
}

function chooseSuggestion(idx) {
  const r = suggestions[idx];
  if (!r) return;
  closeSuggest();
  hideMatches();
  $("query").value = placeLabel(r);
  showPlace(r);
}

function initSuggest() {
  const input = $("query");
  input.addEventListener("input", () => {
    clearTimeout(suggestTimer);
    const q = input.value.trim();
    if (q.length < 2) { closeSuggest(); return; }
    suggestTimer = setTimeout(async () => {
      const mine = ++suggestSeq;
      try {
        const results = await geocode(q, 6);
        if (mine !== suggestSeq) return; // a newer keystroke or a submit superseded this
        suggestions = results;
        activeOpt = -1;
        renderSuggest();
      } catch { if (mine === suggestSeq) closeSuggest(); }
    }, 250);
  });
  input.addEventListener("keydown", (e) => {
    const n = suggestions.length;
    if (e.key === "ArrowDown" && n) { e.preventDefault(); setActive((activeOpt + 1) % n); }
    else if (e.key === "ArrowUp" && n) { e.preventDefault(); setActive((activeOpt - 1 + n) % n); }
    else if (e.key === "Enter" && activeOpt >= 0) { e.preventDefault(); chooseSuggestion(activeOpt); }
    else if (e.key === "Escape" && n) { e.preventDefault(); closeSuggest(); }
  });
  input.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== input) closeSuggest(); }, 0));
}

function placeLabel(r) {
  return [r.name, r.admin1 && r.admin1 !== r.name ? r.admin1 : null, r.country].filter(Boolean).join(", ");
}

function showMatches(results) {
  const ul = $("matches");
  ul.replaceChildren();
  for (const r of results) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = r.name + " ";
    const small = document.createElement("small");
    small.textContent = [r.admin1, r.country].filter(Boolean).join(", ");
    b.append(small);
    b.addEventListener("click", () => { hideMatches(); showPlace(r); });
    li.append(b);
    ul.append(li);
  }
  ul.hidden = false;
  ul.querySelector("button").focus();
}
function hideMatches() { $("matches").hidden = true; $("matches").replaceChildren(); }

function open(next) {
  current = next;
  activeFilter = "All";
  $("destination").hidden = false;
  $("catbar").hidden = false;
  $("home").hidden = true;
  $("dest-name").textContent = next.name;
  $("crumb-here").textContent = next.name;
  $("sort").value = "rec";
  $("price-filter").value = "any";
  $("dest-blurb").textContent = next.blurb;
  render();
  $("dest-name").focus();
}

function showCurated(name) {
  hideMatches();
  const d = DESTINATIONS[name];
  setStatus("");
  const items = d.things.map(([category, title, desc, min, max]) => ({ category, title, desc, min, max, estimated: true }));
  open({ key: name, name, blurb: d.blurb, items });
  const wanted = items.map((i) => ACTIVITY_WIKI[i.title]).filter(Boolean);
  fetchImages(wanted).then((imgs) => {
    for (const i of items) i.image = imgs.get(ACTIVITY_WIKI[i.title]);
    if (current && current.items === items) {
      document.querySelectorAll("#results .tile").forEach((t) => {
        const it = items.find((x) => x.title === t.dataset.title);
        if (it) addPhoto(t, it.image);
      });
    }
  });
}

async function showPlace(place) {
  const name = placeLabel(place);
  setStatus(`Finding things to do in ${name}…`);
  try {
    const items = await fetchAttractions(place);
    if (!items.length) { setStatus(`We couldn't find recommendations near ${name}. Try a larger nearby city.`); return; }
    setStatus("");
    open({
      key: name, name,
      blurb: "Top attractions nearby, ranked by how often people look them up on Wikipedia. Prices are estimated from typical costs in this country.",
      items: items.map((i) => ({ ...i, estimated: true })),
    });
  } catch {
    setStatus("Sorry, we couldn't load recommendations right now. Please try again.");
  }
}

const PRICE_TESTS = {
  any: () => true,
  free: (i) => i.max === 0,
  u25: (i) => typeof i.min === "number" && i.min < 25,
  mid: (i) => typeof i.min === "number" && i.min >= 25 && i.min <= 75,
  high: (i) => typeof i.min === "number" && i.min > 75,
};

function render() {
  $("filters").innerHTML = ["All", ...CATEGORIES, "Saved"].map((c) =>
    `<button type="button" data-cat="${c}" aria-pressed="${c === activeFilter}"><span aria-hidden="true">${ICONS[c]}</span>${c}</button>`).join("");
  $("filters").querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => {
      activeFilter = b.dataset.cat;
      render();
      $("filters").querySelector(`[data-cat="${activeFilter}"]`).focus();
    }));

  const saved = loadSaved();
  const user = (loadTips()[current.key] || []).map((t) => ({ ...t, user: true }));
  const priceTest = PRICE_TESTS[$("price-filter").value] || PRICE_TESTS.any;
  const items = [...current.items, ...user]
    .filter((i) => activeFilter === "All" ? true : activeFilter === "Saved" ? saved.has(itemId(i)) : i.category === activeFilter)
    .filter(priceTest);
  const sort = $("sort").value;
  if (sort !== "rec") {
    const key = (i) => (typeof i.min === "number" ? i.min : Infinity);
    items.sort((a, b) => (sort === "low" ? key(a) - key(b) : (key(b) === Infinity ? -1 : key(a) === Infinity ? 1 : key(b) - key(a))));
  }
  $("result-count").textContent = `${items.length} thing${items.length === 1 ? "" : "s"} to do in ${current.name.split(",")[0]}`;

  const grid = $("results");
  grid.replaceChildren();
  if (!items.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = activeFilter === "Saved"
      ? "Nothing saved here yet. Tap the heart on a card to save it."
      : "Nothing matches these filters. Try a different price or category.";
    grid.append(p);
    return;
  }
  for (const i of items) {
    const card = document.createElement("article");
    card.className = "card";

    const tile = makeTile(i.category, ICONS[i.category]);
    tile.dataset.title = i.title;
    addPhoto(tile, i.image);

    const heart = document.createElement("button");
    heart.type = "button";
    heart.className = "heart";
    heart.setAttribute("aria-pressed", String(saved.has(itemId(i))));
    heart.setAttribute("aria-label", `Save ${i.title}`);
    heart.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 2.7 5 6.2 5c2 0 3.6 1.1 4.3 2.6h3C14.2 6.1 15.8 5 17.8 5c3.5 0 5.3 3.6 3.8 6.9C19.5 16.4 12 21 12 21z"/></svg>';
    heart.addEventListener("click", () => {
      const set = loadSaved();
      const id = itemId(i);
      set.has(id) ? set.delete(id) : set.add(id);
      storeSaved(set);
      render();
      const again = [...$("results").querySelectorAll(".heart")].find((h) => h.getAttribute("aria-label") === `Save ${i.title}`);
      (again || $("filters").querySelector('[aria-pressed="true"]')).focus();
    });

    const cat = document.createElement("div");
    cat.className = "cat";
    cat.textContent = i.category;
    const h = document.createElement("h2");
    h.textContent = i.title;
    const p = document.createElement("p");
    p.textContent = i.desc;
    const meta = document.createElement("div");
    meta.className = "meta";
    if (typeof i.min === "number") meta.append(priceNode(i.min, i.max, !!i.estimated));
    if (i.url) {
      const a = document.createElement("a");
      a.href = i.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Read more";
      a.setAttribute("aria-label", `Read more about ${i.title} (opens in a new tab)`);
      meta.append(a);
    }
    card.append(tile);
    if (i.user || i.top) {
      const badge = document.createElement("span");
      badge.className = "badge" + (i.user ? " user" : "");
      badge.textContent = i.user ? "Community tip" : "Popular pick";
      card.append(badge);
    }
    card.append(heart, cat, h, p, meta);
    grid.append(card);
  }
}

function addTip(e) {
  e.preventDefault();
  if (!current) return;
  const tips = loadTips();
  const price = $("tip-price").value;
  const tip = {
    category: $("tip-category").value,
    title: $("tip-title").value.trim(),
    desc: $("tip-desc").value.trim(),
  };
  if (price !== "") { tip.min = tip.max = Math.max(0, Math.round(Number(price))); }
  (tips[current.key] ||= []).push(tip);
  saveTips(tips);
  e.target.reset();
  activeFilter = "All";
  render();
}

init();
