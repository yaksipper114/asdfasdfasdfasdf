import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import { api, authHeader } from "../lib/api";
import {
  getApp,
  updateApp as updateAppStore,
  upsertDraft,
  removeDraft,
  readDrafts,
} from "../lib/store";

import NiceSelect from "../components/NiceSelect";


export default function ApplicationWorkspace() {
  const { id } = useParams();
  const appId = String(id);
  const navigate = useNavigate();

  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);

  const [essays, setEssays] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [score, setScore] = useState(null);

  // AI ideas (EC-matched) state
  const [ideasOpen, setIdeasOpen] = useState(false);
  const [ideasBusy, setIdeasBusy] = useState(false);
  const [ideas, setIdeas] = useState([]);
  const [ideasError, setIdeasError] = useState("");

  const saveTimer = useRef(null);

  useEffect(() => {
    if (!localStorage.getItem("token")) navigate("/signin");
  }, [navigate]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const meta = await getApp(appId);
      setApp(meta || null);

      try {
        const d = await api(`/apps/${appId}/drafts`);
        if (Array.isArray(d)) {
          setEssays(d);
          d.forEach((item) => upsertDraft(appId, item));
        } else {
          setEssays(readDrafts(appId));
        }
      } catch {
        setEssays(readDrafts(appId));
      }
      setLoading(false);
    })();
  }, [appId]);

  useEffect(() => {
    if (!activeId && essays.length) setActiveId(essays[0].id);
  }, [essays, activeId]);

  const active = useMemo(
    () => essays.find((e) => String(e.id) === String(activeId)) || null,
    [essays, activeId]
  );

  async function addEssay() {
    const draft = {
      id: Date.now(),
      title: "New Draft",
      prompt: "",
      content: "",
      updatedAt: new Date().toISOString(),
    };
    setEssays((prev) => [draft, ...prev]);
    setActiveId(draft.id);
    try {
      const created = await api(`/apps/${appId}/drafts`, { method: "POST", body: JSON.stringify(draft) });
      const finalDraft = created?.id ? { ...draft, id: created.id } : draft;
      upsertDraft(appId, finalDraft);
      setEssays((prev) => prev.map((d) => (d.id === draft.id ? finalDraft : d)));
      if (created?.id) setActiveId(created.id);
    } catch {
      upsertDraft(appId, draft);
    }
  }

  async function deleteEssay(id) {
    setEssays((prev) => prev.filter((d) => String(d.id) !== String(id)));
    if (String(activeId) === String(id)) setActiveId(null);
    try { await api(`/apps/${appId}/drafts/${id}`, { method: "DELETE" }); }
    finally { removeDraft(appId, id); }
  }

  function queueSave(id, nextObj) {
    setSaving(true);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await api(`/apps/${appId}/drafts/${id}`, { method: "PUT", body: JSON.stringify(nextObj) });
        upsertDraft(appId, nextObj);
      } catch {
        upsertDraft(appId, nextObj);
      } finally {
        setSaving(false);
      }
    }, 600);
  }

  function updateActive(patch) {
    setEssays((prev) =>
      prev.map((d) =>
        String(d.id) === String(activeId) ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d
      )
    );
    const current = essays.find((e) => String(e.id) === String(activeId));
    if (current) {
      const nextObj = { ...current, ...patch, updatedAt: new Date().toISOString() };
      queueSave(activeId, nextObj);
    }
  }

  /* ---- Loading skeletons for the Ideas modal ---- */
