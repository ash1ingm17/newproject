/* Wanderlist UI: home, explore a destination, search, new-trip dialog and routing.
   The trip planner itself lives in trip.js. */

const TIPS_KEY = "wanderlist-user-tips";
let current = null; // destination being explored: { key, name, blurb, items, place }
let activeFilter = "All";
let pendingAdd = null; // attraction to add once a new trip is created

/* ---------- Places ---------- */
// A place is { label, name, lat, lon, cc, key } — key is set for curated destinations.
function placeLabel(r) {
  return [r.name, r.admin1 && r.admin1 !== r.name ? r.admin1 : null, r.country].filter(Boolean).join(", ");
}
const placeFromGeo = (r) => ({ label: placeLabel(r), name: r.name, lat: r.latitude, lon: r.longitude, cc: r.country_code, key: null });
function curatedPlace(key) {
  const i = PLACE_INFO[key];
  return { label: key, name: key.split(", ")[0], lat: i.lat, lon: i.lon, cc: i.cc, key };
}
function findCurated(text) {
  const q = text.trim().toLowerCase();
  return Object.keys(DESTINATIONS).find((k) => k.toLowerCase() === q || k.split(", ")[0].toLowerCase() === q) || null;
}
const samePlace = (a, b) => a.label === b.label || (Math.abs(a.lat - b.lat) < 0.3 && Math.abs(a.lon - b.lon) < 0.3);

/* ---------- Views & routing ---------- */
function showView(name) {
  for (const v of ["home", "explore", "trip"]) $(`view-${v}`).hidden = v !== name;
  $("catbar").hidden = name !== "explore";
  document.body.classList.toggle("trip-mode", name === "trip");
  $("site-footer").classList.toggle("compact", name === "trip");
  hideMatches();
  measureHeader();
}

function navigate(hash) {
  const want = hash ? "#" + hash : "";
  if (location.hash !== want) history.pushState(null, "", hash ? want : location.pathname + location.search);
}

function route() {
  const m = location.hash.match(/^#trip-([a-z0-9]+)$/);
  if (m && getTrip(m[1])) openTrip(m[1], { push: false });
  else goHome({ push: false });
}

function goHome({ push = true } = {}) {
  current = null;
  activeTrip = null;
  searchBox.close();
  $("query").value = "";
  setStatus("");
  showView("home");
  renderTripList();
  if (push) navigate("");
  window.scrollTo(0, 0);
}

function measureHeader() {
  document.documentElement.style.setProperty("--header-h", $("site-header").offsetHeight + "px");
}

const setStatus = (msg) => { $("status").textContent = msg; };

/* ---------- Combobox (used by header search and the new-trip dialog) ---------- */
function combobox({ input, list, status, onChoose, onType }) {
  let items = [], active = -1, seq = 0, timer;
  const close = () => {
    clearTimeout(timer);
    seq++; // ignore any in-flight response
    items = []; active = -1;
    list.hidden = true;
    list.replaceChildren();
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  };
  const setActive = (n) => {
    const opts = list.querySelectorAll('[role="option"]');
    opts.forEach((o, i) => o.setAttribute("aria-selected", String(i === n)));
    active = n;
    if (n >= 0) { input.setAttribute("aria-activedescendant", opts[n].id); opts[n].scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  };
  const choose = (i) => { const r = items[i]; if (!r) return; close(); onChoose(r); };
  const render = () => {
    list.replaceChildren(...items.map((r, i) => {
      const li = el("li", { id: `${list.id}-opt-${i}`, role: "option", "aria-selected": "false" },
        el("span", { class: "pin", "aria-hidden": "true", text: "📍" }),
        el("span", {}, el("strong", { text: r.name }), el("br"), el("small", { text: [r.admin1, r.country].filter(Boolean).join(", ") })));
      li.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus in the input
      li.addEventListener("click", () => choose(i));
      return li;
    }));
    list.hidden = !items.length;
    input.setAttribute("aria-expanded", String(items.length > 0));
    status.textContent = items.length ? `${items.length} suggestions available. Use the up and down arrow keys to review.` : "";
  };
  input.addEventListener("input", () => {
    onType?.();
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) { close(); return; }
    timer = setTimeout(async () => {
      const mine = ++seq;
      try {
        const results = await geocode(q, 6);
        if (mine !== seq) return; // superseded by a newer keystroke or a submit
        items = results; active = -1;
        render();
      } catch { if (mine === seq) close(); }
    }, 250);
  });
  input.addEventListener("keydown", (e) => {
    const n = items.length;
    if (e.key === "ArrowDown" && n) { e.preventDefault(); setActive((active + 1) % n); }
    else if (e.key === "ArrowUp" && n) { e.preventDefault(); setActive((active - 1 + n) % n); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); choose(active); }
    else if (e.key === "Escape" && n) { e.preventDefault(); e.stopPropagation(); close(); }
  });
  input.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== input) close(); }, 0));
  return { close };
}

