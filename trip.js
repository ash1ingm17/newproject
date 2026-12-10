/* Wanderlist trip planner: itinerary days, places to visit, notes, budget, recommendations and map.
   Trips live in localStorage, so they stay in this browser only. */

const TRIPS_KEY = "wanderlist-trips";
let trips = store.get(TRIPS_KEY, []);
let persistTimer;
const saveAll = () => store.set(TRIPS_KEY, trips);
const saveSoon = () => { clearTimeout(persistTimer); persistTimer = setTimeout(saveAll, 400); };
const getTrip = (id) => trips.find((t) => t.id === id);
const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "place";
const dayColor = (i) => DAY_COLORS[i % DAY_COLORS.length];
const MAX_DAYS = 30;

/* ---------- Model ---------- */
function syncDays(t) {
  const n = Math.min(MAX_DAYS, Math.max(1, daysBetween(t.start, t.end) + 1));
  while (t.days.length < n) t.days.push({ items: [] });
  if (t.days.length > n) {
    for (const d of t.days.splice(n)) for (const pid of d.items) if (!t.saved.includes(pid)) t.saved.push(pid);
  }
}

function createTrip({ place, start, end, name }) {
  const t = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: name || `Trip to ${place.name}`, place, start, end,
    days: [], saved: [], places: {}, expenses: [], notes: "", budget: null, travellers: 1, created: Date.now(),
  };
  syncDays(t);
  trips.push(t);
  saveAll();
  return t;
}

function deleteTrip(id) {
  trips = trips.filter((t) => t.id !== id);
  saveAll();
}

const listFor = (t, where) => (where === "saved" ? t.saved : t.days[where].items);
const whereLabel = (t, where) => (where === "saved" ? "Places to visit" : `Day ${where + 1}`);

// Adds an attraction to a list ("saved" or a day index). Returns false if it was already there.
function addPlaceToTrip(t, item, where) {
  const pid = slug(item.title);
  const existing = t.places[pid];
  if (!existing) {
    t.places[pid] = {
      title: item.title, category: item.category, desc: item.desc || "", min: item.min, max: item.max,
      estimated: !!item.estimated, url: item.url || null, image: item.image || null,
      lat: item.lat ?? null, lon: item.lon ?? null, note: "",
    };
  } else {
    for (const k of ["image", "lat", "lon", "url"]) if (existing[k] == null && item[k] != null) existing[k] = item[k];
  }
  const list = listFor(t, where);
  if (list.includes(pid)) return false;
  list.push(pid);
  saveAll();
  return true;
}

function removeFrom(t, where, pid) {
  const list = listFor(t, where);
  const i = list.indexOf(pid);
  if (i >= 0) list.splice(i, 1);
  const used = t.saved.includes(pid) || t.days.some((d) => d.items.includes(pid));
  if (!used) delete t.places[pid];
  saveAll();
}

function moveTo(t, from, pid, to) {
  if (from === to) return;
  const target = listFor(t, to);
  if (!target.includes(pid)) target.push(pid);
  const src = listFor(t, from);
  src.splice(src.indexOf(pid), 1);
  saveAll();
}

function totals(t, pids) {
  let min = 0, max = 0, unpriced = 0;
  for (const pid of pids) {
    const p = t.places[pid];
    if (p && typeof p.min === "number") { min += p.min; max += p.max; } else unpriced++;
  }
  return { min, max, unpriced };
}

// Nearest-neighbour ordering starting from the day's first stop. Stops without coordinates keep their place at the end.
function optimiseDay(t, di) {
  const items = t.days[di].items;
  const withPin = items.filter((pid) => hasCoords(t.places[pid]));
  const without = items.filter((pid) => !hasCoords(t.places[pid]));
  if (withPin.length < 3) return false;
  const route = [withPin.shift()];
  while (withPin.length) {
    const last = t.places[route[route.length - 1]];
    let best = 0, bestD = Infinity;
    withPin.forEach((pid, i) => { const d = distanceKm(last, t.places[pid]); if (d < bestD) { bestD = d; best = i; } });
    route.push(withPin.splice(best, 1)[0]);
  }
  t.days[di].items = [...route, ...without];
  saveAll();
  return true;
}

