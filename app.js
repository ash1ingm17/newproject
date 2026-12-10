const CATEGORIES = ["Sights", "Food", "Outdoors", "Culture", "Nightlife"];

const DESTINATIONS = {
  "Paris, France": {
    blurb: "The city of light: world-class art, cafés and riverside walks.",
    things: [
      ["Sights", "Eiffel Tower at sunset", "Book a summit ticket ahead, or picnic on the Champ de Mars."],
      ["Culture", "The Louvre", "Go on a late-opening evening to dodge the crowds."],
      ["Food", "Le Marais food crawl", "Falafel, pastries and cheese shops in one walkable neighbourhood."],
      ["Outdoors", "Seine river cruise", "A relaxed way to see the main landmarks from the water."],
      ["Nightlife", "Jazz in Saint-Germain", "Small, atmospheric clubs with live music most nights."],
    ],
  },
  "Tokyo, Japan": {
    blurb: "Neon-lit streets next to quiet shrines, with incredible food everywhere.",
    things: [
      ["Culture", "Senso-ji Temple", "Tokyo's oldest temple, in Asakusa. Visit early morning."],
      ["Food", "Tsukiji Outer Market", "Fresh sushi, tamagoyaki and street snacks for breakfast."],
      ["Sights", "Shibuya Crossing & Sky", "Watch the famous scramble from above at sunset."],
      ["Outdoors", "Shinjuku Gyoen", "Huge garden, spectacular during cherry blossom and autumn leaves."],
      ["Nightlife", "Golden Gai", "Tiny bars seating a handful of people each."],
    ],
  },
  "New York City, USA": {
    blurb: "Endless neighbourhoods, museums, theatre and pizza slices.",
    things: [
      ["Outdoors", "Central Park", "Rent a bike or rowboat, and walk up to Bethesda Terrace."],
      ["Culture", "The Met", "Pick two or three wings rather than trying to see it all."],
      ["Sights", "Brooklyn Bridge walk", "Start in Brooklyn for the skyline views."],
      ["Food", "Slice and bagel tour", "Try a classic slice, then a fresh bagel with lox."],
      ["Nightlife", "Broadway show", "Same-day TKTS booth discounts are worth a look."],
    ],
  },
  "Rome, Italy": {
    blurb: "Ancient ruins, baroque piazzas and pasta worth travelling for.",
    things: [
      ["Sights", "Colosseum & Roman Forum", "Buy a combined ticket and arrive at opening."],
      ["Culture", "Vatican Museums", "Sistine Chapel is the finale. Book skip-the-line."],
      ["Food", "Trastevere dinner", "Cacio e pepe and carbonara in a lively old quarter."],
      ["Sights", "Trevi Fountain at night", "Far fewer people after 10pm."],
      ["Outdoors", "Villa Borghese", "Rolling gardens and a lake close to the centre."],
    ],
  },
  "Cape Town, South Africa": {
    blurb: "Mountains meeting ocean, with wine country on the doorstep.",
    things: [
      ["Outdoors", "Table Mountain", "Hike up or take the cable car. Check wind and cloud first."],
      ["Outdoors", "Boulders Beach penguins", "Walk among African penguins at Simon's Town."],
      ["Food", "Stellenbosch wine tasting", "Beautiful estates only a 45-minute drive away."],
      ["Culture", "Robben Island", "Guided tour of Mandela's former prison. Book early."],
      ["Sights", "Chapman's Peak Drive", "One of the world's great coastal drives."],
    ],
  },
  "Bali, Indonesia": {
    blurb: "Rice terraces, temples, surf and wellness retreats.",
    things: [
      ["Outdoors", "Tegallalang rice terraces", "Go early for soft light and fewer visitors."],
      ["Culture", "Uluwatu Temple kecak dance", "Cliff-top temple with a sunset fire dance."],
      ["Outdoors", "Surf lesson in Canggu", "Beginner-friendly waves and plenty of schools."],
      ["Food", "Warung meal in Ubud", "Try nasi campur or babi guling at a local eatery."],
      ["Nightlife", "Beach clubs in Seminyak", "Sunset drinks with a DJ on the sand."],
    ],
  },
  "Sydney, Australia": {
    blurb: "Harbour life, beaches and laid-back cafés.",
    things: [
      ["Sights", "Opera House & Harbour Bridge", "Take a ferry for the best photos."],
      ["Outdoors", "Bondi to Coogee coastal walk", "Around 6 km of clifftop views and ocean pools."],
      ["Food", "Fish market lunch", "Fresh oysters and seafood platters at Sydney Fish Market."],
      ["Culture", "Art Gallery of NSW", "Free general entry, with great Indigenous art."],
      ["Nightlife", "The Rocks pubs", "Historic pubs with harbour views."],
    ],
  },
  "Reykjavík, Iceland": {
    blurb: "Gateway to glaciers, geysers and the northern lights.",
    things: [
      ["Outdoors", "Golden Circle", "Þingvellir, Geysir and Gullfoss in a single day trip."],
      ["Outdoors", "Northern lights tour", "Best September to March. Pick a clear night."],
      ["Sights", "Hallgrímskirkja tower", "Panoramic views over the colourful rooftops."],
      ["Food", "Hot dog at Bæjarins Beztu", "A Reykjavík institution. Order 'one with everything'."],
      ["Outdoors", "Blue Lagoon or Sky Lagoon", "Geothermal soak. Book in advance."],
    ],
  },
};

