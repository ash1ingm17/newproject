/* Wanderlist static data: curated destinations, pricing rules, photo lookups. */
const CATEGORIES = ["Sights", "Food", "Outdoors", "Culture", "Nightlife"];
const ICONS = { All: "🌍", Sights: "🏛️", Food: "🍜", Outdoors: "🌿", Culture: "🎭", Nightlife: "🌙" };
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

// Coordinates and country codes for the curated destinations.
const PLACE_INFO = {
  "Paris, France": { lat: 48.8566, lon: 2.3522, cc: "FR" },
  "Tokyo, Japan": { lat: 35.6762, lon: 139.6503, cc: "JP" },
  "New York City, USA": { lat: 40.7128, lon: -74.006, cc: "US" },
  "Rome, Italy": { lat: 41.9028, lon: 12.4964, cc: "IT" },
  "Cape Town, South Africa": { lat: -33.9249, lon: 18.4241, cc: "ZA" },
  "Bali, Indonesia": { lat: -8.4095, lon: 115.1889, cc: "ID" },
  "Sydney, Australia": { lat: -33.8688, lon: 151.2093, cc: "AU" },
  "Reykjavík, Iceland": { lat: 64.1466, lon: -21.9426, cc: "IS" },
};

// Itinerary day colours: white text on each passes WCAG AA (checked in tools/check-contrast.js).
const DAY_COLORS = ["#c2410c", "#1d4ed8", "#047857", "#7e22ce", "#be123c", "#0e7490", "#a16207"];
const UNSCHEDULED_COLOR = "#4b5563";
const EXPENSE_CATEGORIES = ["Lodging", "Food", "Transport", "Activities", "Shopping", "Other"];