function routeKm(t, pids) {
  let km = 0;
  const pts = pids.map((pid) => t.places[pid]).filter(hasCoords);
  for (let i = 1; i < pts.length; i++) km += distanceKm(pts[i - 1], pts[i]);
  return km;
}

/* ---------- Recommendations for a trip ---------- */
const recCache = new Map(); // tripId -> { status: "loading" | "ready" | "error", items }

async function loadRecs(t) {
  if (recCache.has(t.id)) return;
  recCache.set(t.id, { status: "loading", items: [] });
  try {
    let items;
    if (t.place.key && DESTINATIONS[t.place.key]) {
      const tips = (store.get(TIPS_KEY, {})[t.place.key] || []).map((x) => ({ ...x, user: true }));
      items = [...DESTINATIONS[t.place.key].things.map(([category, title, desc, min, max]) =>
        ({ category, title, desc, min, max, estimated: true })), ...tips];
      const info = await getPageInfo(items.map((i) => ACTIVITY_WIKI[i.title]));
      for (const i of items) Object.assign(i, info.get(ACTIVITY_WIKI[i.title]) || {});
    } else {
      items = await fetchAttractions(t.place);
    }
    recCache.set(t.id, { status: "ready", items });
  } catch {
    recCache.set(t.id, { status: "error", items: [] });
  }
  if (activeTrip === t) renderTrip();
}

/* ---------- View state ---------- */
let activeTrip = null;
let renaming = false;
let confirmingDelete = false;
let dateError = "";
const openNotes = new Set(); // "where:pid" rows with the note editor open

function openTrip(id, { push = true } = {}) {
  const t = getTrip(id);
  if (!t) { goHome(); return; }
  activeTrip = t;
  renaming = confirmingDelete = false;
  dateError = "";
  syncDays(t);
  showView("trip");
  if (push) navigate("trip-" + t.id);
  renderTrip();
  ensureMap();
  updateMap(true);
  loadRecs(t);
  window.scrollTo(0, 0);
  $("trip-name").focus({ preventScroll: true });
}

// Re-render the plan pane, keeping focus (and caret) on the same control where possible.
function renderTrip(focusKey) {
  const t = activeTrip;
  if (!t) return;
  const pane = $("plan-pane");
  const ae = document.activeElement;
  const key = focusKey || (pane.contains(ae) ? ae.dataset.key : null);
  const caret = ae && typeof ae.selectionStart === "number" && !focusKey ? [ae.selectionStart, ae.selectionEnd] : null;
  const scroll = window.scrollY;

  pane.replaceChildren(tripHeader(t), sectionNav(), overviewSection(t), itinerarySection(t), budgetSection(t), recSection(t));
  updateMap(false);

  if (key) {
    const n = pane.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (n) {
      n.focus({ preventScroll: !focusKey });
      if (caret && typeof n.setSelectionRange === "function") try { n.setSelectionRange(...caret); } catch { /* not a text field */ }
    }
  }
  if (!focusKey) window.scrollTo(0, scroll);
}