let searchBox, tripBox;

/* ---------- Header search ---------- */
async function onSearch(e) {
  e.preventDefault();
  const q = $("query").value.trim();
  if (!q) return;
  searchBox.close();
  hideMatches();
  const key = findCurated(q);
  if (key) { explorePlace(curatedPlace(key)); return; }
  setStatus(`Searching for “${q}”…`);
  try {
    const results = await geocode(q);
    if (!results.length) { setStatus(`No destinations found for “${q}”. Try a different spelling.`); return; }
    if (results.length === 1) { explorePlace(placeFromGeo(results[0])); return; }
    showMatches(results);
    setStatus(`${results.length} destinations found. Choose one:`);
  } catch {
    setStatus("Sorry, search isn't available right now. Check your connection or pick a popular destination.");
  }
}

function showMatches(results) {
  const ul = $("matches");
  ul.replaceChildren(...results.map((r) => el("li", {},
    el("button", { type: "button", onclick: () => { hideMatches(); explorePlace(placeFromGeo(r)); } },
      r.name + " ", el("small", { text: [r.admin1, r.country].filter(Boolean).join(", ") })))));
  ul.hidden = false;
  ul.querySelector("button").focus();
}
function hideMatches() { $("matches").hidden = true; $("matches").replaceChildren(); }

/* ---------- Home ---------- */
const imageTiles = new Map(); // wiki title -> tiles that should show its photo
function wantPhoto(title, tile) {
  if (!title) return;
  if (!imageTiles.has(title)) imageTiles.set(title, []);
  imageTiles.get(title).push(tile);
}
function loadPhotos() {
  const titles = [...imageTiles.keys()];
  getPageInfo(titles).then((info) => {
    for (const t of titles) for (const tile of imageTiles.get(t) || []) addPhoto(tile, info.get(t)?.image);
    imageTiles.clear();
  });
}

