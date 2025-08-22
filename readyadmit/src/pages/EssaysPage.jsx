// client/src/pages/EssaysPage.jsx
import { useEffect, useMemo, useRef, useState } from "react";
import AppLayout from "../components/AppLayout";
import { api, authHeader } from "../lib/api";
import "../styles/essay-highlights.css";
import { SparklesIcon } from "@heroicons/react/24/solid";
import { PrettyAIButton } from "./ApplicationWorkspace";
import NiceSelect from "../components/NiceSelect";

/* ------------------------------ helpers ------------------------------ */

function splitSentences(txt = "") {
  const parts = String(txt)
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-Z0-9“"(\[])/);
  return parts.filter(Boolean);
}

function gaugeColor(score) {
  if (score >= 90) return "#16a34a";
  if (score >= 75) return "#22c55e";
  if (score >= 50) return "#f59e0b";
  return "#dc2626";
}

// escape for regex
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Map each sentence string to a [start,end) range in the exact baseText
// Matches literal words, but is whitespace-flexible (treats any run of whitespace as \s+).
function mapSentencesToRanges(baseText, sentenceList) {
  const ranges = [];
  let searchFrom = 0;

  for (const s of sentenceList) {
    if (!s) {
      ranges.push(null);
      continue;
    }
    // Build a regex that tolerates whitespace differences
    const pattern = new RegExp(esc(s).replace(/\s+/g, "\\s+"), "gm");
    pattern.lastIndex = searchFrom;

    let m = pattern.exec(baseText);
    if (!m) {
      // fallback: search from start; then pick the first match AFTER the last range end if possible
      pattern.lastIndex = 0;
      let candidate = null;
      let match;
      while ((match = pattern.exec(baseText)) !== null) {
        if (match.index >= searchFrom) {
          candidate = match;
          break;
        }
        if (!candidate) candidate = match; // keep earliest as ultimate fallback
      }
      m = candidate;
    }

    if (m) {
      const start = m.index;
      const end = start + m[0].length;
      ranges.push({ start, end });
      searchFrom = end; // advance so order is preserved
    } else {
      // Couldn’t locate—push null; caller will handle gracefully
      ranges.push(null);
    }
  }
  return ranges;
}

/* ------------------------------ page ------------------------------ */