/* ---------- Sections ---------- */
function tripHeader(t) {
  const banner = makeTile("Place", PLACE_EMOJI[t.place.key] || "🧭", "banner");
  getPageInfo([PLACE_WIKI[t.place.key] || t.place.name]).then((m) => addPhoto(banner, [...m.values()][0]?.image));
  const n = daysBetween(t.start, t.end) + 1;

  const title = renaming
    ? el("form", { class: "rename", onsubmit: (e) => {
        e.preventDefault();
        const v = e.target.elements.name.value.trim();
        if (v) t.name = v;
        renaming = false; saveAll(); renderTrip("rename-btn");
      } },
        el("label", { class: "sr-only", for: "rename-input", text: "Trip name" }),
        el("input", { id: "rename-input", name: "name", value: t.name, maxlength: "80", "data-key": "rename-input" }),
        el("button", { type: "submit", class: "btn", text: "Save" }),
        el("button", { type: "button", class: "btn-ghost", text: "Cancel", onclick: () => { renaming = false; renderTrip("rename-btn"); } }))
    : el("div", { class: "title-row" },
        el("h1", { id: "trip-name", tabindex: "-1", "data-key": "trip-name", text: t.name }),
        el("button", { type: "button", class: "link-btn", "data-key": "rename-btn", text: "Rename", onclick: () => { renaming = true; renderTrip("rename-input"); } }));

  const dates = el("div", { class: "date-edit" },
    el("div", {}, el("label", { for: "trip-start-edit", text: "Start" }),
      el("input", { type: "date", id: "trip-start-edit", value: t.start, "data-key": "start", onchange: (e) => changeDates(e.target.value, t.end, "start") })),
    el("div", {}, el("label", { for: "trip-end-edit", text: "End" }),
      el("input", { type: "date", id: "trip-end-edit", value: t.end, "data-key": "end", onchange: (e) => changeDates(t.start, e.target.value, "end") })),
    el("div", {}, el("label", { for: "travellers", text: "Travellers" }),
      el("input", { type: "number", id: "travellers", min: "1", max: "50", value: t.travellers || 1, "data-key": "travellers",
        onchange: (e) => { t.travellers = Math.max(1, Math.min(50, Math.round(Number(e.target.value) || 1))); saveAll(); renderTrip("travellers"); } })));

  const del = confirmingDelete
    ? el("div", { class: "confirm", role: "group", "aria-label": "Confirm delete" },
        el("span", { text: "Delete this trip? This can't be undone." }),
        el("button", { type: "button", class: "btn danger", "data-key": "del-yes", text: "Delete", onclick: () => { deleteTrip(t.id); activeTrip = null; goHome(); toast("Trip deleted"); } }),
        el("button", { type: "button", class: "btn-ghost", text: "Cancel", onclick: () => { confirmingDelete = false; renderTrip("del-btn"); } }))
    : el("button", { type: "button", class: "link-btn subtle", "data-key": "del-btn", text: "Delete trip", onclick: () => { confirmingDelete = true; renderTrip("del-yes"); } });

  return el("header", { class: "trip-head" },
    banner,
    el("nav", { class: "crumbs", "aria-label": "Breadcrumb" },
      el("ol", {}, el("li", {}, el("a", { href: "#", text: "Home", onclick: (e) => { e.preventDefault(); goHome(); } })),
        el("li", { "aria-current": "page", text: t.name }))),
    title,
    el("p", { class: "trip-meta" },
      el("span", { text: `📍 ${t.place.label}` }), " · ", el("span", { text: `${fmtRange(t.start, t.end)} · ${n} day${n === 1 ? "" : "s"}` })),
    dates,
    dateError ? el("p", { class: "form-error", role: "alert", text: dateError }) : null,
    el("div", { class: "trip-actions" },
      el("button", { type: "button", class: "btn-ghost", text: `Explore ${t.place.name}`, onclick: () => explorePlace(t.place) }),
      del));
}

function changeDates(start, end, key) {
  const t = activeTrip;
  dateError = "";
  if (!start || !end) dateError = "Choose both a start and an end date.";
  else if (end < start) dateError = "The end date must be on or after the start date.";
  else if (daysBetween(start, end) + 1 > MAX_DAYS) dateError = `Trips can be up to ${MAX_DAYS} days long.`;
  if (!dateError) {
    const before = t.days.length;
    t.start = start; t.end = end;
    syncDays(t);
    saveAll();
    if (t.days.length < before) toast("Places from removed days were moved to Places to visit");
  }
  renderTrip(key);
}

function sectionNav() {
  const go = (id) => () => { const s = $(id); s.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); s.querySelector("h2").focus({ preventScroll: true }); };
  return el("nav", { class: "section-nav", "aria-label": "Trip sections" },
    ...[["Overview", "sec-overview"], ["Itinerary", "sec-itinerary"], ["Budget", "sec-budget"], ["Find places", "sec-recs"]]
      .map(([label, id]) => el("button", { type: "button", text: label, onclick: go(id) })));
}