function buildHome() {
  // Hero preview: a small, decorative sample itinerary
  const sample = DESTINATIONS["Paris, France"].things.slice(0, 3);
  $("hero-preview").replaceChildren(el("div", { class: "preview-card" },
    el("div", { class: "preview-head" }, el("strong", { text: "Weekend in Paris" }), el("span", { text: "3 days · 2 travellers" })),
    el("div", { class: "preview-day" }, el("span", { class: "day-dot", style: `background:${DAY_COLORS[0]}`, text: "1" }), el("strong", { text: "Day 1" })),
    ...sample.map(([cat, title, , min, max], i) => el("div", { class: "preview-row" },
      el("span", { class: "pin-num", style: `background:${DAY_COLORS[0]}`, text: String(i + 1) }),
      el("span", {}, el("strong", { text: title }), el("small", { text: `${cat} · ${max === 0 ? "Free" : fmtPrice(min, max)}` })))),
    el("div", { class: "preview-budget" }, el("span", { text: "Budget" }), el("div", { class: "bar-track" }, el("div", { class: "bar-fill", style: "width:62%" })), el("span", { text: "$620 of $1,000" }))));

  // Popular destinations
  $("popular").replaceChildren(...Object.keys(DESTINATIONS).map((name) => {
    const [city, country] = name.split(", ");
    const tile = makeTile("Place", PLACE_EMOJI[name] || "📍");
    wantPhoto(PLACE_WIKI[name], tile);
    return el("button", { type: "button", class: "dest-card", onclick: () => explorePlace(curatedPlace(name)) },
      tile, el("strong", { text: city }), el("span", { class: "sub", text: country }));
  }));

  // Activity rails
  const all = Object.entries(DESTINATIONS).flatMap(([dest, d]) =>
    d.things.map(([category, title, , min, max]) => ({ dest, category, title, min, max })));
  const fill = (id, list) => $(id).replaceChildren(...list.map((a) => {
    const city = a.dest.split(", ")[0];
    const tile = makeTile(a.category, ICONS[a.category]);
    wantPhoto(ACTIVITY_WIKI[a.title], tile);
    return el("button", { type: "button", class: "act-card", "aria-label": `${a.title} in ${city}, ${a.max === 0 ? "free" : "from $" + a.min}`,
      onclick: () => explorePlace(curatedPlace(a.dest)) },
      tile, el("div", { class: "cat", text: a.category }), el("strong", { text: a.title }), el("span", { class: "where", text: city }),
      priceNode(a.min, a.max, true));
  }));
  fill("rail-free", all.filter((a) => a.max === 0));
  fill("rail-cheap", all.filter((a) => a.max > 0 && a.min <= 20).sort((x, y) => x.min - y.min).slice(0, 10));

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".rail-ctl button").forEach((btn) => {
    const track = $(btn.dataset.rail);
    const dir = Number(btn.dataset.dir);
    btn.addEventListener("click", () => track.scrollBy({ left: dir * track.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" }));
    const update = () => { btn.disabled = dir < 0 ? track.scrollLeft <= 2 : track.scrollLeft + track.clientWidth >= track.scrollWidth - 2; };
    track.addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  });
  loadPhotos();
}

function renderTripList() {
  const list = [...trips].sort((a, b) => a.start.localeCompare(b.start));
  $("my-trips").hidden = !list.length;
  $("trip-list").replaceChildren(...list.map((t) => {
    const n = daysBetween(t.start, t.end) + 1;
    const count = new Set([...t.saved, ...t.days.flatMap((d) => d.items)]).size;
    const tile = makeTile("Place", PLACE_EMOJI[t.place.key] || "🧭");
    wantPhoto(PLACE_WIKI[t.place.key] || t.place.name, tile);
    return el("button", { type: "button", class: "trip-card", onclick: () => openTrip(t.id) },
      tile,
      el("strong", { text: t.name }),
      el("span", { class: "sub", text: `${fmtRange(t.start, t.end)} · ${n} day${n === 1 ? "" : "s"}` }),
      el("span", { class: "sub", text: `${t.place.label} · ${count} place${count === 1 ? "" : "s"}` }));
  }));
  loadPhotos();
}

/* ---------- Explore a destination ---------- */
async function explorePlace(place) {
  searchBox.close();
  if (place.key) {
    const d = DESTINATIONS[place.key];
    const items = d.things.map(([category, title, desc, min, max]) => ({ category, title, desc, min, max, estimated: true }));
    openExplore({ key: place.key, name: place.label, blurb: d.blurb, items, place });
    const info = await getPageInfo(items.map((i) => ACTIVITY_WIKI[i.title]));
    for (const i of items) Object.assign(i, info.get(ACTIVITY_WIKI[i.title]) || {});
    if (current?.items === items) renderExplore();
    return;
  }
  setStatus(`Finding things to do in ${place.label}…`);
  try {
    const items = await fetchAttractions(place);
    if (!items.length) { setStatus(`We couldn't find recommendations near ${place.label}. Try a larger nearby city.`); return; }
    setStatus("");
    openExplore({ key: place.label, name: place.label, place, items,
      blurb: "Top attractions nearby, ranked by how often people look them up on Wikipedia. Prices are estimated from typical costs in this country." });
  } catch {
    setStatus("Sorry, we couldn't load recommendations right now. Please try again.");
  }
}

function openExplore(next) {
  current = next;
  activeTrip = null;
  activeFilter = "All";
  showView("explore");
  navigate("");
  $("dest-name").textContent = next.name;
  $("crumb-here").textContent = next.name;
  $("dest-blurb").textContent = next.blurb;
  $("plan-here").textContent = `Plan a trip to ${next.place.name}`;
  $("sort").value = "rec";
  $("price-filter").value = "any";
  $("explore-map").setAttribute("aria-label", `Map of things to do in ${next.place.name}`);
  ensureExploreMap();
  renderExplore();
  window.scrollTo(0, 0);
  $("dest-name").focus({ preventScroll: true });
}

/* ---------- Explore map: a pin for every thing to do ---------- */
let exMap = null, exLayer = null, exMarkers = new Map(), exFitKey = "";

function ensureExploreMap() {
  if (typeof L === "undefined") { document.querySelector(".explore-map-pane").hidden = true; return; }
  if (!exMap) {
    exMap = makeMap("explore-map", [current.place.lat, current.place.lon]);
    exLayer = L.layerGroup().addTo(exMap);
  }
  exMap.invalidateSize();
}

function updateExploreMap(items) {
  if (!exMap) return;
  exLayer.clearLayers();
  exMarkers = new Map();
  const pts = [];
  for (const i of items) {
    if (!hasCoords(i)) continue;
    const pop = el("div", { class: "pop" }, ...popupHead(i),
      el("button", { type: "button", class: "btn small-btn", text: "+ Add to trip", onclick: () => { exMap.closePopup(); addFromExplore(i); } }),
      i.url ? el("a", { href: i.url, target: "_blank", rel: "noopener noreferrer", text: "Read more" }) : null);
    const m = L.marker([i.lat, i.lon], { icon: recIcon(i.category), keyboard: false, title: i.title }).bindPopup(pop).addTo(exLayer);
    exMarkers.set(i.title, m);
    pts.push([i.lat, i.lon]);
  }
  const key = current.key + "|" + pts.map((p) => p.join(",")).sort().join(";");
  if (key !== exFitKey) {
    if (pts.length) exMap.fitBounds(pts, { padding: [40, 40], maxZoom: 14 });
    else exMap.setView([current.place.lat, current.place.lon], 12);
    exFitKey = key;
  }
}

function showOnExploreMap(title) {
  const m = exMarkers.get(title);
  if (!m) return;
  if (matchMedia("(max-width: 900px)").matches) $("explore-map").scrollIntoView({ block: "center" });
  exMap.setView(m.getLatLng(), Math.max(exMap.getZoom(), 15));
  m.openPopup();
}

const PRICE_TESTS = {
  any: () => true,
  free: (i) => i.max === 0,
  u25: (i) => typeof i.min === "number" && i.min < 25,
  mid: (i) => typeof i.min === "number" && i.min >= 25 && i.min <= 75,
  high: (i) => typeof i.min === "number" && i.min > 75,
};

function renderExplore() {
  $("filters").replaceChildren(...["All", ...CATEGORIES].map((c) => el("button", {
    type: "button", "data-cat": c, "aria-pressed": String(c === activeFilter),
    onclick: () => { activeFilter = c; renderExplore(); $("filters").querySelector(`[data-cat="${c}"]`).focus(); },
  }, el("span", { "aria-hidden": "true", text: ICONS[c] }), c)));

  const user = (store.get(TIPS_KEY, {})[current.key] || []).map((t) => ({ ...t, user: true }));
  const items = [...current.items, ...user]
    .filter((i) => activeFilter === "All" || i.category === activeFilter)
    .filter(PRICE_TESTS[$("price-filter").value] || PRICE_TESTS.any);
  const sort = $("sort").value;
  if (sort !== "rec") {
    const key = (i) => (typeof i.min === "number" ? i.min : Infinity);
    items.sort((a, b) => (sort === "low" ? key(a) - key(b) : key(b) === Infinity ? -1 : key(a) === Infinity ? 1 : key(b) - key(a)));
  }
  $("result-count").textContent = `${items.length} thing${items.length === 1 ? "" : "s"} to do in ${current.place.name}`;

  const trip = latestTripFor(current.place);
  const grid = $("results");
  updateExploreMap(items);
  if (!items.length) {
    grid.replaceChildren(el("p", { class: "empty", text: "Nothing matches these filters. Try a different price or category." }));
    return;
  }
  grid.replaceChildren(...items.map((i) => {
    const tile = makeTile(i.category, ICONS[i.category]);
    tile.dataset.title = i.title;
    addPhoto(tile, i.image);
    const inTrip = trip && (trip.saved.includes(slug(i.title)) || trip.days.some((d) => d.items.includes(slug(i.title))));
    return el("article", { class: "card" },
      tile,
      i.user || i.top ? el("span", { class: "badge" + (i.user ? " user" : ""), text: i.user ? "Community tip" : "Popular pick" }) : null,
      el("button", { type: "button", class: "add-pill" + (inTrip ? " added" : ""), "aria-label": inTrip ? `${i.title} is in your trip. Add again` : `Add ${i.title} to a trip`,
        onclick: () => addFromExplore(i) }, inTrip ? "✓ In trip" : "+ Add to trip"),
      el("div", { class: "cat", text: i.category }),
      el("h2", { text: i.title }),
      el("p", { text: i.desc }),
      el("div", { class: "meta" },
        typeof i.min === "number" ? priceNode(i.min, i.max, !!i.estimated) : null,
        el("div", { class: "card-links" },
          hasCoords(i) && exMap ? el("button", { type: "button", class: "link-btn", text: "Show on map", "aria-label": `Show ${i.title} on the map`, onclick: () => showOnExploreMap(i.title) }) : null,
          i.url ? el("a", { href: i.url, target: "_blank", rel: "noopener noreferrer", text: "Read more", "aria-label": `Read more about ${i.title} (opens in a new tab)` }) : null)));
  }));
}

function latestTripFor(place) {
  return trips.filter((t) => samePlace(t.place, place)).sort((a, b) => b.created - a.created)[0] || null;
}

function addFromExplore(item) {
  const trip = latestTripFor(current.place);
  if (!trip) { pendingAdd = item; openTripDialog(current.place); return; }
  const ok = addPlaceToTrip(trip, item, "saved");
  renderExplore();
  toast(ok ? `Added ${item.title} to ${trip.name}` : `${item.title} is already in ${trip.name}`, { label: "View trip", onClick: () => openTrip(trip.id) });
}

function addTip(e) {
  e.preventDefault();
  if (!current) return;
  const tips = store.get(TIPS_KEY, {});
  const tip = { category: $("tip-category").value, title: $("tip-title").value.trim(), desc: $("tip-desc").value.trim() };
  const price = $("tip-price").value;
  if (price !== "") tip.min = tip.max = Math.max(0, Math.round(Number(price)));
  (tips[current.key] ||= []).push(tip);
  store.set(TIPS_KEY, tips);
  e.target.reset();
  activeFilter = "All";
  renderExplore();
  toast("Thanks! Your recommendation was added.");
}

/* ---------- New trip dialog ---------- */
let dialogPlace = null;
let dialogOpener = null;

function openTripDialog(place = null) {
  dialogOpener = document.activeElement;
  $("trip-form").reset();
  $("trip-error").textContent = "";
  dialogPlace = place;
  $("trip-dest").value = place ? place.label : "";
  const s = addDays(today(), 14);
  $("trip-start").value = iso(s);
  $("trip-end").value = iso(addDays(s, 3));
  $("trip-dialog").showModal();
  (place ? $("trip-start") : $("trip-dest")).focus();
}

async function onTripSubmit(e) {
  e.preventDefault();
  const err = (m, field) => { $("trip-error").textContent = m; if (field) $(field).focus(); };
  const text = $("trip-dest").value.trim();
  const start = $("trip-start").value, end = $("trip-end").value;
  if (!text) return err("Enter a destination.", "trip-dest");
  if (!start || !end) return err("Choose your start and end dates.", start ? "trip-end" : "trip-start");
  if (end < start) return err("The end date must be on or after the start date.", "trip-end");
  if (daysBetween(start, end) + 1 > MAX_DAYS) return err(`Trips can be up to ${MAX_DAYS} days long.`, "trip-end");

  let place = dialogPlace && dialogPlace.label === text ? dialogPlace : null;
  if (!place && findCurated(text)) place = curatedPlace(findCurated(text));
  if (!place) {
    $("trip-error").textContent = "Finding that destination…";
    try { const r = (await geocode(text, 1))[0]; if (r) place = placeFromGeo(r); } catch { /* handled below */ }
  }
  if (!place) return err("We couldn't find that destination. Try choosing one from the suggestions.", "trip-dest");

  const trip = createTrip({ place, start, end, name: $("trip-title-input").value.trim() });
  const item = pendingAdd;
  pendingAdd = null;
  if (item) addPlaceToTrip(trip, item, "saved");
  dialogOpener = null;
  $("trip-dialog").close();
  openTrip(trip.id);
  if (item) toast(`Added ${item.title} to your new trip`);
}

/* ---------- Init ---------- */
function init() {
  searchBox = combobox({ input: $("query"), list: $("suggest"), status: $("suggest-status"), onChoose: (r) => {
    hideMatches(); $("query").value = placeLabel(r); explorePlace(placeFromGeo(r));
  } });
  tripBox = combobox({ input: $("trip-dest"), list: $("trip-suggest"), status: $("trip-suggest-status"),
    onType: () => { dialogPlace = null; },
    onChoose: (r) => { dialogPlace = placeFromGeo(r); $("trip-dest").value = dialogPlace.label; $("trip-start").focus(); } });

  $("search-form").addEventListener("submit", onSearch);
  $("tip-form").addEventListener("submit", addTip);
  $("tip-category").replaceChildren(...CATEGORIES.map((c) => el("option", { text: c })));
  $("logo").addEventListener("click", (e) => { e.preventDefault(); goHome(); });
  $("crumb-home").addEventListener("click", (e) => { e.preventDefault(); goHome(); });
  $("sort").addEventListener("change", () => current && renderExplore());
  $("price-filter").addEventListener("change", () => current && renderExplore());
  $("plan-here").addEventListener("click", () => openTripDialog(current.place));
  $("nav-plan").addEventListener("click", () => openTripDialog());
  $("hero-plan").addEventListener("click", () => openTripDialog());
  $("hero-explore").addEventListener("click", () => { $("query").focus(); });
  $("nav-trips").addEventListener("click", () => {
    goHome();
    if (trips.length) { $("my-trips").scrollIntoView(); $("my-trips-title").setAttribute("tabindex", "-1"); $("my-trips-title").focus({ preventScroll: true }); }
    else toast("You don't have any trips yet.", { label: "Plan a trip", onClick: () => openTripDialog() });
  });

  const dlg = $("trip-dialog");
  $("trip-form").addEventListener("submit", onTripSubmit);
  $("trip-dialog-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => {
    tripBox.close();
    pendingAdd = null;
    if (dialogOpener && document.contains(dialogOpener)) dialogOpener.focus();
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); // click on backdrop

  addEventListener("resize", measureHeader);
  addEventListener("popstate", route);
  buildHome();
  route();
}

init();