export default function EssaysPage() {
  const [prompt, setPrompt] = useState("");
  const [essay, setEssay] = useState("");

  const [apps, setApps] = useState([]);
  const [appDrafts, setAppDrafts] = useState([]);

  // 🔵 save target: {type:'commonapp'} or {type:'supp', appId, draftId}
  const [target, setTarget] = useState({ type: "commonapp" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const saveTimer = useRef(null);
  const lastLoadedRef = useRef(null);

  const [scoring, setScoring] = useState({
    loading: false,
    score: null,
    aspects: null,
    rationale: "",
    liked: [],
    needs: [],
  });

  const [detect, setDetect] = useState({ loading: false, result: null, error: "" });

  // Freeze what the model scored so indexes stay stable
  const [scoredSentences, setScoredSentences] = useState([]);
  const [lastScoredText, setLastScoredText] = useState("");

  // initial data: apps/drafts
  useEffect(() => {
    (async () => {
      try {
        const list = await api("/apps");
        setApps(Array.isArray(list) ? list : []);
        const bundles = [];
        for (const a of Array.isArray(list) ? list : []) {
          const drafts = await api(`/apps/${a.id}/drafts`);
          bundles.push({
            appId: a.id,
            college: a.college,
            drafts: (drafts || []).map((d) => ({ id: d.id, title: d.title, prompt: d.prompt })),
          });
        }
        setAppDrafts(bundles);
      } catch {
        setApps([]);
        setAppDrafts([]);
      }
    })();
  }, []);

  // load content for the current save target
  async function loadForTarget(t) {
    lastLoadedRef.current = JSON.stringify(t);
    try {
      setSaveError("");

      if (t.type === "commonapp") {
        // GET saved Common App essay
        const res = await api("/common-essay"); // GET
        const p =
          res?.prompt ||
          "Common App Personal Essay: Share an essay on any topic of your choice. You can use one that you've already written, one that responds to a different prompt, or one of your own design.";
        if (lastLoadedRef.current === JSON.stringify(t)) {
          setPrompt(p || "");
          setEssay(res?.content || "");
        }
        return;
      }

      if (t.type === "supp" && t.appId && t.draftId) {
        const res = await api(`/apps/${t.appId}/drafts/${t.draftId}`); // GET full draft
        if (lastLoadedRef.current === JSON.stringify(t)) {
          setPrompt(res?.prompt || "");
          setEssay(res?.content || "");
        }
      }
    } catch {
      setSaveError("Could not load current essay.");
    }
  }

  // first load (Common App)
  useEffect(() => {
    loadForTarget({ type: "commonapp" });
  }, []);

  // autosave queue
  function queueSave(nextPrompt, nextEssay) {
    // if no valid target (e.g., supplemental not fully selected), skip
    if (!target || (target.type === "supp" && (!target.appId || !target.draftId))) return;
    setSaving(true);
    setSaveError("");

    const body = { prompt: nextPrompt, content: nextEssay };

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        if (target.type === "commonapp") {
          await api("/common-essay", { method: "PUT", body: JSON.stringify(body) });
        } else {
          await api(`/apps/${target.appId}/drafts/${target.draftId}`, {
            method: "PUT",
            body: JSON.stringify(body),
          });
        }
      } catch {
        setSaveError("Autosave failed.");
      } finally {
        setSaving(false);
      }
    }, 600);
  }

  // wire prompt/essay changes to autosave
  const onPromptChange = (p) => {
    setPrompt(p);
    queueSave(p, essay);
  };
  const onEssayChange = (e) => {
    setEssay(e);
    queueSave(prompt, e);
  };

  const liveSentences = useMemo(() => splitSentences(essay), [essay]);

  // Sets from GPT output
  const likedIdx = useMemo(
    () => new Set(scoring.liked.map((x) => (x?.index || 0) - 1).filter((i) => i >= 0)),
    [scoring]
  );
  const needsIdx = useMemo(
    () => new Set(scoring.needs.map((x) => (x?.index || 0) - 1).filter((i) => i >= 0)),
    [scoring]
  );
  const tipMap = useMemo(() => {
    const m = new Map();
    scoring.liked.forEach((x) => Number.isFinite(x.index) && m.set(x.index - 1, x.reason || "Strong sentence"));
    scoring.needs.forEach((x) => Number.isFinite(x.index) && m.set(x.index - 1, x.reason || "Needs revision"));
    return m;
  }, [scoring]);

  const highlightsFresh = essay === lastScoredText && scoredSentences.length > 0;
  const baseText = highlightsFresh ? lastScoredText : essay;
  const displaySentences = highlightsFresh ? scoredSentences : liveSentences;

  // WORD-accurate mapping of sentences to the literal text that was scored
  const sentenceRanges = useMemo(
    () => mapSentencesToRanges(baseText, displaySentences),
    [baseText, displaySentences]
  );

  // Jump API provided by the highlighter (scroll + select)
  const jumpApiRef = useRef(null);
  const setJumpApi = (apiObj) => (jumpApiRef.current = apiObj);

  async function doScore() {
    const sentenceList = liveSentences;
    setScoring((s) => ({ ...s, loading: true }));
    try {
      const res = await api("/ai/score-essay-100", {
        method: "POST",
        body: JSON.stringify({ prompt, text: essay, sentences: sentenceList }),
      });
      setScoring({
        loading: false,
        score: res?.score ?? 62,
        aspects: res?.aspects || null,
        rationale: res?.rationale || "",
        liked: Array.isArray(res?.liked) ? res.liked : [],
        needs: Array.isArray(res?.needs) ? res.needs : [],
      });
      setScoredSentences(sentenceList);
      setLastScoredText(essay);
    } catch {
      setScoring({
        loading: false,
        score: 62,
        aspects: null,
        rationale: "Fallback score.",
        liked: [],
        needs: [],
      });
    }
  }

  async function doDetect() {
    if (!essay.trim()) {
      setDetect({ loading: false, result: null, error: "Enter text before running detection." });
      return;
    }
    setDetect({ loading: true, result: null, error: "" });
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 10000); // 10s timeout

    try {
      const res = await api("/ai/local-detect", {
        method: "POST",
        body: JSON.stringify({ text: essay }),
        signal: ctrl.signal,
      });
      clearTimeout(t);
      if (!res || typeof res !== "object" || !("verdict" in res)) {
        throw new Error("Bad response shape");
      }
      setDetect({ loading: false, result: res, error: "" });
    } catch (e) {
      clearTimeout(t);
      setDetect({
        loading: false,
        result: null,
        error:
          e.name === "AbortError"
            ? "Detection timed out. Try again in a moment."
            : "Detection failed. Please try again.",
      });
    }
  }

  // handle save target changes from picker
  function handleTargetChange(next) {
    setTarget(next);
    loadForTarget(next);
  }

  return (
    <AppLayout active="essays">
      <div className="flex items-start gap-4">
        {/* Main editor */}
        <div className="flex-1 rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Prompt:</span>
              <PromptPicker
                apps={apps}
                appDrafts={appDrafts}
                onPrompt={onPromptChange}
                onTarget={handleTargetChange}
              />
            </div>
            <div className="flex items-center gap-3">
              {/* saving pill */}
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: saving ? "#f59e0b" : saveError ? "#ef4444" : "#22c55e" }}
                />
                <span className="text-xs text-gray-600">
                  {saving ? "Saving…" : saveError ? "Save error" : "Saved"}
                </span>
              </div>

              <PrettyAIButton
                loading={!!scoring.loading}
                onClick={doScore}
                label="Score (AI)"
                loadingLabel="Scoring"
              />

              <button
                onClick={doDetect}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
              >
                Run Local Detection
              </button>
            </div>
          </div>

          {/* Prompt textarea */}
          <div className="px-4 pt-3">
            <textarea
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm h-24"
              placeholder="Paste or write your prompt here… (Common App or a supplemental)"
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
            />
          </div>

          {/* Highlighted editor */}
          <div className="p-4">
            <HighlightTextarea
              value={essay}
              onChange={onEssayChange}
              baseText={baseText}
              sentenceRanges={sentenceRanges}
              likedIdx={highlightsFresh ? likedIdx : new Set()}
              needsIdx={highlightsFresh ? needsIdx : new Set()}
              tipMap={highlightsFresh ? tipMap : new Map()}
              getJumpApi={setJumpApi}
            />

            <div className="mt-2 text-xs text-gray-500 text-center">
              {displaySentences.length} sentences ·{" "}
              {essay
                .trim()
                .split(/\s+/)
                .filter(Boolean).length}{" "}
              words
              {!highlightsFresh && scoring.score != null && (
                <span className="ml-2 text-amber-600">
                  Edited since last score — re-score to refresh highlights.
                </span>
              )}
            </div>

            {/* Centered lists under the textbox (CLICKABLE) */}
            <div className="mt-6 max-w-3xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                  <h3 className="text-sm font-semibold text-emerald-900 text-center">What’s working</h3>
                  <ul className="mt-2 space-y-2 text-sm">
                    {(scoring.liked || []).map((it) => {
                      const idx = (it.index || 0) - 1;
                      const snippet = displaySentences[idx] || "";
                      return (
                        <li
                          key={`liked-${it.index}`}
                          className="rounded-lg border border-emerald-200 bg-white p-2 cursor-pointer hover:bg-emerald-50"
                          onClick={() => jumpApiRef.current?.scrollToSentence(it.index)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) =>
                            (e.key === "Enter" || e.key === " ") &&
                            jumpApiRef.current?.scrollToSentence(it.index)
                          }
                          title={`Jump to sentence ${it.index}`}
                        >
                          <div className="text-[11px] text-emerald-700 mb-1">Sentence {it.index}</div>
                          <div className="font-medium text-emerald-900">{snippet}</div>
                          <div className="text-xs text-emerald-700 mt-1">{it.reason}</div>
                        </li>
                      );
                    })}
                    {(scoring.liked || []).length === 0 && (
                      <div className="text-xs text-gray-500 text-center">No highlights yet.</div>
                    )}
                  </ul>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                  <h3 className="text-sm font-semibold text-amber-900 text-center">What needs work</h3>
                  <ul className="mt-2 space-y-2 text-sm">
                    {(scoring.needs || []).map((it) => {
                      const idx = (it.index || 0) - 1;
                      const snippet = displaySentences[idx] || "";
                      return (
                        <li
                          key={`needs-${it.index}`}
                          className="rounded-lg border border-amber-200 bg-white p-2 cursor-pointer hover:bg-amber-50"
                          onClick={() => jumpApiRef.current?.scrollToSentence(it.index)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) =>
                            (e.key === "Enter" || e.key === " ") &&
                            jumpApiRef.current?.scrollToSentence(it.index)
                          }
                          title={`Jump to sentence ${it.index}`}
                        >
                          <div className="text-[11px] text-amber-700 mb-1">Sentence {it.index}</div>
                          <div className="font-medium text-amber-900">{snippet}</div>
                          <div className="text-xs text-amber-700 mt-1">{it.reason}</div>
                        </li>
                      );
                    })}
                    {(scoring.needs || []).length === 0 && (
                      <div className="text-xs text-gray-500 text-center">No issues flagged yet.</div>
                    )}
                  </ul>
                </div>
              </div>
            </div>
            {/* /centered lists */}
          </div>
        </div>

        {/* Right shoulder */}
        <aside className="w-full sm:w-80 lg:w-96 shrink-0 space-y-4">
          {/* Score gauge */}
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">Raw Essay Score</h3>
              {scoring.loading ? (
                <span className="text-xs text-blue-600">Scoring…</span>
              ) : scoring.score != null ? (
                <span
                  className="text-xs px-2 py-0.5 rounded-full border"
                  style={{
                    color: gaugeColor(scoring.score),
                    borderColor: `${gaugeColor(scoring.score)}33`,
                  }}
                >
                  {scoring.score}/100
                </span>
              ) : (
                <span className="text-xs text-gray-500">—</span>
              )}
            </div>

            <div className={`mt-3 speedo-wrap ${scoring.loading ? "opacity-80" : ""}`}>
              <Speedometer value={scoring.score ?? 0} />
            </div>

            {scoring.aspects && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {Object.entries(scoring.aspects).map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-gray-200 p-2">
                    <div className="text-[11px] text-gray-600">{k}</div>
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-gray-900">{Math.round(v)}</div>
                      <div className="ml-2 h-1.5 bg-gray-100 rounded w-20">
                        <div
                          className="h-1.5 rounded"
                          style={{
                            width: `${Math.min(100, Math.max(0, v))}%`,
                            background: gaugeColor(v),
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {scoring.rationale && (
              <p className="mt-3 text-xs text-gray-700">
                <span className="font-semibold text-gray-900">Why: </span>
                {scoring.rationale}
              </p>
            )}
          </div>

          {/* Local AI Detection */}
          <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">Local AI Detection</h3>
              {detect.loading ? (
                <span className="text-xs text-blue-600">Analyzing…</span>
              ) : detect.result ? (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full border ${
                    detect.result.verdict === "Likely Human"
                      ? "text-emerald-700 border-emerald-200 bg-emerald-50"
                      : "text-red-700 border-red-200 bg-red-50"
                  }`}
                >
                  {detect.result.verdict}
                </span>
              ) : (
                <span className="text-xs text-gray-500">—</span>
              )}
            </div>

            {detect.error && <div className="mt-2 text-xs text-red-600">{detect.error}</div>}

            {detect.result && (
              <div className="mt-3 space-y-2 text-sm">
                <Metric label="Perplexity" value={detect.result.perplexity} />
                <Metric label="Burstiness" value={detect.result.burstiness} />
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600">AI-likeness</span>
                    <span className="text-xs font-medium">{detect.result.aiScore}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded mt-1">
                    <div
                      className="h-2 rounded"
                      style={{
                        width: `${Math.min(100, Math.max(0, detect.result.aiScore))}%`,
                        background: detect.result.aiScore < 50 ? "#16a34a" : "#dc2626",
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={doDetect}
              className="mt-3 w-full px-3 py-1.5 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
            >
              {detect.loading ? "Analyzing…" : "Re-run Detection"}
            </button>
          </div>
        </aside>
      </div>
    </AppLayout>
  );
}

/* ------------------------------ small bits ------------------------------ */

function Metric({ label, value }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-gray-600">{label}</span>
      <span className="text-xs font-medium text-gray-900">
        {typeof value === "number" ? value.toFixed(3) : "—"}
      </span>
    </div>
  );
}

function useAnimatedNumber(target = 0, duration = 900) {
  const [v, setV] = useState(Number(target) || 0);
  const rafRef = useRef(0);
  const startRef = useRef(0);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    const from = v;
    const to = Number(target) || 0;

    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const step = (ts) => {
      if (!startRef.current) startRef.current = ts;
      const p = Math.min(1, (ts - startRef.current) / duration);
      const eased = easeOutCubic(p);
      setV(from + (to - from) * eased);
      if (p < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return v;
}

function Speedometer({ value = 0 }) {
  const size = 240;
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const startAngle = Math.PI; // left
  const endAngle = 0; // right

  const anim = useAnimatedNumber(value, 900);
  const clamped = Math.max(0, Math.min(100, anim));
  const pct = clamped / 100;
  const color = gaugeColor(clamped);

  const startX = cx + radius * Math.cos(startAngle);
  const startY = cy + radius * Math.sin(startAngle);
  const endX = cx + radius * Math.cos(endAngle);
  const endY = cy + radius * Math.sin(endAngle);

  // subtle pulse whenever target value changes
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 280);
    return () => clearTimeout(t);
  }, [value]);

  return (
    <svg
      className={`speedo ${pulse ? "score-pulse" : ""}`}
      viewBox={`0 0 ${size} ${size / 1.15}`}
      role="img"
      aria-label={`Essay score ${Math.round(clamped)} out of 100`}
    >
      <path
        d={`M ${startX} ${startY} A ${radius} ${radius} 0 0 1 ${endX} ${endY}`}
        stroke="#e5e7eb"
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        pathLength={100}
      />
      <path
        d={`M ${startX} ${startY} A ${radius} ${radius} 0 0 1 ${endX} ${endY}`}
        stroke={color}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        pathLength={100}
        style={{
          strokeDasharray: `${pct * 100} 100`,
          strokeDashoffset: 0,
          transition: "stroke-dasharray 320ms ease-out, stroke 160ms linear",
        }}
      />
      <text
        x={cx}
        y={cy - 4}
        textAnchor="middle"
        className="fill-gray-900"
        fontWeight="700"
        fontSize="28"
      >
        {Math.round(clamped)}
      </text>
      <text x={cx} y={cy + 16} textAnchor="middle" className="fill-gray-500" fontSize="11">
        / 100
      </text>
    </svg>
  );
}

/* --------------------------- prompt picker --------------------------- */

function PromptPicker({ apps, appDrafts, onPrompt, onTarget }) {
  const [mode, setMode] = useState("commonapp");
  const [selApp, setSelApp] = useState("");
  const [selDraft, setSelDraft] = useState("");

  useEffect(() => {
    if (mode === "commonapp") {
      onPrompt(
        "Common App Personal Essay: Share an essay on any topic of your choice. You can use one that you've already written, one that responds to a different prompt, or one of your own design."
      );
      onTarget?.({ type: "commonapp" });
    }
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode !== "supp") return;
    if (!selApp || !selDraft) return;
    const b = appDrafts.find((b) => String(b.appId) === String(selApp));
    const draft = b?.drafts?.find((d) => String(d.id) === String(selDraft));
    if (draft?.prompt) onPrompt(draft.prompt);
    onTarget?.({ type: "supp", appId: String(selApp), draftId: String(selDraft) });
  }, [mode, selApp, selDraft, appDrafts, onPrompt, onTarget]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Mode */}
      <NiceSelect
        value={mode}
        onChange={(v) => {
          setMode(v);
          if (v === "commonapp") {
            setSelApp("");
            setSelDraft("");
          }
        }}
        options={[
          { value: "commonapp", label: "Common App" },
          { value: "supp", label: "Supplemental (from Applications)" },
        ]}
        className="w-64"
      />

      {/* College (when supp) */}
      {mode === "supp" && (
        <>
          <NiceSelect
            value={selApp}
            onChange={(v) => {
              setSelApp(v);
              setSelDraft("");
            }}
            options={[
              { value: "", label: "Select college…", disabled: true },
              ...apps.map((a) => ({ value: String(a.id), label: a.college || `App ${a.id}` })),
            ]}
            className="w-64"
          />
          <NiceSelect
            value={selDraft}
            onChange={setSelDraft}
            options={[
              { value: "", label: selApp ? "Pick draft…" : "—", disabled: !selApp },
              ...(appDrafts.find((b) => String(b.appId) === String(selApp))?.drafts || []).map((d) => ({
                value: String(d.id),
                label: d.title || `Draft ${d.id}`,
              })),
            ]}
            className="w-64"
          />
        </>
      )}
    </div>
  );
}

/* --------------------------- highlighter --------------------------- */

/** Overlay component: word-accurate mapping + smooth scroll-to-sentence */
function HighlightTextarea({
  value,
  onChange,
  baseText,
  sentenceRanges,
  likedIdx,
  needsIdx,
  tipMap,
  getJumpApi,
}) {
  const wrapRef = useRef(null);
  const backRef = useRef(null);
  const frontRef = useRef(null);

  // Track currently "anchored" span so we can reposition the tooltip on scroll/resize
  const activeSpanRef = useRef(null);

  const [tip, setTip] = useState({ show: false, text: "", left: 0, top: 0 });

  // helper: robust line-height in px (fallback if computed is "normal")
  const getLineHeightPx = (el) => {
    const cs = getComputedStyle(el);
    const lh = cs.lineHeight;
    if (lh.endsWith("px")) return parseFloat(lh) || 0;
    const fs = parseFloat(cs.fontSize) || 16;
    return fs * 1.5; // fallback heuristic
  };

  const placeTooltipForSpan = (span) => {
    const wrap = wrapRef.current;
    const front = frontRef.current;
    if (!wrap || !front || !span) return;

    const wrapRect = wrap.getBoundingClientRect();
    const spanRect = span.getBoundingClientRect();
    const lh = getLineHeightPx(front);

    // Center horizontally on the span; move **two lines above** the span top.
    const left = spanRect.left + spanRect.width / 2 - wrapRect.left;
    const top = spanRect.top - wrapRect.top - 2 * lh - 8; // 2 lines up + small gap

    // Clamp inside the textbox
    const clampedLeft = Math.max(12, Math.min(left, wrapRect.width - 12));
    const clampedTop = Math.max(8, top);

    setTip({
      show: true,
      text: span.getAttribute("data-tip") || "",
      left: clampedLeft,
      top: clampedTop,
    });
  };

  const hideTooltip = () => {
    activeSpanRef.current = null;
    setTip((t) => (t.show ? { ...t, show: false } : t));
  };

  // Build overlay HTML
  const html = useMemo(() => {
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    let out = "",
      cursor = 0;
    for (let idx = 0; idx < sentenceRanges.length; idx++) {
      const r = sentenceRanges[idx];
      if (r && r.start > cursor) out += esc(baseText.slice(cursor, r.start));
      if (r) {
        const safe = esc(baseText.slice(r.start, r.end));
        if (likedIdx.has(idx)) {
          const t = (tipMap.get(idx) || "Strong sentence").replace(/"/g, "&quot;");
          out += `<span class="hl-good" data-tip="${t}" data-idx="${idx}">${safe}</span>`;
        } else if (needsIdx.has(idx)) {
          const t = (tipMap.get(idx) || "Needs revision").replace(/"/g, "&quot;");
          out += `<span class="hl-improve" data-tip="${t}" data-idx="${idx}">${safe}</span>`;
        } else {
          out += safe;
        }
        cursor = r.end;
      }
    }
    out += esc(baseText.slice(cursor));
    return out || "&nbsp;";
  }, [baseText, sentenceRanges, likedIdx, needsIdx, tipMap]);

  // Keep overlay aligned
  useEffect(() => {
    const front = frontRef.current,
      back = backRef.current;
    if (!front || !back) return;

    const sync = () => {
      back.style.transform = `translate(${-front.scrollLeft}px, ${-front.scrollTop}px)`;
      const cs = getComputedStyle(front);
      const pr = parseFloat(cs.paddingRight) || 0;
      const sbw = front.offsetWidth - front.clientWidth;
      back.style.paddingTop = cs.paddingTop;
      back.style.paddingLeft = cs.paddingLeft;
      back.style.paddingBottom = cs.paddingBottom;
      back.style.paddingRight = `${pr + sbw}px`;
      const props = [
        "font-family",
        "font-size",
        "font-weight",
        "font-style",
        "font-stretch",
        "line-height",
        "letter-spacing",
        "word-spacing",
        "text-indent",
        "text-transform",
        "text-rendering",
        "font-kerning",
        "font-variant-ligatures",
        "font-feature-settings",
        "tab-size",
        "white-space",
        "word-break",
        "overflow-wrap",
        "box-sizing",
      ];
      props.forEach(
        (p) => (back.style[p.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = cs.getPropertyValue(p))
      );
      back.style.whiteSpace = "pre-wrap";

      // Reposition tooltip if a span is active
      if (activeSpanRef.current) placeTooltipForSpan(activeSpanRef.current);
    };

    sync();
    front.addEventListener("scroll", sync, { passive: true });
    const ro = new ResizeObserver(sync);
    ro.observe(front);
    window.addEventListener("resize", sync);
    return () => {
      front.removeEventListener("scroll", sync);
      ro.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, []);

  // Hover + click handlers (textbox-relative bubble)
  useEffect(() => {
    const back = backRef.current;
    if (!back) return;

    // keep a local API ref to call from event handlers
    const selfApiRef = { current: null };

    const onEnterMove = (e) => {
      const span = e.target.closest(".hl-good, .hl-improve");
      if (!span) return;
      activeSpanRef.current = span;
      placeTooltipForSpan(span);
    };
    const onLeave = (e) => {
      const rel = e.relatedTarget;
      if (!rel || !back.contains(rel)) hideTooltip();
    };
    const onDown = (e) => {
      const span = e.target.closest(".hl-good, .hl-improve");
      if (!span) return;
      const idx = Number(span.getAttribute("data-idx"));
      if (!Number.isFinite(idx)) return;
      selfApiRef.current?.scrollToSentence(idx + 1);
    };

    back.addEventListener("mouseenter", onEnterMove, true);
    back.addEventListener("mousemove", onEnterMove, true);
    back.addEventListener("mouseleave", onLeave, true);
    back.addEventListener("mousedown", onDown, true);

    // expose API and also capture it for local clicks
    const front = frontRef.current;
    const wrap = wrapRef.current;
    if (front && wrap) {
      const scrollParentToView = () => {
        wrap.scrollIntoView({ behavior: "smooth", block: "center" });
      };

      const apiObj = {
        scrollToSentence(oneBased) {
          const idx = (oneBased || 1) - 1;
          const span = back.querySelector(`[data-idx="${idx}"]`);
          if (!span) {
            scrollParentToView();
            return;
          }

          // select & focus
          const r = sentenceRanges[idx];
          if (r) {
            try {
              front.setSelectionRange(r.start, r.end);
            } catch {}
          }
          front.focus();

          // center inside the textarea
          const cs = getComputedStyle(front);
          const padTop = parseFloat(cs.paddingTop) || 0;
          const padBottom = parseFloat(cs.paddingBottom) || 0;
          const visible = front.clientHeight - padTop - padBottom;
          const target = span.offsetTop - (visible / 2 - span.offsetHeight / 2);
          front.scrollTo({ top: Math.max(0, target), behavior: "smooth" });

          // make sure editor is centered on the page as well
          scrollParentToView();

          // show tooltip for the scrolled-to span
          activeSpanRef.current = span;
          placeTooltipForSpan(span);
        },
      };

      getJumpApi?.(apiObj);
      selfApiRef.current = apiObj;

      return () => {
        getJumpApi?.(null);
      };
    }

    return () => {
      back.removeEventListener("mouseenter", onEnterMove, true);
      back.removeEventListener("mousemove", onEnterMove, true);
      back.removeEventListener("mouseleave", onLeave, true);
      back.removeEventListener("mousedown", onDown, true);
    };
  }, [getJumpApi, sentenceRanges]);

  return (
    <div ref={wrapRef} className="hl-wrap">
      <textarea
        ref={frontRef}
        className="hl-front"
        placeholder="Write your essay here. We’ll highlight strong sentences (green) and areas to improve (yellow). Hover for reasons."
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <div ref={backRef} className="hl-back" dangerouslySetInnerHTML={{ __html: html }} />

      {/* Textbox-relative tooltip (2 lines above, arrow down) */}
      {tip.show && (
        <div className="hl-tip" style={{ left: `${tip.left}px`, top: `${tip.top}px` }}>
          <div className="tip-row">
            <span className="sparkle">
              <SparklesIcon className="w-4 h-4 text-[#0b63ff]" />
            </span>
            <span>{tip.text}</span>
          </div>
        </div>
      )}
    </div>
  );
}
