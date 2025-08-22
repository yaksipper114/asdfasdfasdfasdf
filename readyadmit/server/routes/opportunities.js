import express from "express";
import axios from "axios";

const router = express.Router();

const {
  EVENTBRITE_TOKEN,
  GOOGLE_PLACES_KEY
} = process.env;

// ---- helpers ----
const toRad = (d) => (d * Math.PI) / 180;
const haversineKm = (a, b) => {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s1));
};

// ZIP → lat/lng via Zippopotam.us; City via Nominatim
async function geocodeCityOrZip(cityOrZip) {
  if (!cityOrZip) return null;
  const s = String(cityOrZip).trim();

  if (/^\d{5}$/.test(s)) {
    try {
      const { data } = await axios.get(`https://api.zippopotam.us/us/${s}`, { timeout: 8000 });
      const p = data.places?.[0];
      if (p) return { lat: Number(p.latitude), lng: Number(p.longitude) };
    } catch {}
  }

  try {
    const { data } = await axios.get("https://nominatim.openstreetmap.org/search", {
      params: { q: s, format: "json", limit: 1 },
      headers: { "User-Agent": "ReadyAdmit/1.0" },
      timeout: 8000
    });
    if (Array.isArray(data) && data[0]) {
      return { lat: Number(data[0].lat), lng: Number(data[0].lon) };
    }
  } catch {}

  return null;
}

const shape = (o) => ({
  id: o.id,
  source: o.source,             // 'eventbrite' | 'places'
  title: o.title,
  description: o.description,
  url: o.url,
  organization: o.organization,
  address: o.address,
  lat: o.lat, lng: o.lng,
  startsAt: o.startsAt, endsAt: o.endsAt,
  tags: o.tags || [],
  category: o.category,         // 'club'|'competition'|'event'
  cost: o.cost
});

// Eventbrite
async function fetchEventbrite({ loc, radiusKm, q }) {
  if (!EVENTBRITE_TOKEN) return [];
  try {
    const { data } = await axios.get("https://www.eventbriteapi.com/v3/events/search/", {
      headers: { Authorization: `Bearer ${EVENTBRITE_TOKEN}` },
      params: {
        "location.latitude": loc.lat,
        "location.longitude": loc.lng,
        "location.within": `${radiusKm}km`,
        q,
        expand: "venue,category,subcategory,organizer",
        sort_by: "date"
      },
      timeout: 12000
    });

    return (data.events || []).map((e) =>
      shape({
        id: `eventbrite:${e.id}`,
        source: "eventbrite",
        title: e?.name?.text,
        description: e?.description?.text,
        url: e?.url,
        organization: e?.organizer?.name,
        address: e?.venue?.address?.localized_address_display,
        lat: e?.venue?.address?.latitude ? Number(e.venue.address.latitude) : undefined,
        lng: e?.venue?.address?.longitude ? Number(e.venue.address.longitude) : undefined,
        startsAt: e?.start?.utc,
        endsAt: e?.end?.utc,
        tags: [e?.category?.name, e?.subcategory?.name].filter(Boolean),
        category: (e?.category?.name || "").toLowerCase().includes("competition") ? "competition" : "event",
        cost: e?.is_free ? "free" : "paid"
      })
    );
  } catch {
    return [];
  }
}

// Google Places (clubs)
async function fetchPlacesClubs({ loc, radiusKm, q }) {
  if (!GOOGLE_PLACES_KEY) return [];
  try {
    const keywords = q?.trim()
      ? q
      : "student club OR robotics club OR debate club OR coding club";
    const { data } = await axios.get(
      "https://maps.googleapis.com/maps/api/place/textsearch/json",
      {
        params: {
          query: keywords,
          location: `${loc.lat},${loc.lng}`,
          radius: Math.round(radiusKm * 1000),
          type: "point_of_interest",
          key: GOOGLE_PLACES_KEY
        },
        timeout: 12000
      }
    );

    return (data.results || []).map((p) =>
      shape({
        id: `places:${p.place_id}`,
        source: "places",
        title: p.name,
        url: `https://maps.google.com/?q=place_id:${p.place_id}`,
        address: p.formatted_address,
        lat: p.geometry?.location?.lat,
        lng: p.geometry?.location?.lng,
        tags: p.types,
        category: "club"
      })
    );
  } catch {
    return [];
  }
}

// Main search (mounted at /api/opps, client calls /api/opps/search)
router.get("/search", async (req, res) => {
  try {
    const {
      lat, lng,
      cityOrZip = "",
      radiusKm = "40",
      q = "",
      kinds = "club,competition,event"
    } = req.query;

    let loc = (lat && lng)
      ? { lat: Number(lat), lng: Number(lng) }
      : await geocodeCityOrZip(cityOrZip);

    if (!loc) return res.status(400).json({ error: "Provide lat&lng or a valid City/ZIP." });

    const radius = Math.max(1, Number(radiusKm) || 40);
    const want = new Set(String(kinds).split(",").map(s => s.trim().toLowerCase()));

    const tasks = [];
    if (want.has("event") || want.has("competition"))
      tasks.push(fetchEventbrite({ loc, radiusKm: radius, q }));
    if (want.has("club"))
      tasks.push(fetchPlacesClubs({ loc, radiusKm: radius, q }));

    const results = (await Promise.all(tasks)).flat();

    const withDist = results.map(r => {
      const d = (r.lat && r.lng) ? haversineKm(loc, { lat: r.lat, lng: r.lng }) : undefined;
      return { ...r, distanceKm: typeof d === "number" ? Number(d.toFixed(2)) : undefined };
    }).filter(r => r.distanceKm == null || r.distanceKm <= radius);

    withDist.sort((a, b) => {
      const da = a.startsAt ? Date.parse(a.startsAt) : Infinity;
      const db = b.startsAt ? Date.parse(b.startsAt) : Infinity;
      if (da !== db) return da - db;
      return (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9);
    });

    res.json({ results: withDist, center: loc });
  } catch (e) {
    console.error("[opps/search]", e);
    res.status(500).json({ error: "Search failed." });
  }
});

export default router;