function overviewSection(t) {
  const notes = el("textarea", { id: "trip-notes", rows: "3", "data-key": "notes", placeholder: "Flights, hotel, reservations, packing list…", value: t.notes || "",
    oninput: (e) => { t.notes = e.target.value; saveSoon(); } });
  return el("section", { id: "sec-overview", class: "plan-sec", "aria-labelledby": "h-overview" },
    el("h2", { id: "h-overview", tabindex: "-1", text: "Overview" }),
    el("label", { for: "trip-notes", class: "field-label", text: "Notes" }), notes,
    placeList(t, "saved"));
}

function itinerarySection(t) {
  return el("section", { id: "sec-itinerary", class: "plan-sec", "aria-labelledby": "h-itin" },
    el("h2", { id: "h-itin", tabindex: "-1", text: "Itinerary" }),
    ...t.days.map((_, di) => placeList(t, di)));
}

// A "Places to visit" list or one itinerary day.
function placeList(t, where) {
  const isDay = where !== "saved";
  const pids = listFor(t, where);
  const sum = totals(t, pids);
  const km = isDay ? routeKm(t, pids) : 0;
  const headingText = isDay ? `Day ${where + 1}` : "Places to visit";
  const dateText = isDay ? fmtDay(addDays(parseISO(t.start), where)) : "";

  const summary = [`${pids.length} place${pids.length === 1 ? "" : "s"}`];
  if (sum.max > 0) summary.push(`est. ${money(sum.min)}–${money(sum.max)} pp`);
  else if (pids.length && sum.unpriced === 0) summary.push("free");
  if (km > 0) summary.push(`${fmtKm(km)} between stops`);

  const head = el("div", { class: "list-head" },
    el("span", { class: "day-dot", style: `background:${isDay ? dayColor(where) : UNSCHEDULED_COLOR}`, "aria-hidden": "true", text: isDay ? String(where + 1) : "★" }),
    el("div", { class: "list-title" },
      el("h3", { tabindex: "-1", "data-key": `head:${where}` }, headingText, dateText ? el("span", { class: "day-date", text: ` · ${dateText}` }) : null),
      el("p", { class: "muted small", text: summary.join(" · ") })),
    isDay && pids.filter((p) => hasCoords(t.places[p])).length >= 3
      ? el("button", { type: "button", class: "link-btn", "data-key": `opt:${where}`, text: "Optimise route",
          onclick: () => { optimiseDay(t, where); toast(`Day ${where + 1} reordered to shorten the route`); renderTrip(`opt:${where}`); updateMap(true); } })
      : null);

  const ol = el("ol", { class: "place-list" }, ...pids.map((pid, i) => placeRow(t, where, pid, i, pids)));
  const empty = pids.length ? null : el("p", { class: "empty-list", text: isDay
    ? "Nothing planned yet. Add a place below, or move one here from Places to visit."
    : "Save places here as you browse. Use “Find places” below, or the + Add to trip button on any destination page." });

  // "Add a place" picker: places to visit and recommendations not already in this list
  const opts = [];
  if (isDay) for (const pid of t.saved) if (!pids.includes(pid)) opts.push([`s:${pid}`, `${t.places[pid].title} (from Places to visit)`]);
  const rec = recCache.get(t.id);
  (rec?.items || []).forEach((it, idx) => {
    const id = slug(it.title);
    // skip if already in this list; on days, places-to-visit entries are offered above instead
    if (!pids.includes(id) && !(isDay && t.saved.includes(id))) opts.push([`r:${idx}`, it.title]);
  });
  const pickId = `add-${where}`;
  const picker = opts.length ? el("div", { class: "add-row" },
    el("label", { for: pickId, class: "sr-only", text: `Add a place to ${headingText}` }),
    el("select", { id: pickId, "data-key": pickId, onchange: (e) => {
      const v = e.target.value;
      if (!v) return;
      if (v.startsWith("s:")) moveTo(t, "saved", v.slice(2), where);
      else addPlaceToTrip(t, rec.items[Number(v.slice(2))], where);
      renderTrip(pickId);
      updateMap(false);
    } }, el("option", { value: "", text: `+ Add a place to ${headingText}…` }), ...opts.map(([v, label]) => el("option", { value: v, text: label })))) : null;

  return el("div", { class: "place-group" + (isDay ? " day" : " saved"), style: isDay ? `--day:${dayColor(where)}` : null }, head, ol, empty, picker);
}

