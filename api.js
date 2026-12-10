/* Wanderlist data sources. Both are free, need no API key and allow browser (CORS) requests:
   - Open-Meteo geocoding: place search
   - Wikipedia API: nearby attractions, photos and coordinates */

async function geocode(query, count = 8) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=${count}&language=en&format=json&name=` + encodeURIComponent(query);
  const res = await fetch(url);
  if (!res.ok) throw new Error("Location search failed");
  return (await res.json()).results || [];
}

const wikiUrl = (params) =>
  "https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ action: "query", format: "json", origin: "*", formatversion: "2", ...params });

// Top attractions near a place, ranked by Wikipedia page views, with estimated prices.
async function fetchAttractions(place) {
  const res = await fetch(wikiUrl({
    generator: "geosearch", ggscoord: `${place.lat}|${place.lon}`,
    ggsradius: "10000", ggslimit: "50", ggsnamespace: "0",
    prop: "description|pageviews|info|pageimages|coordinates", inprop: "url", pvipdays: "30",
    piprop: "thumbnail", pithumbsize: "600", colimit: "max",
  }));
  if (!res.ok) throw new Error("Could not load recommendations");
  const pages = (await res.json()).query?.pages || [];
  const mult = costMultiplier(place.cc);

  return pages
    .map((p) => ({ p, description: p.description || "", views: Object.values(p.pageviews || {}).reduce((a, b) => a + (b || 0), 0) }))
    .filter(({ p, description }) => description && !EXCLUDE.test(description) && !/^list of/i.test(p.title))
    .sort((a, b) => b.views - a.views)
    .slice(0, 16)
    .map(({ p, description }, idx) => {
      const { category, base } = classify(p.title, description);
      const [min, max] = estimate(base, mult);
      return {
        category, title: p.title, desc: description.charAt(0).toUpperCase() + description.slice(1) + ".",
        min, max, estimated: true, url: p.fullurl, image: p.thumbnail?.source,
        lat: p.coordinates?.[0]?.lat, lon: p.coordinates?.[0]?.lon, top: idx < 3,
      };
    });
}

// Photo and coordinates for each requested article title: Map(title -> { image, lat, lon }).
// Failures resolve to an empty map: photos and pins are optional extras.
async function fetchPageInfo(titles) {
  const out = new Map();
  const unique = [...new Set(titles.filter(Boolean))];
  for (let i = 0; i < unique.length; i += 50) {
    const chunk = unique.slice(i, i + 50);
    try {
      const res = await fetch(wikiUrl({
        redirects: "1", prop: "pageimages|coordinates", piprop: "thumbnail", pithumbsize: "600",
        colimit: "max", titles: chunk.join("|"),
      }));
      if (!res.ok) continue;
      const q = (await res.json()).query || {};
      const byTitle = new Map((q.pages || []).map((p) => [p.title, {
        image: p.thumbnail?.source, lat: p.coordinates?.[0]?.lat, lon: p.coordinates?.[0]?.lon,
      }]));
      const alias = new Map();
      for (const r of [...(q.normalized || []), ...(q.redirects || [])]) alias.set(r.from, r.to);
      for (const t of chunk) {
        let k = t;
        for (let n = 0; n < 3 && alias.has(k); n++) k = alias.get(k);
        if (byTitle.has(k)) out.set(t, byTitle.get(k));
      }
    } catch { /* optional */ }
  }
  return out;
}
