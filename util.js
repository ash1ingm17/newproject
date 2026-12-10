/* Wanderlist shared helpers: DOM, storage, dates, photos, prices, toast. */

const $ = (id) => document.getElementById(id);

// el("button", { class: "btn", text: "Go", onclick: fn, "aria-label": "Go" }, child1, child2)
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  let value;
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v == null) continue;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k === "value") value = v;
    else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  n.append(...kids.flat().filter((c) => c != null && c !== false));
  if (value !== undefined) n.value = value; // after children, so <select> options exist
  return n;
}

const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  },
  set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* storage unavailable */ } },
};

/* ---------- Dates (all "YYYY-MM-DD", local time) ---------- */
const pad2 = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseISO = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
const fmtDay = (d) => d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
const fmtShort = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
const fmtRange = (a, b) => {
  const s = parseISO(a), e = parseISO(b);
  const year = e.getFullYear() !== today().getFullYear() ? `, ${e.getFullYear()}` : "";
  return a === b ? fmtShort(s) + year : `${fmtShort(s)} – ${fmtShort(e)}${year}`;
};

/* ---------- Distance ---------- */
function distanceKm(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const fmtKm = (km) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`);
const hasCoords = (p) => typeof p?.lat === "number" && typeof p?.lon === "number";

/* ---------- Photos ---------- */
const pageInfoCache = new Map(); // title -> { image, lat, lon } | null
async function getPageInfo(titles) {
  const missing = [...new Set(titles.filter((t) => t && !pageInfoCache.has(t)))];
  if (missing.length) {
    const found = await fetchPageInfo(missing);
    for (const t of missing) pageInfoCache.set(t, found.get(t) || null);
  }
  return new Map(titles.filter(Boolean).map((t) => [t, pageInfoCache.get(t) || null]));
}

function addPhoto(tile, url) {
  if (!url || tile.querySelector("img")) return;
  const img = el("img", { alt: "", loading: "lazy", referrerpolicy: "no-referrer" }); // decorative: text beside it names the place
  img.addEventListener("error", () => img.remove());
  img.src = url;
  tile.append(img);
}

function makeTile(cat, emoji, extraClass = "") {
  return el("div", { class: `tile ${extraClass}`.trim(), "data-cat": cat, "aria-hidden": "true", text: emoji });
}

/* ---------- Prices ---------- */
function priceNode(min, max, estimated) {
  if (max === 0) return el("span", { class: "price" }, el("span", { class: "free", text: "Free" }));
  const wrap = el("span", { class: "price" },
    el("span", { class: "from", text: "From " }), el("strong", { text: `$${min}` }), el("span", { class: "per", text: " per person" }));
  if (max > min) wrap.append(el("small", { text: `${estimated ? "Est. " : ""}$${min}–$${max}` }));
  else if (estimated) wrap.append(el("small", { text: "Estimated price" }));
  return wrap;
}
const money = (n) => "$" + Math.round(n).toLocaleString("en-US");

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg, action) {
  const t = $("toast");
  t.replaceChildren(el("span", { text: msg }));
  if (action) t.append(el("button", { type: "button", class: "toast-btn", text: action.label, onclick: () => { t.hidden = true; action.onClick(); } }));
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 7000);
}

/* ---------- Maps (Leaflet + OpenStreetMap) ---------- */
function makeMap(id, center, zoom = 12) {
  const m = L.map(id, { scrollWheelZoom: true }).setView(center, zoom);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(m);
  return m;
}

// Suggested-place pin: white disc with the category icon.
function recIcon(category) {
  const s = document.createElement("span");
  s.className = "rec-pin";
  s.textContent = ICONS[category] || "📍";
  return L.divIcon({ className: "map-pin-wrap", html: s.outerHTML, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14] });
}

// Popup header for an attraction: title plus "Category · price".
function popupHead(item) {
  const price = typeof item.min === "number" ? (item.max === 0 ? "Free" : `From $${item.min}${item.estimated ? " (est.)" : ""}`) : null;
  return [el("strong", { text: item.title }), el("span", { class: "pop-meta", text: [item.category, price].filter(Boolean).join(" · ") })];
}