function placeRow(t, where, pid, i, pids) {
  const p = t.places[pid];
  const isDay = where !== "saved";
  const k = `${where}:${pid}`;
  const thumb = makeTile(p.category, ICONS[p.category] || "📍", "thumb");
  addPhoto(thumb, p.image);

  const meta = [p.category];
  if (typeof p.min === "number") meta.push(p.max === 0 ? "Free" : `${p.estimated ? "est. " : ""}${fmtPrice(p.min, p.max)}`);
  if (isDay && i > 0 && hasCoords(p) && hasCoords(t.places[pids[i - 1]])) meta.push(`${fmtKm(distanceKm(t.places[pids[i - 1]], p))} from previous stop`);

  const targets = [["saved", "Places to visit"], ...t.days.map((_, di) => [di, `Day ${di + 1} · ${fmtDay(addDays(parseISO(t.start), di))}`])];
  const move = el("select", { "data-key": `${pid}:move:${where}`, "aria-label": `Move ${p.title} to`, onchange: (e) => {
      const to = e.target.value === "saved" ? "saved" : Number(e.target.value);
      moveTo(t, where, pid, to);
      renderTrip(`${pid}:move:${to}`);
      updateMap(false);
    } }, ...targets.map(([v, label]) => el("option", { value: String(v), text: label, selected: v === where })));

  const shift = (dir) => () => {
    const list = listFor(t, where);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    saveAll();
    renderTrip(`${k}:${dir < 0 ? "up" : "down"}`);
  };
  const noteOpen = openNotes.has(k);

  return el("li", { class: "place-row" },
    el("span", { class: "pin-num", style: `background:${isDay ? dayColor(where) : UNSCHEDULED_COLOR}`, "aria-hidden": "true", text: isDay ? String(i + 1) : "★" }),
    thumb,
    el("div", { class: "place-body" },
      el("strong", {}, isDay ? el("span", { class: "sr-only", text: `Stop ${i + 1}: ` }) : null, p.title),
      el("span", { class: "muted small", text: meta.join(" · ") }),
      p.note && !noteOpen ? el("p", { class: "place-note", text: p.note }) : null,
      noteOpen ? el("div", { class: "note-edit" },
        el("label", { class: "sr-only", for: `note-${k}`, text: `Note for ${p.title}` }),
        el("textarea", { id: `note-${k}`, rows: "2", "data-key": `${k}:note-text`, value: p.note || "", placeholder: "Opening hours, tickets, who's going…",
          oninput: (e) => { p.note = e.target.value; saveSoon(); } }),
        el("button", { type: "button", class: "btn-ghost small-btn", text: "Done", onclick: () => { openNotes.delete(k); saveAll(); renderTrip(`${k}:note`); } })) : null,
      el("div", { class: "row-actions" },
        el("button", { type: "button", class: "link-btn", "data-key": `${k}:note`, text: p.note ? "Edit note" : "Add note",
          onclick: () => { openNotes.add(k); renderTrip(`${k}:note-text`); } }),
        hasCoords(p) ? el("button", { type: "button", class: "link-btn", text: "Show on map", onclick: () => showOnMap(pid, where) }) : null,
        p.url ? el("a", { href: p.url, target: "_blank", rel: "noopener noreferrer", class: "link-btn", text: "Read more", "aria-label": `Read more about ${p.title} (opens in a new tab)` }) : null)),
    el("div", { class: "row-ctl" },
      el("button", { type: "button", class: "icon-btn", "data-key": `${k}:up`, "aria-label": `Move ${p.title} up`, "aria-disabled": String(i === 0), text: "↑", onclick: shift(-1) }),
      el("button", { type: "button", class: "icon-btn", "data-key": `${k}:down`, "aria-label": `Move ${p.title} down`, "aria-disabled": String(i === pids.length - 1), text: "↓", onclick: shift(1) }),
      move,
      el("button", { type: "button", class: "icon-btn", "aria-label": `Remove ${p.title} from ${whereLabel(t, where)}`, text: "✕",
        onclick: () => { removeFrom(t, where, pid); renderTrip(`head:${where}`); updateMap(false); } })));
}

