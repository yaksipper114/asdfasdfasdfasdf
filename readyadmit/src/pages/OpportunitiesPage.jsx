import { useEffect, useMemo, useState } from "react";
import AppLayout from "../components/AppLayout";
import { authHeader } from "../lib/api";

<ECSubnav activeTab="opps" />


// Shared tabs component (quick inline)
function ECSubnav({ activeTab }) {
  const tabs = [
    { key: "my-ecs", label: "My ECs", href: "/ecs" },
    { key: "opps", label: "Find Opportunities", href: "/ecs/opportunities" },
  ];
  return (
    <div className="mb-3 flex gap-2">
      {tabs.map(t => (
        <a
          key={t.key}
          href={t.href}
          className={`px-3 py-1.5 rounded-lg text-sm border ${
            activeTab === t.key
              ? "bg-blue-50 border-blue-200 text-blue-700"
              : "border-gray-200 hover:bg-gray-50"
          }`}
        >
          {t.label}
        </a>
      ))}
    </div>
  );
}


function useGeo() {
  const [pos, setPos] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => setError(e.message),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);
  return { pos, error };
}

function useSaved() {
  const key = "saved:opportunities";
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key) || "[]"); }
    catch { return []; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(saved)); }, [saved]);
  return { saved, setSaved };
}

export default function OpportunitiesPage() {
  const { pos } = useGeo();
  const { saved, setSaved } = useSaved();

  const [q, setQ] = useState("volunteer");
  const [radius, setRadius] = useState(25);
  const [startDate, setStartDate] = useState(""); // optional for Eventbrite
  const [endDate, setEndDate] = useState("");

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [err, setErr] = useState(null);

  async function search() {
    setLoading(true); setErr(null);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (Number(radius)) params.set("radius", String(radius));
    if (pos?.lat && pos?.lng) {
      params.set("lat", String(pos.lat));
      params.set("lng", String(pos.lng));
    }
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);

    try {
      const r = await fetch(`/api/opps/search?${params.toString()}`, {
        headers: { ...authHeader() },
      });
      const data = await r.json();
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (e) {
      console.error(e);
      setErr("Failed to fetch opportunities.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { search(); /* auto-run on mount / when geo arrives */ }, [pos]); // eslint-disable-line

  function toggleSave(item) {
    const exists = saved.find((s) => s.id === item.id);
    if (exists) setSaved(saved.filter((s) => s.id !== item.id));
    else setSaved([{ ...item, savedAt: new Date().toISOString() }, ...saved]);
  }

  const visible = useMemo(() => {
    // simple sort: date first, then source
    return [...items].sort((a, b) => {
      const ta = a.start ? new Date(a.start).getTime() : Infinity;
      const tb = b.start ? new Date(b.start).getTime() : Infinity;
      if (ta !== tb) return ta - tb;
      return (a.source || "").localeCompare(b.source || "");
    });
  }, [items]);

  return (
    <AppLayout active="ecs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent">
            Find Opportunities
          </h1>
          <p className="text-sm text-gray-600">
            Real events and places from Eventbrite + Google near you.
          </p>
        </div>
        <a
          href="/ecs"
          className="px-3 py-2 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
        >
          ← Back to ECs
        </a>
      </div>

      {/* Controls */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <label className="text-xs text-gray-600">Search</label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder='e.g., "volunteer", "internship", "math camp"'
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600">Radius (miles)</label>
            <input
              type="number"
              min={1}
              max={50}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value || 25))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600">Start (optional)</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600">End (optional)</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={search}
              className="w-full px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
            >
              {loading ? "Searching…" : "Search"}
            </button>
          </div>
        </div>

        {!pos && (
          <div className="mt-3 text-xs text-gray-500">
            Tip: allow location access for more relevant results.
          </div>
        )}
      </div>

      {/* Results */}
      <div className="mt-4 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {err && (
          <div className="col-span-full p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-700">
            {err}
          </div>
        )}

        {visible.length === 0 && !loading && !err && (
          <div className="col-span-full p-8 rounded-2xl border border-dashed border-gray-300 text-center">
            <div className="font-semibold text-gray-800">No results</div>
            <div className="text-sm text-gray-600">Try a broader query or increase the radius.</div>
          </div>
        )}

        {visible.map((it) => (
          <div
            key={it.id}
            className="group rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-md transition"
          >
            <div className="p-4">
              {/* Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-gray-900 truncate">
                    {it.title || "Untitled"}
                  </div>
                  <div className="text-xs text-gray-500 truncate">
                    {it.venue || (it.lat && it.lng ? `${it.lat.toFixed(4)}, ${it.lng.toFixed(4)}` : "")}
                  </div>
                </div>
                <span
                  className={`text-[10px] px-2 py-1 rounded-full border ${
                    it.source === "eventbrite"
                      ? "border-amber-200 bg-amber-50 text-amber-700"
                      : "border-sky-200 bg-sky-50 text-sky-700"
                  }`}
                >
                  {it.source === "eventbrite" ? "Eventbrite" : "Google"}
                </span>
              </div>

              {/* Dates */}
              {(it.start || it.end) && (
                <div className="mt-2 text-xs text-gray-600">
                  {it.start && <span>Starts: {formatDT(it.start)} </span>}
                  {it.end && <span>· Ends: {formatDT(it.end)}</span>}
                </div>
              )}

              {/* Description */}
              {it.description && (
                <p className="mt-2 text-sm text-gray-700 line-clamp-4">{it.description}</p>
              )}

              {/* Actions */}
              <div className="mt-3 flex items-center justify-between">
                <div className="text-xs text-gray-500">
                  {it.price ? it.price : ""}
                </div>
                <div className="flex gap-2">
                  <a
                    href={it.url || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
                  >
                    View
                  </a>
                  <button
                    onClick={() => toggleSave(it)}
                    className={`px-3 py-1.5 rounded-lg text-sm border ${
                      saved.find((s) => s.id === it.id)
                        ? "bg-green-600 text-white border-green-600 hover:bg-green-700"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    {saved.find((s) => s.id === it.id) ? "Saved" : "Save"}
                  </button>
                </div>
              </div>
            </div>
            <div className="h-1 rounded-b-2xl bg-gradient-to-r from-blue-600/20 to-blue-400/20 opacity-0 group-hover:opacity-100 transition" />
          </div>
        ))}
      </div>

      {/* Saved strip */}
      {saved.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900">Saved</h2>
          <div className="mt-3 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {saved.map((it) => (
              <div key={`saved_${it.id}`} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="font-semibold text-gray-900 truncate">{it.title}</div>
                <div className="text-xs text-gray-500 truncate">{it.venue}</div>
                <div className="mt-2 flex items-center justify-between">
                  <a
                    href={it.url || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
                  >
                    View
                  </a>
                  <button
                    onClick={() => setSaved(saved.filter((s) => s.id !== it.id))}
                    className="px-3 py-1.5 rounded-lg border border-red-200 text-sm text-red-600 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppLayout>
  );
}

function formatDT(s) {
  try {
    const d = new Date(s);
    return d.toLocaleString();
  } catch {
    return s;
  }
}