const STORAGE_KEY = "wanderlist-user-tips";
const $ = (id) => document.getElementById(id);
let current = null;
let activeFilter = "All";

const loadTips = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
};
const saveTips = (t) => localStorage.setItem(STORAGE_KEY, JSON.stringify(t));

function init() {
  const sel = $("location");
  sel.innerHTML = '<option value="">Select a destination…</option>' +
    Object.keys(DESTINATIONS).map((d) => `<option>${d}</option>`).join("");
  sel.addEventListener("change", () => select(sel.value));

  $("tip-category").innerHTML = CATEGORIES.map((c) => `<option>${c}</option>`).join("");
  $("tip-form").addEventListener("submit", addTip);
}

function select(name) {
  current = name || null;
  activeFilter = "All";
  $("destination").hidden = !current;
  $("empty").hidden = !!current;
  if (!current) return;
  $("dest-name").textContent = current;
  $("dest-blurb").textContent = DESTINATIONS[current].blurb;
  render();
}

function render() {
  $("filters").innerHTML = ["All", ...CATEGORIES].map((c) =>
    `<button type="button" data-cat="${c}" aria-pressed="${c === activeFilter}">${c}</button>`).join("");
  $("filters").querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => { activeFilter = b.dataset.cat; render(); }));

  const curated = DESTINATIONS[current].things.map(([category, title, desc]) => ({ category, title, desc }));
  const user = (loadTips()[current] || []).map((t) => ({ ...t, user: true }));
  const items = [...curated, ...user].filter((i) => activeFilter === "All" || i.category === activeFilter);

  const grid = $("results");
  grid.replaceChildren();
  if (!items.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "Nothing here yet. Add the first recommendation below!";
    grid.append(p);
    return;
  }
  for (const i of items) {
    const card = document.createElement("article");
    card.className = "card";
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = i.category;
    card.append(tag);
    if (i.user) {
      const u = document.createElement("span");
      u.className = "tag user";
      u.textContent = "Community tip";
      card.append(u);
    }
    const h = document.createElement("h3");
    h.textContent = i.title;
    const p = document.createElement("p");
    p.textContent = i.desc;
    card.append(h, p);
    grid.append(card);
  }
}

function addTip(e) {
  e.preventDefault();
  if (!current) return;
  const tips = loadTips();
  (tips[current] ||= []).push({
    category: $("tip-category").value,
    title: $("tip-title").value.trim(),
    desc: $("tip-desc").value.trim(),
  });
  saveTips(tips);
  e.target.reset();
  activeFilter = "All";
  render();
}

init();