function budgetSection(t) {
  const people = t.travellers || 1;
  const planned = totals(t, t.days.flatMap((d) => d.items));
  const est = { min: planned.min * people, max: planned.max * people };
  const spent = t.expenses.reduce((a, x) => a + x.amount, 0);
  const totalMin = spent + est.min, totalMax = spent + est.max;
  const budget = t.budget;

  const byCat = EXPENSE_CATEGORIES.map((c) => [c, t.expenses.filter((x) => x.category === c).reduce((a, x) => a + x.amount, 0)]).filter(([, v]) => v > 0);

  let bar = null;
  if (budget) {
    const pct = Math.min(100, Math.round((totalMax / budget) * 100));
    const over = totalMax > budget;
    bar = el("div", { class: "budget-bar" },
      el("div", { class: "bar-track", "aria-hidden": "true" }, el("div", { class: "bar-fill" + (over ? " over" : ""), style: `width:${pct}%` })),
      el("p", { class: over ? "over-text" : "muted small", text: over
        ? `Up to ${money(totalMax - budget)} over your ${money(budget)} budget`
        : `${money(totalMax)} of ${money(budget)} budget at most · ${money(budget - totalMax)} to spare` }));
  }

  const form = el("form", { class: "expense-form", onsubmit: (e) => {
      e.preventDefault();
      const f = e.target.elements;
      const amount = Math.round(Number(f.amount.value) * 100) / 100;
      if (!f.label.value.trim() || !(amount > 0)) return;
      t.expenses.push({ id: Date.now().toString(36), label: f.label.value.trim(), amount, category: f.category.value });
      saveAll();
      renderTrip("exp-label");
    } },
    el("label", { class: "sr-only", for: "exp-label", text: "Expense" }),
    el("input", { id: "exp-label", name: "label", "data-key": "exp-label", placeholder: "Expense, e.g. Hotel", maxlength: "60", required: true }),
    el("label", { class: "sr-only", for: "exp-amount", text: "Amount in US dollars" }),
    el("input", { id: "exp-amount", name: "amount", type: "number", min: "0.01", step: "0.01", placeholder: "Amount ($)", required: true }),
    el("label", { class: "sr-only", for: "exp-cat", text: "Category" }),
    el("select", { id: "exp-cat", name: "category" }, ...EXPENSE_CATEGORIES.map((c) => el("option", { text: c }))),
    el("button", { type: "submit", class: "btn", text: "Add expense" }));

  return el("section", { id: "sec-budget", class: "plan-sec", "aria-labelledby": "h-budget" },
    el("h2", { id: "h-budget", tabindex: "-1", text: "Budget" }),
    el("div", { class: "budget-grid" },
      el("div", { class: "stat" }, el("span", { class: "muted small", text: "Expenses" }), el("strong", { text: money(spent) })),
      el("div", { class: "stat" }, el("span", { class: "muted small", text: `Planned activities (est., ${people} traveller${people === 1 ? "" : "s"})` }),
        el("strong", { text: est.max ? `${money(est.min)}–${money(est.max)}` : "$0" })),
      el("div", { class: "stat total" }, el("span", { class: "muted small", text: "Estimated total" }),
        el("strong", { text: totalMax === totalMin ? money(totalMin) : `${money(totalMin)}–${money(totalMax)}` }))),
    el("div", { class: "budget-set" },
      el("label", { for: "budget-input", text: "Trip budget (USD)" }),
      el("input", { id: "budget-input", type: "number", min: "0", step: "1", "data-key": "budget", placeholder: "Not set", value: budget ?? "",
        onchange: (e) => { const v = Math.round(Number(e.target.value)); t.budget = v > 0 ? v : null; saveAll(); renderTrip("budget"); } })),
    bar,
    byCat.length ? el("p", { class: "muted small", text: byCat.map(([c, v]) => `${c} ${money(v)}`).join(" · ") }) : null,
    form,
    t.expenses.length ? el("ul", { class: "expenses" }, ...t.expenses.map((x) => el("li", {},
      el("span", {}, el("strong", { text: x.label }), el("span", { class: "muted small", text: ` · ${x.category}` })),
      el("span", { text: money(x.amount) }),
      el("button", { type: "button", class: "icon-btn", "aria-label": `Remove expense ${x.label}`, text: "✕",
        onclick: () => { t.expenses = t.expenses.filter((y) => y.id !== x.id); saveAll(); renderTrip("exp-label"); } })))) : null,
    planned.unpriced ? el("p", { class: "muted small", text: `${planned.unpriced} planned place${planned.unpriced === 1 ? " has" : "s have"} no price estimate.` }) : null);
}

