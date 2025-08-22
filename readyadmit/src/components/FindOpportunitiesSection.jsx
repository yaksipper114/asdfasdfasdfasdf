// src/components/FindOpportunitiesSection.jsx
import { useState } from "react";

/** Eventbrite + Google Places search (no OAuth) */
export default function FindOpportunitiesSection() {
  const [place, setPlace] = useState("");
  const [loading, setLoading] = useState(false);
  const [ops, setOps] = useState([]);
  const [error, setError] = useState("");

  // Toggle this to ALWAYS get demo results from the server while debugging.
  // Set to false once your server routes/keys are good.
  const FORCE_DEMO = false;

  // Resolve API base:
  // Prefer a fully-qualified VITE_API_ORIGIN; otherwise use relative URLs (Vite proxy).
  function resolveApiBase() {
    const raw = import.meta?.env?.VITE_API_ORIGIN?.trim();
    if (raw && /^https?:\/\//i.test(raw)) return raw.replace(/\/$/, "");
    return ""; // relative => let Vite proxy `/api` to your backend
  }

  async function fetchJson(endpoint) {
    const res = await fetch(endpoint);
    const ct = res.headers.get("content-type") || "";
    const isJson = ct.includes("application/json");
    const body = isJson ? await res.json().catch(() => ({})) : await res.text();
    if (!res.ok) {
      // Surface useful diagnostics in the UI and console
      const snippet = typeof body === "string" ? body.slice(0, 160) : JSON.stringify(body).slice(0, 160);
      const err = new Error(`${res.status} ${res.statusText}: ${snippet}`);
      err.status = res.status;
      err.body = body;
      throw err;
    }
    return body;
  }

  async function search() {
    const cityZip = place.trim();
    if (!cityZip) {
      setError("Please enter a city or ZIP.");
      setOps([]);
      return;
    }
    setLoading(true);
    setError("");
    setOps([]);

    const API_BASE = resolveApiBase();
    // Canonical endpoint
    const primary =
      `${API_BASE}/api/opportunities` +
      `?cityOrZip=${encodeURIComponent(cityZip)}` +
      `&radiusKm=40&kinds=club,competition,event` +
      (FORCE_DEMO ? `&_demo=1` : ``);

    // Legacy alias fallback (if your app was calling this earlier)
    const fallback =
      `${API_BASE}/api/opps/search` +
      `?q=${encodeURIComponent(cityZip)}` +
      `&radius=40` +
      (FORCE_DEMO ? `&_demo=1` : ``);

    try {
      // Try canonical route first
      // console.log("GET", primary);
      let data = await fetchJson(primary);

      // If server responded but with empty results, try the legacy alias too
      if (!data?.results || !Array.isArray(data.results) || data.results.length === 0) {
        try {
          // console.log("GET (fallback)", fallback);
          const alt = await fetchJson(fallback);
          if (alt?.results?.length) data = alt;
        } catch (e) {
          // Ignore fallback error; we'll handle empty below
          // console.warn("Fallback failed:", e);
        }
      }

      const list = Array.isArray(data?.results) ? data.results : [];
      setOps(list);
      if (list.length === 0) {
        setError("No results yet — try a broader query or increase the radius.");
      }
    } catch (e) {
      console.error("FindOpportunities search error:", e);
      setError(e.message || "Failed to fetch opportunities.");
      setOps([]);
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      search();
    }
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white shadow-sm p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-gray-900">Find New Opportunities</h2>
          <p className="text-sm text-gray-600">
            Search for clubs, volunteering, and competitions near you.
          </p>
        </div>
        <span className="text-[11px] px-2 py-1 rounded-full border border-gray-200 text-gray-600">
          Eventbrite · Google
        </span>
      </div>

      <div className="mt-3 flex gap-2">
        <input
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm"
          placeholder="City or ZIP (e.g., 27514)"
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          onClick={search}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
        >
          {loading ? "Searching…" : "Search"}
        </button>
      </div>

      {error && <div className="mt-3 text-sm text-red-600">{error}</div>}

      <div className="mt-4 space-y-3">
        {loading && (
          <div className="text-sm text-gray-500 animate-pulse">Looking around your area…</div>
        )}

        {!loading && ops.map((o) => (
          <div key={o.id || `${o.title}-${o.address}`} className="rounded-xl border border-gray-200 bg-white p-3 hover:shadow-sm transition">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <a
                  href={o.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-gray-900 hover:underline truncate block"
                  title={o.title}
                >
                  {o.title || "Untitled"}
                </a>
                <div className="text-sm text-gray-600 truncate">
                  {(o.organization || "Organizer")} {o.address ? `· ${o.address}` : ""}
                </div>
                <div className="text-xs text-gray-500 mt-1 flex flex-wrap gap-3">
                  {o.startsAt && <span>{new Date(o.startsAt).toLocaleString()}</span>}
                  {typeof o.distanceKm === "number" && <span>{o.distanceKm.toFixed(1)} km away</span>}
                  {o.cost && <span>{o.cost}</span>}
                </div>
              </div>
              <span className="shrink-0 text-[11px] px-2 py-1 rounded-full border border-blue-200 bg-blue-50 text-blue-700">
                {o.source} · {o.category}
              </span>
            </div>
          </div>
        ))}

        {!loading && !error && ops.length === 0 && (
          <div className="text-sm text-gray-500">Enter a city or ZIP to discover opportunities.</div>
        )}
      </div>
    </section>
  );
}
