// src/pages/ECsPage.jsx
import { useEffect, useMemo, useState } from "react";
import AppLayout from "../components/AppLayout";
import { api, authHeader } from "../lib/api";

/* ------------------------------- EC Subnav ------------------------------- */
function ECSubnav({ activeTab, onTab }) {
  const tabs = [
    { key: "my-ecs", label: "My ECs" },
    { key: "opps", label: "Find Opportunities" },
  ];
  return (
    <div className="mb-4 flex gap-2">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onTab(t.key)}
          className={`px-3 py-1.5 rounded-lg text-sm border transition ${
            activeTab === t.key
              ? "bg-blue-50 border-blue-200 text-blue-700"
              : "border-gray-200 hover:bg-gray-50"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------ Pretty AI UI helpers ------------------------ */
function SparklesIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M11.4 2.1a.9.9 0 0 1 1.2 0l1.7 1.6c.2.2.5.3.8.4l2.3.3a.9.9 0 0 1 .5 1.6l-1.7 1.6a1.6 1.6 0 0 0-.4.8l-.4 2.3a.9.9 0 0 1-1.6.5l-1.6-1.7a1.6 1.6 0 0 0-.8-.4l-2.3-.4a.9.9 0 0 1-.5-1.6l1.6-1.7c.2-.2.3-.5.4-.8l.3-2.3zM5.6 12.5a.7.7 0 0 1 .9 0l1.2 1.2c.1.1.3.2.5.2l1.6.2a.7.7 0 0 1 .4 1.2l-1.2 1.2c-.1.1-.2.3-.2.5l-.2 1.6a.7.7 0 0 1-1.2.4l-1.2-1.2a.7.7 0 0 0-.5-.2l-1.6-.2a.7.7 0 0 1-.4-1.2l1.2-1.2c.1-.1.2-.3.2-.5l.2-1.6a.7.7 0 0 1 .5-.6z" />
    </svg>
  );
}
function AIDots() {
  const Dot = ({ d = "0ms" }) => (
    <span
      className="inline-block w-1.5 h-1.5 rounded-full bg-white/90 animate-bounce"
      style={{ animationDelay: d }}
    />
  );
  return (
    <span className="inline-flex items-center gap-1 ml-1">
      <Dot d="0ms" />
      <Dot d="120ms" />
      <Dot d="240ms" />
    </span>
  );
}
function PrettyAIButton({ loading, onClick, className = "", children = "SmartFrame™" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className={[
        "group relative inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-sm font-medium",
        "text-white shadow-lg bg-gradient-to-tr from-blue-500 via-blue-600 to-indigo-600",
        "border border-white/20 ring-1 ring-black/10 backdrop-blur-sm",
        "transition-all duration-200 ease-out hover:scale-[1.03] active:scale-[0.97]",
        "hover:shadow-[0_8px_20px_-4px_rgba(37,99,235,0.55)] disabled:opacity-60",
        className,
      ].join(" ")}
    >
      <SparklesIcon className="w-4 h-4 drop-shadow-sm" />
      <span className="drop-shadow-sm">{loading ? "Thinking" : children}</span>
      {loading ? <AIDots /> : null}
      <span className="absolute inset-0 rounded-xl bg-gradient-to-tr from-white/20 via-white/5 to-transparent opacity-40 group-hover:opacity-60 transition-opacity" />
      <span className="absolute inset-0 rounded-xl ring-1 ring-white/20 pointer-events-none" />
    </button>
  );
}

/* --------------------------------- Page --------------------------------- */
export default function ECsPage() {
  const [activeTab, setActiveTab] = useState("my-ecs");

  return (
    <AppLayout active="ecs">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent">
            Extracurriculars
          </h1>
          <p className="text-sm text-gray-600">Build standout activities and discover opportunities.</p>
        </div>
      </div>

      {/* Sub-nav */}
      <ECSubnav activeTab={activeTab} onTab={setActiveTab} />

      {/* Tabs */}
      {activeTab === "my-ecs" ? <MyECs /> : <OpportunitiesPanel />}
    </AppLayout>
  );
}

/* =============================== My ECs ================================= */
function MyECs() {
  const KEY = "ecs:list";
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "[]");
    } catch {
      return [];
    }
  });

  const [title, setTitle] = useState("");
  const [org, setOrg] = useState("");
  const [impact, setImpact] = useState("");
  const [time, setTime] = useState(""); // hours/week, weeks/year
  const [editing, setEditing] = useState(null);

  // SmartFrame modal state
  const [sfOpen, setSfOpen] = useState(false);
  const [sfBusy, setSfBusy] = useState(false);
  const [sfErr, setSfErr] = useState("");
  const [sfIdeas, setSfIdeas] = useState([]);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  function resetForm() {
    setTitle("");
    setOrg("");
    setImpact("");
    setTime("");
    setEditing(null);
  }

  function addOrUpdate() {
    const payload = {
      id: editing?.id || Date.now(),
      title: title.trim(),
      organization: org.trim(),
      impact: impact.trim(),
      time: time.trim(),
      updatedAt: new Date().toISOString(),
    };
    if (!payload.title) return;

    if (editing) {
      setItems((prev) => prev.map((x) => (x.id === editing.id ? payload : x)));
    } else {
      setItems((prev) => [payload, ...prev]);
    }
    setEditing(null);
  }

  function edit(it) {
    setEditing(it);
    setTitle(it.title || "");
    setOrg(it.organization || "");
    setImpact(it.impact || "");
    setTime(it.time || "");
  }

  function del(id) {
    setItems((prev) => prev.filter((x) => x.id !== id));
    if (editing?.id === id) resetForm();
  }

  // Fetch concise suggestions (≤150 chars each); suggestive only (no overwrite)
  async function openSmartFrame() {
    setSfOpen(true);
    setSfBusy(true);
    setSfErr("");
    setSfIdeas([]);
    try {
      const res = await api("/ai/smart-frame", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          organization: org.trim(),
          impact: impact.trim(),
          time: time.trim(),
          n: 5,
        }),
      });
      const ideas = Array.isArray(res?.suggestions) ? res.suggestions.slice(0, 6) : [];
      setSfIdeas(ideas);
    } catch (e) {
      console.error("SmartFrame fetch:", e);
      setSfErr("Couldn’t fetch suggestions right now.");
    } finally {
      setSfBusy(false);
    }
  }

  // Insert/Replace handlers (user-controlled)
  function appendImpact(s) {
    const trimmed = s.length > 150 ? s.slice(0, 150) : s;
    const next = impact ? `${impact}\n${trimmed}` : trimmed;
    setImpact(next);
    setSfOpen(false);
  }
  function replaceImpact(s) {
    const trimmed = s.length > 150 ? s.slice(0, 150) : s;
    setImpact(trimmed);
    setSfOpen(false);
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Left: Create / Edit */}
      <div className="lg:col-span-1">
        <div className="rounded-2xl border border-gray-200 bg-white/70 backdrop-blur p-4 shadow-sm">
          <h2 className="font-semibold text-gray-900">{editing ? "Edit Activity" : "Add Activity"}</h2>

          <div className="mt-3 space-y-3">
            <div>
              <label className="text-xs text-gray-600">Title</label>
              <input
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="e.g., Robotics Club Captain"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs text-gray-600">Organization</label>
              <input
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="School / Nonprofit / Company"
                value={org}
                onChange={(e) => setOrg(e.target.value)}
              />
            </div>

            <div>
              <div className="flex items-center justify-between -mt-1">
                <label className="text-xs text-gray-600">Impact (how you’ll frame it)</label>
                <PrettyAIButton loading={sfBusy} onClick={openSmartFrame} className="-mt-.5">
                  SmartFrame™
                </PrettyAIButton>
              </div>
              <textarea
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm h-28"
                placeholder="Quantify outcomes, show initiative, leadership, scope, and reflection…"
                value={impact}
                onChange={(e) => setImpact(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs text-gray-600">Time Commitment</label>
              <input
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                placeholder="e.g., 6 hrs/week, 30 weeks/year"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={addOrUpdate}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
              >
                {editing ? "Save" : "Add"}
              </button>
              {editing && (
                <button
                  onClick={resetForm}
                  className="px-4 py-2 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right: List */}
      <div className="lg:col-span-2">
        <div className="rounded-2xl border border-gray-200 bg-white/70 backdrop-blur p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">My Activities</h2>
            <div className="text-xs text-gray-500">{items.length} total</div>
          </div>

          <div className="mt-3 grid md:grid-cols-2 gap-3">
            {items.length === 0 && (
              <div className="col-span-full rounded-xl border border-dashed border-gray-300 p-8 text-sm text-gray-600 text-center">
                Start by adding an activity on the left.
              </div>
            )}

            {items.map((it) => (
              <div
                key={it.id}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-gray-900 truncate">{it.title}</div>
                    <div className="text-xs text-gray-500 truncate">{it.organization}</div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditing(it);
                        setTitle(it.title || "");
                        setOrg(it.organization || "");
                        setImpact(it.impact || "");
                        setTime(it.time || "");
                      }}
                      className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => del(it.id)}
                      className="px-3 py-1.5 rounded-lg border border-red-200 text-sm text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {it.impact && (
                  <p className="mt-3 text-sm text-gray-800 whitespace-pre-line">{it.impact}</p>
                )}
                {it.time && <div className="mt-2 text-xs text-gray-600">⏱ {it.time}</div>}
                <div className="mt-2 text-[11px] text-gray-500">
                  {it.updatedAt ? new Date(it.updatedAt).toLocaleString() : "—"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SmartFrame Modal */}
      {sfOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30" onClick={() => setSfOpen(false)} />
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl rounded-2xl bg-white border border-gray-200 shadow-xl">
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-lg font-semibold">SmartFrame™ Suggestions</h3>
                <div className="flex items-center gap-2">
                  {!sfBusy && (
                    <button
                      onClick={openSmartFrame}
                      className="text-xs px-2 py-1 rounded border border-gray-200 hover:bg-gray-50"
                    >
                      Refresh
                    </button>
                  )}
                  <button
                    onClick={() => setSfOpen(false)}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm"
                  >
                    Close
                  </button>
                </div>
              </div>
              <div className="p-5">
                {sfBusy && (
                  <div className="text-sm text-gray-600 flex items-center">
                    <span className="inline-block w-2 h-2 rounded-full bg-blue-500 animate-pulse mr-2" />
                    Thinking…
                  </div>
                )}
                {!sfBusy && sfErr && <div className="text-sm text-red-600">{sfErr}</div>}
                {!sfBusy && !sfErr && sfIdeas.length === 0 && (
                  <div className="text-sm text-gray-600">No suggestions right now.</div>
                )}
                {!sfBusy && sfIdeas.length > 0 && (
                  <ul className="space-y-3">
                    {sfIdeas.map((s, i) => (
                      <li
                        key={i}
                        className="p-3 rounded-xl border border-gray-200 bg-white transition transform hover:scale-[1.015] hover:border-blue-200 hover:bg-blue-50/60"
                      >
                        <div className="text-sm text-gray-800">{s}</div>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            className="text-xs px-2 py-1 rounded border border-gray-200 hover:bg-gray-50"
                            onClick={() => appendImpact(s)}
                          >
                            Insert
                          </button>
                          <button
                            className="text-xs px-2 py-1 rounded border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                            onClick={() => replaceImpact(s)}
                          >
                            Replace current
                          </button>
                          <span className="ml-auto text-[11px] text-gray-500">{s.length}/150</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================== Find Opportunities ========================== */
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
function useSavedOpps() {
  const KEY = "saved:opportunities";
  const [saved, setSaved] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "[]");
    } catch {
      return [];
    }
  });
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(saved));
  }, [saved]);
  return { saved, setSaved };
}

function OpportunitiesPanel() {
  const { pos } = useGeo();
  const { saved, setSaved } = useSavedOpps();

  const [q, setQ] = useState("volunteer");
  const [radius, setRadius] = useState(25);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [err, setErr] = useState(null);

  async function search() {
    setLoading(true);
    setErr(null);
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

  useEffect(() => {
    search(); // auto search on mount / when geo comes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos]);

  const visible = useMemo(() => {
    return [...items].sort((a, b) => {
      const ta = a.start ? new Date(a.start).getTime() : Infinity;
      const tb = b.start ? new Date(b.start).getTime() : Infinity;
      if (ta !== tb) return ta - tb;
      return (a.source || "").localeCompare(b.source || "");
    });
  }, [items]);

  function toggleSave(item) {
    const exists = saved.find((s) => s.id === item.id);
    if (exists) setSaved(saved.filter((s) => s.id !== item.id));
    else setSaved([{ ...item, savedAt: new Date().toISOString() }, ...saved]);
  }

  function removeSaved(id) {
    setSaved(saved.filter((s) => s.id !== id));
  }

  function formatDT(s) {
    try {
      return new Date(s).toLocaleString();
    } catch {
      return s;
    }
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="rounded-2xl border border-gray-200 bg-white/70 backdrop-blur p-4 shadow-sm">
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
          <div className="mt-3 text-xs text-gray-500">Tip: allow location access for more relevant results.</div>
        )}
      </div>

      {/* Results */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {err && (
          <div className="col-span-full p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-700">
            {err}
          </div>
        )}

        {visible.length === 0 && !loading && !err && (
          <div className="col-span-full rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-600">
            No results yet — try a broader query or increase the radius.
          </div>
        )}

        {visible.map((it) => (
          <div
            key={it.id}
            className="group rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md transition"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-gray-900 truncate">{it.title || "Untitled"}</div>
                <div className="text-xs text-gray-500 truncate">
                  {it.venue || (it.lat && it.lng ? `${it.lat.toFixed(4)}, ${it.lng.toFixed(4)}` : "")}
                </div>
              </div>
              <span
                className={`text-[10px] px-2 py-1 rounded-full border ${
                  it.source === "eventbrite"
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : it.source === "google"
                    ? "border-sky-200 bg-sky-50 text-sky-700"
                    : "border-gray-200 bg-gray-50 text-gray-700"
                }`}
              >
                {it.source === "eventbrite" ? "Eventbrite" : it.source === "google" ? "Google" : "Demo"}
              </span>
            </div>

            {(it.start || it.end) && (
              <div className="mt-2 text-xs text-gray-600">
                {it.start && <span>Starts: {formatDT(it.start)} </span>}
                {it.end && <span>· Ends: {formatDT(it.end)}</span>}
              </div>
            )}

            {it.description && <p className="mt-2 text-sm text-gray-700 line-clamp-4">{it.description}</p>}

            <div className="mt-3 flex items-center justify-between">
              <div className="text-xs text-gray-500">{it.price ? it.price : ""}</div>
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

            <div className="h-1 rounded-b-2xl bg-gradient-to-r from-blue-600/20 to-blue-400/20 opacity-0 group-hover:opacity-100 transition" />
          </div>
        ))}
      </div>

      {/* Saved strip */}
      {saved.length > 0 && (
        <div className="mt-6">
          <h3 className="text-lg font-semibold text-gray-900">Saved</h3>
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
                    onClick={() => removeSaved(it.id)}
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
    </div>
  );
}