function recSection(t) {
  const rec = recCache.get(t.id) || { status: "loading", items: [] };
  const sec = el("section", { id: "sec-recs", class: "plan-sec", "aria-labelledby": "h-recs" },
    el("h2", { id: "h-recs", tabindex: "-1", text: `Find places in ${t.place.name}` }));
  if (rec.status === "loading") { sec.append(el("p", { class: "muted", text: "Loading recommendations…" })); return sec; }
  if (rec.status === "error" || !rec.items.length) {
    sec.append(el("p", { class: "muted", text: "We couldn't load recommendations right now. You can still add places from any destination page." }));
    return sec;
  }
  const targets = [["saved", "Places to visit"], ...t.days.map((_, di) => [String(di), `Day ${di + 1} · ${fmtDay(addDays(parseISO(t.start), di))}`])];
  sec.append(el("div", { class: "rec-grid" }, ...rec.items.map((it) => {
    const pid = slug(it.title);
    const inTrip = t.saved.includes(pid) || t.days.some((d) => d.items.includes(pid));
    const tile = makeTile(it.category, ICONS[it.category] || "📍", "rec-tile");
    addPhoto(tile, it.image);
    const key = `rec:${pid}`;
    return el("article", { class: "rec-card" },
      tile,
      el("div", { class: "rec-body" },
        el("span", { class: "cat", text: it.category }),
        el("h3", { text: it.title }),
        typeof it.min === "number" ? priceNode(it.min, it.max, !!it.estimated) : null,
        inTrip ? el("span", { class: "in-trip", text: "✓ In your trip" }) : null,
        el("label", { class: "sr-only", for: `sel-${key}`, text: `Add ${it.title} to` }),
        el("select", { id: `sel-${key}`, "data-key": key, onchange: (e) => {
            const v = e.target.value;
            if (!v) return;
            const where = v === "saved" ? "saved" : Number(v);
            const ok = addPlaceToTrip(t, it, where);
            toast(ok ? `Added ${it.title} to ${whereLabel(t, where)}` : `${it.title} is already in ${whereLabel(t, where)}`);
            renderTrip(key);
            updateMap(false);
          } }, el("option", { value: "", text: "+ Add to…" }), ...targets.map(([v, label]) => el("option", { value: v, text: label })))));
  })));
  return sec;
}

/* ---------- Map (Leaflet + OpenStreetMap) ---------- */
let map = null, mapLayer = null, markers = new Map(), lastFitKey = "";
let showSuggestions = true;

function ensureMap() {
  if (typeof L === "undefined") { $("map").hidden = true; $("map-fallback").hidden = false; return; }
  if (!map) {
    map = makeMap("map", [activeTrip.place.lat, activeTrip.place.lon]);
    mapLayer = L.layerGroup().addTo(map);
    const legend = L.control({ position: "topright" });
    legend.onAdd = () => {
      const box = el("div", { class: "map-legend" },
        el("span", { class: "legend-row" }, el("span", { class: "legend-dot trip", "aria-hidden": "true", text: "1" }), "In your trip"),
        el("label", { class: "legend-row" },
          el("input", { type: "checkbox", id: "toggle-suggestions", checked: showSuggestions,
            onchange: (e) => { showSuggestions = e.target.checked; updateMap(false); } }),
          el("span", { class: "legend-dot rec", "aria-hidden": "true", text: "🏛️" }), "Suggested places"));
      L.DomEvent.disableClickPropagation(box);
      L.DomEvent.disableScrollPropagation(box);
      return box;
    };
    legend.addTo(map);
  }
  map.invalidateSize(); // the container was hidden or resized since the map last measured it
}