function IdeasSkeleton() {
  const Line = ({ w = "w-5/6" }) => (
    <div
      className={`h-3 rounded ${w}`}
      style={{
        background:
          "linear-gradient(90deg, #e5e7eb 0%, #f3f4f6 50%, #e5e7eb 100%)",
        backgroundSize: "200% 100%",
        animation: "shine 1.1s linear infinite",
      }}
    />
  );

  const Chip = ({ label, bg, text, ring }) => (
    <span
      className={[
        "inline-flex items-center justify-center px-2 py-1 rounded-md text-[11px] font-semibold uppercase tracking-wide ring-1",
        bg, text, ring,
      ].join(" ")}
    >
      {label}
    </span>
  );

  return (
    <ul className="space-y-3">
      {[0, 1, 2].map((i) => (
        <li key={i} className="p-4 pl-5 rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="grid grid-cols-[120px_1fr] gap-3 items-start">
            <Chip label="Answer" bg="bg-blue-50" text="text-blue-800" ring="ring-blue-200" />
            <Line w="w-4/6" />
          </div>
          <div className="mt-3 grid grid-cols-[120px_1fr] gap-3 items-start">
            <Chip label="EC-Tie in" bg="bg-emerald-50" text="text-emerald-800" ring="ring-emerald-200" />
            <Line />
          </div>
          <div className="mt-3 grid grid-cols-[120px_1fr] gap-3 items-start">
            <Chip label="School fit" bg="bg-violet-50" text="text-violet-800" ring="ring-violet-200" />
            <Line w="w-3/5" />
          </div>
          <div className="mt-4 flex justify-end">
            <div
              className="h-8 w-16 rounded-xl ring-1 ring-gray-200"
              style={{ backgroundColor: "#f3f4f6" }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* one-off keyframes for the progress bar + shimmer */
function IdeasLoadingStyles() {
  return (
    <style>{`
      @keyframes slide {
        0%   { transform: translateX(-100%); }
        50%  { transform: translateX(30%); }
        100% { transform: translateX(200%); }
      }
      @keyframes shine {
        0%   { background-position: -200% 0; }
        100% { background-position: 200% 0; }
      }
    `}</style>
  );
}


  async function scoreEssay() {
  if (!active) return;
  setScore({ loading: true });
  try {
    const res = await api("/ai/review-supplemental", {
      method: "POST",
      body: JSON.stringify({
        prompt: active.prompt || "",
        text: active.content || "",
        college: app?.college || ""
      })
    });
    setScore({
      loading: false,
      score: typeof res?.score === "number" ? res.score : 6.0,
      strengths: Array.isArray(res?.strengths) ? res.strengths : [],
      suggestions: Array.isArray(res?.suggestions) ? res.suggestions : [],
      breakdown: res?.breakdown || null,
      rationale: typeof res?.rationale === "string" ? res.rationale : "",
      flags: res?.flags || null, // 👈 NEW
    });
  } catch (e) {
    console.error("review-supplemental error:", e);
    setScore({
      loading: false,
      score: 6.0,
      strengths: [
        "Directly answers the prompt",
        "Readable, consistent voice",
        "Some personal motivation is present",
        "Structure is easy to follow"
      ],
      suggestions: [
        "Replace general claims with 2–3 specific outcomes",
        "Quantify scope (who/what/how much) to show impact",
        "Name next steps or campus ties to show fit",
        "Add reflection on what changed in you",
        "Cut filler; start closer to the action"
      ],
      breakdown: { Impact: 6, Specificity: 5.5, Reflection: 6, Fit: 5.5, Voice: 6.5 },
      rationale: "Readable and on-prompt, but too general; clearer metrics and fit would lift it.",
      flags: null,
    });
  }
}




  async function updateMeta(patch) {
    const next = { ...(app || {}), ...patch };
    setApp(next);
    await updateAppStore(appId, patch);
  }

  /** Open modal and fetch "Ideas that match your ECs" from OpenAI via backend */
  /** Open modal and fetch "Ideas that match your ECs" from OpenAI via backend */
async function openECMatchedIdeas() {
  if (!active) return;
  setIdeasOpen(true);
  setIdeasBusy(true);
  setIdeas([]);
  setIdeasError("");

  // Normalize helper
  const norm = (e = {}) => ({
    role: (e.role || e.title || "").trim(),
    org: (e.org || e.organization || e.name || "").trim(),
    impact: (e.impact || "").trim(),
    hours: (e.hours || e.time || "").trim(),
    dates: (e.dates || "").trim(),
    location: (e.location || "").trim(),
  });

  try {
    // --- 1) Load ECs from server (if any) ---
    let serverECs = [];
try {
  const r = await fetch("/api/ecs");
  if (r.ok) {
    const arr = await r.json().catch(() => []);
    if (Array.isArray(arr)) serverECs = arr;
  }
} catch {}

// --- 2) Local ECs (support both keys) ---
let localECs = [];
try {
  const a = JSON.parse(localStorage.getItem("ecs:list") || "[]");
  const b = JSON.parse(localStorage.getItem("ecs") || "[]");
  localECs = [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])];
} catch {}

// --- 3) Normalize with wider synonyms ---
const norm = (e = {}) => ({
  role: (e.role || e.title || e.position || "").toString().trim(),
  org: (e.org || e.organization || e.name || e.company || "").toString().trim(),
  impact: (e.impact || e.description || e.notes || "").toString().trim(),
  hours: (e.hours || e.time || e.commitment || "").toString().trim(),
  dates: (e.dates || e.when || "").toString().trim(),
  location: (e.location || e.where || "").toString().trim(),
});
const merged = [...serverECs, ...localECs].map(norm);

// --- 4) De-dupe and cap ---
const mergedMap = new Map();
merged.forEach((e) => {
  const k = `${e.role.toLowerCase()}|${e.org.toLowerCase()}`;
  if (e.role || e.org) if (!mergedMap.has(k)) mergedMap.set(k, e);
});
const ecs = Array.from(mergedMap.values()).slice(0, 12);

    // --- 4) Call your AI route (matches server/index.js we set up) ---
    const res = await api("/ai/prompt-ideas", {
      method: "POST",
      body: JSON.stringify({
        prompt: active?.prompt || "",
        college: app?.college || "",
        essays: essays.map((d) => ({ title: d.title || "", prompt: d.prompt || "" })),
        ecs, // merged ECs
      }),
    });

    const list = Array.isArray(res?.ideas) ? res.ideas.filter(Boolean) : [];
    if (list.length === 0) {
      setIdeasError("No ideas returned. Try adjusting your prompt or ECs.");
      setIdeas([]);
    } else {
      // show top 3 as you wanted
      setIdeas(list.slice(0, 3));
    }
  } catch (e) {
    console.error("openECMatchedIdeas error:", e);
    setIdeasError("Could not fetch ideas right now.");
    setIdeas([]);
  } finally {
    setIdeasBusy(false);
  }
}


  if (loading) {
    return (
      <AppLayout active="apps">
        <div className="p-6 text-sm text-gray-600">Loading application…</div>
      </AppLayout>
    );
  }
  if (!app) {
    return (
      <AppLayout active="apps">
        <div className="p-6">
          <div className="text-lg font-semibold">Application not found</div>
          <p className="text-sm text-gray-600 mt-1">
            The requested application does not exist.{" "}
            <Link className="text-blue-600 hover:underline" to="/applications">
              Back to Applications
            </Link>
          </p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout active="apps">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-xs text-gray-500">College</div>
          <div className="text-xl font-semibold text-blue-700">{app.college || "Untitled"}</div>
        </div>
        <Link to="/applications" className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm hover:bg-gray-50">
          ← Back to Applications
        </Link>
      </div>

      <div className="grid grid-cols-12 gap-4">
        {/* Sidebar */}
        <aside className="col-span-12 md:col-span-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Essays</h2>
              <button onClick={addEssay} className="px-2 py-1.5 rounded-lg bg-blue-600 text-white text-xs hover:bg-blue-700">
                + New
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {essays.length === 0 && <div className="text-sm text-gray-500">No drafts yet.</div>}
              {essays.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setActiveId(d.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-sm transition ${
                    String(activeId) === String(d.id)
                      ? "bg-blue-50 border-blue-200 text-blue-800"
                      : "bg-white border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="font-medium truncate">{d.title || "Untitled"}</div>
                  <div className="text-[11px] text-gray-500 truncate">
                    {d.prompt ? `Prompt: ${d.prompt}` : "No prompt"}
                  </div>
                </button>
              ))}
            </div>

            {/* Meta controls */}
            <div className="mt-4 border-t pt-3">
              <label className="text-xs text-gray-600">Status</label>
              <NiceSelect
  className="w-full mt-1"
  value={String(app?.status || "drafting")}
  onChange={(v) => updateMeta({ status: v })}
  options={[
    { value: "drafting",  label: "Drafting" },
    { value: "submitted", label: "Submitted" },
  ]}
/>


              <label className="text-xs text-gray-600 mt-3 block">Deadline</label>
              <input
                type="date"
                className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm mt-1"
                value={app?.deadline || ""}
                onChange={(e) => updateMeta({ deadline: e.target.value })}
              />
            </div>
          </div>
        </aside>

        {/* Editor */}
        <main className="col-span-12 md:col-span-9">
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
            <EditorHeader saving={saving} onScore={scoreEssay} score={score} />
            {active ? (
              <div className="p-4 grid lg:grid-cols-3 gap-4">
                {/* Left controls */}
                <div className="lg:col-span-1 space-y-3">
                  <div>
                    <label className="text-xs text-gray-600">Title</label>
                    <input
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
                      value={active.title || ""}
                      onChange={(e) => updateActive({ title: e.target.value })}
                    />
                  </div>
                  <div>
  <div className="flex items-center justify-between">
    <label className="text-xs text-gray-600">Prompt</label>
  </div>
  <textarea
    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm h-28"
    placeholder="Paste the exact prompt here…"
    value={active.prompt || ""}
    onChange={(e) => updateActive({ prompt: e.target.value })}
  />
</div>

{/* Pretty glossy AI ideas button */}
<div className="mt-3">
  <PrettyAIButton
    loading={ideasBusy}
    onClick={openECMatchedIdeas}
    className="w-full justify-center"
  />
</div>

<button
  onClick={() => active && deleteEssay(active.id)}
  className="mt-3 w-full px-3 py-2 rounded-lg border border-red-200 text-sm text-red-600 hover:bg-red-50"
>
  Delete Draft
</button>

                </div>

                {/* Right editor */}
                <div className="lg:col-span-2">
                  <RichTextarea
                    value={active.content || ""}
                    onChange={(v) => updateActive({ content: v })}
                  />
                  <div className="mt-2 text-xs text-gray-500">
                    {active.updatedAt ? `Last edit: ${new Date(active.updatedAt).toLocaleString()}` : "—"}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-sm text-gray-600">Select or create a draft to begin.</div>
            )}
          </div>

          {/* Score card */}
          
          {/* Supplemental Review */}
{/* Supplemental Review (Suggestions first) */}

{score && !score.loading && (
  <div className="mt-4 rounded-2xl border border-blue-100 bg-white shadow-sm overflow-hidden">
    {/* Header */}
    <div className="p-4 border-b border-blue-100 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-base font-semibold">
          {(score.score ?? 6.0).toFixed(1)}
        </span>
        <div className="text-sm">
          <div className="font-semibold text-gray-900">Admissions-Style Score</div>
          <div className="text-gray-600">Impact · Specificity · Reflection · Fit · Voice (tough calibration)</div>
        </div>
      </div>
      <span className="text-[11px] px-2 py-1 rounded-full border border-blue-200 bg-blue-50 text-blue-700">
        🎓 AO Review
      </span>
    </div>

    {/* 🚩 Heuristic banner */}
    <div className="px-4">
      <FlagBanner flags={score.flags} />
    </div>

    {/* Optional rationale + breakdown */}
    {(score.rationale || score.breakdown) && (
      <div className="px-4 pt-4">
        {score.rationale && (
          <div className="mb-3 text-sm text-gray-700">
            <span className="font-semibold text-gray-900">Rationale: </span>
            {score.rationale}
          </div>
        )}
        {score.breakdown && (
          <div className="mb-2 grid sm:grid-cols-5 gap-2">
            {Object.entries(score.breakdown).map(([k, v]) => (
              <div key={k} className="rounded-lg border border-gray-200 p-2">
                <div className="text-[11px] text-gray-600">{k}</div>
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-gray-900">{Number(v).toFixed(1)}</div>
                  <div className="flex-1 ml-2 h-1.5 bg-gray-100 rounded">
                    <div
                      className="h-1.5 rounded bg-blue-500"
                      style={{ width: `${Math.min(100, Math.max(0, (Number(v) / 10) * 100))}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )}

    {/* Body: Suggestions first */}
    <div className="p-4 grid md:grid-cols-2 gap-4">
      {/* Suggestions */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
        <div className="font-semibold text-amber-900">Suggestions</div>
        <ul className="mt-2 list-disc pl-5 text-sm text-amber-900 space-y-1">
          {(score.suggestions?.length ? score.suggestions : []).slice(0, 8).map((s, i) => (
            <li key={`sug-${i}`}>{s}</li>
          ))}
        </ul>
      </div>

      {/* What You’re Doing Well */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
        <div className="font-semibold text-emerald-900">What You’re Doing Well</div>
        <ul className="mt-2 list-disc pl-5 text-sm text-emerald-900 space-y-1">
          {(score.strengths?.length ? score.strengths : []).slice(0, 8).map((s, i) => (
            <li key={`str-${i}`}>{s}</li>
          ))}
        </ul>
      </div>
    </div>
  </div>
)}




        </main>
      </div>

      {/* Ideas modal (EC-matched) */}
      {ideasOpen && (
  <div className="fixed inset-0 z-50">
    {/* Backdrop: don't allow closing while busy */}
    <div
      className={`absolute inset-0 ${ideasBusy ? "cursor-default" : "cursor-pointer"} bg-black/30`}
      onClick={() => { if (!ideasBusy) setIdeasOpen(false); }}
    />

    <div className="absolute inset-0 flex items-center justify-center p-4">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white border border-gray-200 shadow-xl">
        <IdeasLoadingStyles />

        {/* top indeterminate progress bar */}
        {ideasBusy && (
          <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden">
            <div
              className="h-full w-1/3 rounded-r bg-gradient-to-r from-blue-400 via-indigo-500 to-blue-400"
              style={{ animation: "slide 1.2s ease-in-out infinite" }}
            />
          </div>
        )}

        {/* Header */}

 <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
   <div className="min-w-0">
     <h3 className="text-lg font-semibold">Ideas that match your ECs</h3>
     {active?.prompt ? (
       <div className="mt-1 text-[12px] text-gray-600">
         <span className="mr-2 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-blue-800">
           Using prompt
         </span>
         <span className="truncate inline-block align-middle max-w-[44ch]" title={active.prompt}>
           “{active.prompt}”
         </span>
       </div>
     ) : null}
   </div>
          <button
            onClick={() => setIdeasOpen(false)}
            disabled={ideasBusy}
            className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {ideasBusy ? (
              <span className="inline-flex items-center text-blue-700">
                Brainstorming idea
                <AIDots />
              </span>
            ) : (
              "Close"
            )}
          </button>
        </div>

        {/* Body */}
        <div className="p-5">
          {ideasBusy ? (
            <IdeasSkeleton />
          ) : ideasError ? (
            <div className="text-sm text-red-600">{ideasError}</div>
          ) : ideas.length === 0 ? (
            <div className="text-sm text-gray-600">No ideas right now.</div>
          ) : (
            <ul className="space-y-3">
              {ideas.map((idea, i) => (
                <IdeaCard
                  key={i}
                  idea={idea}
                  onUse={(text) => {
                    updateActive({ content: text });
                    setIdeasOpen(false);
                  }}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {!ideasBusy && (
          <div className="px-5 pb-5">
            <button
              onClick={openECMatchedIdeas}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
            >
              Refresh ideas
            </button>
          </div>
        )}
      </div>
    </div>
  </div>
)}

    </AppLayout>
  );
}



function EditorHeader({ saving, onScore, score }) {
  return (
    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full" style={{ background: saving ? "#f59e0b" : "#22c55e" }} />
        <div className="text-sm text-gray-700">{saving ? "Saving…" : "Saved"}</div>
      </div>

      <PrettyAIButton
        size="sm"
        loading={!!score?.loading}
        onClick={onScore}
        label="Score (AI)"
        loadingLabel="Scoring"
      />
    </div>
  );
}



function FlagBanner({ flags }) {
  if (!flags) return null;
  const { heuristicOverride, heuristicCap, reason } = flags;

  let tone = "blue";
  let text = "";
  if (heuristicOverride) {
    tone = "red";
    text = `This draft looks non-responsive (${reason}). Scores are limited until it directly addresses the prompt with specifics.`;
  } else if (heuristicCap) {
    tone = heuristicCap <= 3 ? "red" : "amber";
    const cap = typeof heuristicCap === "number" ? heuristicCap.toFixed(1) : String(heuristicCap);
    text = `Limited scoring (${reason}). Current score cap: ${cap}. Add concrete details and explicit prompt alignment to lift the cap.`;
  }

  const styles = {
    red:   "border-red-200 bg-red-50 text-red-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    blue:  "border-blue-200 bg-blue-50 text-blue-900",
  }[tone];

  return (
    <div className={`mt-3 rounded-xl border px-3 py-2 text-sm ${styles}`}>
      <div className="flex items-start gap-2">
        <svg viewBox="0 0 24 24" className="w-4 h-4 mt-0.5" fill="currentColor" aria-hidden="true">
          <path d="M10.29 3.86a2 2 0 0 1 3.42 0l7.14 12.36A2 2 0 0 1 19.14 20H4.86a2 2 0 0 1-1.71-3.78l7.14-12.36zM12 9a1 1 0 0 0-1 1v3.25a1 1 0 1 0 2 0V10a1 1 0 0 0-1-1zm0 8a1.25 1.25 0 1 0 0-2.5A1.25 1.25 0 0 0 12 17z"/>
        </svg>
        <div className="min-w-0">{text}</div>
      </div>
    </div>
  );
}


function RichTextarea({ value, onChange }) {
  const [loc, setLoc] = useState(0);
  useEffect(() => { setLoc((value || "").split(/\n/).length); }, [value]);
  return (
    <div className="rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-3 py-2 text-xs text-gray-500 bg-gray-50 flex items-center justify-between">
        <span>Essay Editor</span>
        <span>{loc} lines</span>
      </div>
      <textarea
        className="w-full min-h-[360px] px-4 py-3 text-sm outline-none"
        placeholder="Write your essay here. Use concrete examples, show impact, and reflect on growth…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}








function SparklesIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M11.4 2.1a.9.9 0 0 1 1.2 0l1.7 1.6c.2.2.5.3.8.4l2.3.3a.9.9 0 0 1 .5 1.6l-1.7 1.6a1.6 1.6 0 0 0-.4.8l-.4 2.3a.9.9 0 0 1-1.6.5l-1.6-1.7a1.6 1.6 0 0 0-.8-.4l-2.3-.4a.9.9 0 0 1-.5-1.6l1.6-1.7c.2-.2.3-.5.4-.8l.3-2.3zM5.6 12.5a.7.7 0 0 1 .9 0l1.2 1.2c.1.1.3.2.5.2l1.6.2a.7.7 0 0 1 .4 1.2l-1.2 1.2c-.1.1-.2.3-.2.5l-.2 1.6a.7.7 0 0 1-1.2.4l-1.2-1.2a.7.7 0 0 0-.5-.2l-1.6-.2a.7.7 0 0 1-.4-1.2l1.2-1.2c.1-.1.2-.3.2-.5l.2-1.6a.7.7 0 0 1 .5-.6z" />
    </svg>
  );
}

function AIDots() {
  // 3 bouncing dots with staggered delays
  const Dot = ({ delay = "0ms" }) => (
    <span
      className="inline-block w-1.5 h-1.5 rounded-full bg-white/90 animate-bounce"
      style={{ animationDelay: delay }}
    />
  );
  return (
    <span className="inline-flex items-center gap-1 ml-2">
      <Dot delay="0ms" />
      <Dot delay="150ms" />
      <Dot delay="300ms" />
    </span>
  );
}

export function PrettyAIButton({
  loading,
  onClick,
  className = "",
  label = "Ideas based on your ECs",
  loadingLabel = "Thinking",
  size = "md", // "sm" | "md"
}) {
  const sizing =
    size === "sm"
      ? "px-3 py-1 text-[13px] rounded-lg"
      : "px-4 py-1.5 text-sm rounded-xl";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      aria-busy={loading ? "true" : "false"}
      className={[
        "group relative inline-flex items-center gap-2",
        sizing,
        "font-medium text-white shadow-lg",
        "bg-gradient-to-tr from-blue-500 via-blue-600 to-indigo-600",
        "border border-white/20 ring-1 ring-black/10 backdrop-blur-sm",
        "transition-all duration-200 ease-out",
        "hover:scale-[1.03] hover:shadow-[0_8px_20px_-4px_rgba(37,99,235,0.55)]",
        "active:scale-[0.97]",
        "disabled:opacity-60 disabled:cursor-not-allowed",
        className,
      ].join(" ")}
    >
      <span className="relative inline-flex items-center">
        <SparklesIcon className={size === "sm" ? "w-3.5 h-3.5 drop-shadow-sm" : "w-4 h-4 drop-shadow-sm"} />
        <span className="ml-1 drop-shadow-sm">
          {loading ? loadingLabel : label}
        </span>
        {loading ? <AIDots /> : null}
      </span>
      <span className="absolute inset-0 rounded-inherit bg-gradient-to-tr from-white/20 via-white/5 to-transparent opacity-40 group-hover:opacity-60 transition-opacity" />
      <span className="absolute inset-0 rounded-inherit ring-1 ring-white/20 pointer-events-none" />
    </button>
  );
}


/** Normalize an idea string into { answer, ec, fit }.
 *  Handles:
 *   • "Answer — ...\nEC tie-in — ...\nCampus fit — ..."
 *   • "Answer: ...\nEC-Tie in: ...\nSchool fit: ..."
 *   • "Something • Impact: ... • Fit: ..."
 *   • Fallback: whole string as Answer
 */
function normalizeIdea(raw) {
  const s = String(raw || "").trim();
  let answer = "", ec = "", fit = "";

  // Line-based formats: "Answer — ...", "EC tie-in: ...", "Campus fit: ..."
  const lines = s.split(/\n+/).map(l => l.trim()).filter(Boolean);
  if (lines.length) {
    for (const line of lines) {
      let m;
      if ((m = line.match(/^(answer)\s*(?:[:—–-])\s*(.+)$/iu))) { answer = m[2].trim(); continue; }
      if ((m = line.match(/^(ec[ _-]?tie[ _-]?in)\s*(?:[:—–-])\s*(.+)$/iu))) { ec = m[2].trim(); continue; }
      if ((m = line.match(/^((?:campus|school)\s*fit|fit)\s*(?:[:—–-])\s*(.+)$/iu))) { fit = (m[2] || "").trim(); continue; }
    }
    if (answer || ec || fit) return { answer, ec, fit };
  }

  // Bullet format: "Answer • Impact: ... • Fit: ..."
  if (s.includes("•")) {
    const parts = s.split("•").map(p => p.trim()).filter(Boolean);
    // First segment is the answer (may or may not be prefixed with "Answer")
    answer = parts[0].replace(/^answer\s*(?:[:—–-])\s*/iu, "").trim();
    const impactPart = parts.find(p => /^impact\s*:/iu.test(p));
    const fitPart = parts.find(p => /^(?:school|campus)?\s*fit\s*:/iu.test(p)) || parts.find(p => /^fit\s*:/iu.test(p));
    ec = impactPart ? impactPart.replace(/^impact\s*:\s*/iu, "").trim() : "";
    fit = fitPart ? fitPart.replace(/^(?:school|campus)?\s*fit\s*:\s*/iu, "").trim() : "";
    return { answer, ec, fit };
  }

  // Single-line dash hints
  let m;
  if ((m = s.match(/answer\s*(?:[:—–-])\s*([^\n]+)/iu))) answer = m[1].trim();
  if ((m = s.match(/ec\s*[- _]?tie\s*[- _]?in\s*(?:[:—–-])\s*([^\n]+)/iu))) ec = m[1].trim();
  if ((m = s.match(/((?:campus|school)\s*fit|fit)\s*(?:[:—–-])\s*([^\n]+)/iu))) fit = (m[2] || "").trim();
  if (answer || ec || fit) return { answer, ec, fit };

  // Fallback
  return { answer: s, ec: "", fit: "" };
}


function IdeaRow({ label, text, tone = "blue" }) {
  if (!text) return null;

  const tones = {
    blue:   { bg: "bg-blue-50",   text: "text-blue-800",   ring: "ring-blue-200" },
    emerald:{ bg: "bg-emerald-50",text: "text-emerald-800",ring: "ring-emerald-200" },
    violet: { bg: "bg-violet-50", text: "text-violet-800", ring: "ring-violet-200" },
  }[tone];

  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 items-start">
      <span
        className={[
          "inline-flex items-center justify-center",
          "px-2 py-1 rounded-md text-[11px] font-semibold uppercase tracking-wide",
          "ring-1", tones.bg, tones.text, tones.ring,
        ].join(" ")}
      >
        {label}
      </span>
      <p className="text-sm leading-5 text-gray-800 whitespace-normal break-words">
        {text}
      </p>
    </div>
  );
}

function IdeaCard({ idea, onUse }) {
  const { answer, ec, fit } = normalizeIdea(idea);
  const standardized =
    `Answer: ${answer}` +
    (ec ? `\nEC-Tie in: ${ec}` : "") +
    (fit ? `\nSchool fit: ${fit}` : "");

  return (
    <li
      
      tabIndex={0}
  onKeyDown={(e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") onUse(standardized);
    if (e.key === "Enter" || e.key === " ") onUse(standardized); // basic activation
  }}
  className="relative overflow-hidden p-4 pl-5 rounded-2xl border bg-white shadow-sm border-gray-200 transition-all duration-150 ease-out hover:shadow-[0_12px_28px_-12px_rgba(37,99,235,0.35)] hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-300"

      
      >
      {/* subtle left accent */}
      <span className="pointer-events-none absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-blue-500 to-indigo-500" />

      <div className="space-y-3">
        <IdeaRow label="Answer"     text={answer} tone="blue" />
        <IdeaRow label="EC-Tie in"  text={ec}     tone="emerald" />
        <IdeaRow label="School fit" text={fit}    tone="violet" />
      </div>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={() => onUse(standardized)}
          className={[
            "inline-flex items-center gap-2",
            "px-3 py-1.5 rounded-xl text-sm font-medium",
            "text-white bg-gradient-to-tr from-blue-500 via-blue-600 to-indigo-600",
            "border border-white/20 ring-1 ring-black/10",
            "transition-transform duration-150 ease-out",
            "hover:scale-[1.02] active:scale-[0.98]",
          ].join(" ")}
        >
          Use
        </button>
      </div>
    </li>
  );
}