addEventListener("resize", () => { if (map && activeTrip) map.invalidateSize(); });

function pinIcon(label, color) {
  const span = document.createElement("span");
  span.className = "map-pin";
  span.style.background = color;
  span.textContent = label;
  return L.divIcon({ className: "map-pin-wrap", html: span.outerHTML, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14] });
}

// Popup for a suggested place, with a picker to add it to the trip.
function suggestionPopup(t, it) {
  const id = `pop-add-${slug(it.title)}`;
  return el("div", { class: "pop" }, ...popupHead(it),
    el("label", { for: id, class: "sr-only", text: `Add ${it.title} to` }),
    el("select", { id, onchange: (e) => {
        const v = e.target.value;
        if (!v) return;
        const where = v === "saved" ? "saved" : Number(v);
        addPlaceToTrip(t, it, where);
        map.closePopup();
        toast(`Added ${it.title} to ${whereLabel(t, where)}`);
        renderTrip();
      } },
      el("option", { value: "", text: "+ Add to trip…" }),
      el("option", { value: "saved", text: "Places to visit" }),
      ...t.days.map((_, di) => el("option", { value: String(di), text: `Day ${di + 1} · ${fmtDay(addDays(parseISO(t.start), di))}` }))),
    it.url ? el("a", { href: it.url, target: "_blank", rel: "noopener noreferrer", text: "Read more" }) : null);
}

function updateMap(fit) {
  const t = activeTrip;
  if (!map || !t) return;
  mapLayer.clearLayers();
  markers = new Map();
  const pts = [];
  const add = (pid, label, color, sub) => {
    const p = t.places[pid];
    if (!hasCoords(p)) return null;
    const pop = el("div", { class: "pop" }, ...popupHead(p), el("span", { class: "pop-meta", text: sub }));
    const m = L.marker([p.lat, p.lon], { icon: pinIcon(label, color), keyboard: false, title: p.title, zIndexOffset: 500 }).bindPopup(pop).addTo(mapLayer);
    if (!markers.has(pid)) markers.set(pid, new Map());
    markers.get(pid).set(sub, m);
    pts.push([p.lat, p.lon]);
    return [p.lat, p.lon];
  };
  t.days.forEach((d, di) => {
    const line = d.items.map((pid, i) => add(pid, String(i + 1), dayColor(di), `Day ${di + 1}, stop ${i + 1}`)).filter(Boolean);
    if (line.length > 1) L.polyline(line, { color: dayColor(di), weight: 3, opacity: 0.75, dashArray: "6 6", interactive: false }).addTo(mapLayer);
  });
  t.saved.forEach((pid) => add(pid, "★", UNSCHEDULED_COLOR, "Places to visit"));

  // Suggested things to do nearby that aren't in the trip yet
  const recPts = [];
  const rec = recCache.get(t.id);
  if (showSuggestions && rec?.items) for (const it of rec.items) {
    if (!hasCoords(it) || t.places[slug(it.title)]) continue;
    L.marker([it.lat, it.lon], { icon: recIcon(it.category), keyboard: false, title: it.title })
      .bindPopup(() => suggestionPopup(t, it)).addTo(mapLayer);
    recPts.push([it.lat, it.lon]);
  }

  // Re-fit when asked, when switching trips, or when points first appear.
  const all = [...pts, ...recPts];
  const fitKey = `${t.id}|${all.length > 0}`;
  if (fit || fitKey !== lastFitKey) {
    if (all.length) map.fitBounds(all, { padding: [40, 40], maxZoom: 14 });
    else map.setView([t.place.lat, t.place.lon], 12);
    lastFitKey = fitKey;
  }
}

function showOnMap(pid, where) {
  const t = activeTrip;
  const set = markers.get(pid);
  if (!map || !set) return;
  const sub = where === "saved" ? "Places to visit" : `Day ${where + 1}, stop ${listFor(t, where).indexOf(pid) + 1}`;
  const m = set.get(sub) || [...set.values()][0];
  map.setView(m.getLatLng(), Math.max(map.getZoom(), 15));
  m.openPopup();
  if (matchMedia("(max-width: 900px)").matches) $("map").scrollIntoView({ block: "center" });
}
