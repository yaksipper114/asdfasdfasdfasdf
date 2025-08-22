import { useEffect, useMemo, useState } from "react";
import AppLayout from "../components/AppLayout";
import { authHeader, api } from "../lib/api";
import {
  BoltIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/solid";
import { loadApps, normStatus } from "../lib/store";

/* ---------------------------- Small UI Helpers ---------------------------- */

function StatCard({ title, hint, children, gradient = false }) {
  return (
    <div
      className={`p-5 rounded-2xl border shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
        gradient
          ? "bg-gradient-to-br from-blue-50 to-white border-blue-100"
          : "bg-white border-gray-200"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">{title}</div>
        {hint && <div className="text-xs text-gray-400">{hint}</div>}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function RadialScore({ value = 0, max = 10 }) {
  const pct = Math.max(0, Math.min(1, value / max));
  const size = 96;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = c * pct;
  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#E5E7EB"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#2563EB"
          strokeLinecap="round"
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${dash} ${c - dash}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text
          x="50%"
          y="50%"
          dominantBaseline="middle"
          textAnchor="middle"
          className="font-semibold fill-gray-900"
        >
          {Number.isFinite(value) ? value.toFixed(1) : "—"}
        </text>
      </svg>
      <div>
        <div className="text-sm text-gray-600">Average Essay Score</div>
        <div className="text-xs text-gray-500">Based on latest AI preview</div>
      </div>
    </div>
  );
}

function ProgressBar({ value = 0, max = 100 }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
      <div className="h-full bg-blue-600 transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

function Dot({ color, title }) {
  return (
    <span
      title={title}
      className="inline-block w-3 h-3 rounded-full"
      style={{ backgroundColor: color }}
    />
  );
}

function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="w-full max-w-xl rounded-2xl bg-white border border-gray-200 shadow-xl">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          </div>
          <div className="p-5">{children}</div>
          {footer && <div className="px-5 pb-5">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ Main Component ------------------------------ */

export default function DashboardOverview() {
  const [stats, setStats] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Quick AI helper modals
  const [openEssayModal, setOpenEssayModal] = useState(false);
  const [openECModal, setOpenECModal] = useState(false);
  const [essayText, setEssayText] = useState("");
  const [ecText, setEcText] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiOut, setAiOut] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("token")) window.location.href = "/signin";
  }, []);

  useEffect(() => {
    async function load() {
      // ---------- ECs: API first, then localStorage fallback ----------
      let ecs = [];
      try {
        const ecsR = await fetch("/api/ecs", { headers: { ...authHeader() } });
        if (ecsR.ok) {
          const data = await ecsR.json();
          if (Array.isArray(data)) ecs = data;
        }
      } catch {}
      if (!ecs.length) {
        try {
          ecs = JSON.parse(localStorage.getItem("ecs:list") || "[]");
        } catch {
          ecs = [];
        }
      }

      // ---------- Apps via store ----------
      const apps = await loadApps();

      // ---------- Essay score from last preview (if any) ----------
      const lastPreview = JSON.parse(
        localStorage.getItem("lastEssayPreview") || "null"
      );
      const avgScore =
        typeof lastPreview?.score === "number" ? lastPreview.score : null;

      setStats(deriveStatsTwoStatuses(ecs, apps, avgScore));
      setLastUpdated(new Date());
    }
    load();
  }, []);

  // Derived helpers
  const heatmap = useMemo(() => buildHeatmap(stats?.apps ?? []), [stats?.apps]);
  const insights = useMemo(
    () => buildInsights(stats?.ecsCount ?? 0, stats?.apps ?? [], stats?.avgScore),
    [stats?.ecsCount, stats?.apps, stats?.avgScore]
  );

  // Quick AI actions
  async function runAIImprove(input, type) {
    setAiBusy(true);
    setAiOut("");
    try {
      const prompt =
        type === "ec"
          ? `Rewrite this extracurricular description so it is concise, impact-focused (metrics), and impressive:\n\n${input}`
          : input;
      const res = await api("/essay-preview", {
        method: "POST",
        body: JSON.stringify({ essay: prompt }),
      });
      const text =
        res?.rewritten_intro?.trim() ||
        (Array.isArray(res?.feedback) ? res.feedback.join(" ") : "No output.");
      setAiOut(text);
    } catch (e) {
      setAiOut(e?.message || "Something went wrong.");
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <AppLayout active="overview">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent">
          Overview
        </h1>
        <div className="text-sm text-gray-500">
          {lastUpdated ? `Last updated: ${lastUpdated.toLocaleString()}` : ""}
        </div>
      </div>

      {stats && (
        <>
          {/* ----------- Top stats row ----------- */}
          <div className="grid md:grid-cols-4 gap-4 mt-6">
            <StatCard title="Essays" hint="Avg score" gradient>
              <RadialScore
                value={Number.isFinite(stats.avgScore) ? stats.avgScore : 0}
              />
            </StatCard>

            <StatCard title="Extracurriculars" hint={`${stats.ecsCount}/6 target`}>
              <div className="flex items-center gap-3">
                <ProgressBar value={stats.ecsCount} max={6} />
                <div className="text-sm font-semibold text-gray-900 tabular-nums">
                  {stats.ecsCount}
                </div>
              </div>
              <div className="text-xs text-gray-500 mt-2">
                Aim for 5–6 strong ECs with measurable impact.
              </div>
            </StatCard>

            <StatCard title="Applications" hint={`${stats.appsCount} total`}>
              <div className="space-y-2">
                <Row label="Drafting" value={stats.byStatus.drafting} total={stats.appsCount} />
                <Row label="Submitted" value={stats.byStatus.submitted} total={stats.appsCount} />
              </div>
            </StatCard>

            <StatCard title="Wins" hint="So far">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Submitted</span>
                  <span className="font-semibold">{stats.byStatus.submitted}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Drafting</span>
                  <span className="font-semibold">{stats.byStatus.drafting}</span>
                </div>
              </div>
            </StatCard>
          </div>

          {/* ----------- Suggestions & Doing Well ----------- */}
          <div className="grid md:grid-cols-2 gap-6 mt-6">
            {/* Suggestions */}
            <div className="p-6 rounded-2xl border border-yellow-100 bg-gradient-to-br from-yellow-50 to-white shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800">Suggestions</h2>
              <ul className="mt-4 space-y-2 text-sm text-gray-700">
                {insights.suggestions.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <ExclamationTriangleIcon className="w-5 h-5 text-yellow-500 shrink-0" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <a href="/essays" className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50">
                  Improve Essay
                </a>
                <a href="/ecs" className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50">
                  Add EC
                </a>
                <a
                  href="/applications"
                  className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50"
                >
                  Track Apps
                </a>
              </div>
            </div>

            {/* What You're Doing Well */}
            <div className="p-6 rounded-2xl border border-green-100 bg-gradient-to-br from-green-50 to-white shadow-sm">
              <h2 className="text-lg font-semibold text-gray-800">What You’re Doing Well</h2>
              <ul className="mt-4 space-y-2 text-sm text-gray-700">
                {insights.doingWell.map((p, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircleIcon className="w-5 h-5 text-green-500 shrink-0" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ----------- Upcoming Deadlines Heatmap ----------- */}
          <div className="mt-6 p-6 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <CalendarDaysIcon className="w-5 h-5 text-blue-600" />
                Upcoming Deadlines
              </h2>
              <a
                href="/applications"
                className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50"
              >
                View All
              </a>
            </div>

            {heatmap.items.length === 0 ? (
              <div className="text-sm text-gray-500 mt-3">No upcoming deadlines.</div>
            ) : (
              <>
                <div className="flex items-center gap-2 mt-4 flex-wrap">
                  {heatmap.items.map((d, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-gray-200"
                    >
                      <Dot color={d.color} title={`${d.college} · ${d.label}`} />
                      <div className="text-sm text-gray-800">
                        <span className="font-medium">{d.college}</span>{" "}
                        <span className="text-gray-500">· {d.label}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-4 mt-4 text-xs text-gray-500">
                  <div className="flex items-center gap-2">
                    <Dot color="#22c55e" /> 14+ days
                  </div>
                  <div className="flex items-center gap-2">
                    <Dot color="#fbbf24" /> 7–13 days
                  </div>
                  <div className="flex items-center gap-2">
                    <Dot color="#ef4444" /> ≤ 6 days
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ----------- Quick AI Helpers ----------- */}
          <div className="grid md:grid-cols-2 gap-6 mt-6">
            <div className="p-6 rounded-2xl border border-gray-200 bg-white shadow-sm">
              <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <BoltIcon className="w-5 h-5 text-blue-600" />
                Quick AI: Polish a Paragraph
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Paste a paragraph from your essay — we’ll tighten clarity & voice.
              </p>
              <textarea
                className="mt-3 w-full h-28 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-gray-900/10"
                placeholder="Paste your paragraph..."
                value={essayText}
                onChange={(e) => setEssayText(e.target.value)}
              />
              <div className="mt-3 flex gap-2">
                <button
                  className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm"
                  onClick={() => setOpenEssayModal(true)}
                >
                  Preview & Improve
                </button>
                <a
                  href="/essays"
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
                >
                  Open Essays
                </a>
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-gray-200 bg-white shadow-sm">
              <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <BoltIcon className="w-5 h-5 text-blue-600" />
                Quick AI: Strengthen an EC
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Paste an extracurricular description — we’ll make it impact-driven.
              </p>
              <textarea
                className="mt-3 w-full h-28 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-gray-900/10"
                placeholder="e.g., Led robotics club…"
                value={ecText}
                onChange={(e) => setEcText(e.target.value)}
              />
              <div className="mt-3 flex gap-2">
                <button
                  className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm"
                  onClick={() => setOpenECModal(true)}
                >
                  Preview & Improve
                </button>
                <a
                  href="/ecs"
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
                >
                  Open ECs
                </a>
              </div>
            </div>
          </div>

          {/* Essay modal */}
          <Modal
            open={openEssayModal}
            onClose={() => {
              setOpenEssayModal(false);
              setAiOut("");
            }}
            title="AI Preview — Essay Paragraph"
            footer={
              <div className="flex items-center justify-between">
                <button
                  className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm"
                  onClick={() => setOpenEssayModal(false)}
                >
                  Close
                </button>
                <button
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
                  disabled={aiBusy || !essayText.trim()}
                  onClick={() => runAIImprove(essayText, "essay")}
                >
                  {aiBusy ? "Improving…" : "Improve with AI"}
                </button>
              </div>
            }
          >
            <div className="text-sm text-gray-700">
              <div className="font-medium text-gray-900">Input</div>
              <p className="mt-1 whitespace-pre-wrap bg-gray-50 border border-gray-200 rounded-lg p-3">
                {essayText || "—"}
              </p>
              <div className="font-medium text-gray-900 mt-4">AI Output</div>
              <p className="mt-1 whitespace-pre-wrap bg-white border border-gray-200 rounded-lg p-3 min-h-[80px]">
                {aiOut || "—"}
              </p>
            </div>
          </Modal>

          {/* EC modal */}
          <Modal
            open={openECModal}
            onClose={() => {
              setOpenECModal(false);
              setAiOut("");
            }}
            title="AI Preview — EC Description"
            footer={
              <div className="flex items-center justify-between">
                <button
                  className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm"
                  onClick={() => setOpenECModal(false)}
                >
                  Close
                </button>
                <button
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
                  disabled={aiBusy || !ecText.trim()}
                  onClick={() => runAIImprove(ecText, "ec")}
                >
                  {aiBusy ? "Improving…" : "Improve with AI"}
                </button>
              </div>
            }
          >
            <div className="text-sm text-gray-700">
              <div className="font-medium text-gray-900">Input</div>
              <p className="mt-1 whitespace-pre-wrap bg-gray-50 border border-gray-200 rounded-lg p-3">
                {ecText || "—"}
              </p>
              <div className="font-medium text-gray-900 mt-4">AI Output</div>
              <p className="mt-1 whitespace-pre-wrap bg-white border border-gray-200 rounded-lg p-3 min-h-[80px]">
                {aiOut || "—"}
              </p>
            </div>
          </Modal>
        </>
      )}
    </AppLayout>
  );
}

/* ------------------------------- Derive utils ------------------------------ */

function deriveStatsTwoStatuses(ecs, apps, avgScore) {
  const byStatus = { drafting: 0, submitted: 0 };
  apps.forEach((a) => {
    byStatus[normStatus(a.status)]++;
  });
  return {
    ecs,
    apps,
    ecsCount: ecs.length,
    appsCount: apps.length,
    byStatus,
    avgScore: Number.isFinite(avgScore) ? avgScore : null,
  };
}

function buildHeatmap(apps) {
  const items = [];
  const today = new Date();
  apps
    .filter((a) => a.deadline)
    .slice(0, 12)
    .forEach((a) => {
      const d = new Date(a.deadline);
      const diffDays = Math.ceil((d - today) / (1000 * 60 * 60 * 24));
      let color = "#22c55e";
      if (diffDays <= 6) color = "#ef4444";
      else if (diffDays <= 13) color = "#fbbf24";
      const label =
        diffDays < 0
          ? "Past"
          : diffDays === 0
          ? "Today"
          : `${diffDays} day${diffDays === 1 ? "" : "s"}`;
      items.push({ college: a.college || "College", label, color });
    });
  return { items };
}

function buildInsights(ecsCount, apps, avgScore) {
  const suggestions = [];
  const doingWell = [];

  if (avgScore != null) {
    if (avgScore >= 8)
      doingWell.push(
        "Strong essay craft — keep refining voice and specificity."
      );
    else suggestions.push("Lift essay clarity & structure to raise your score above 8.");
  } else {
    suggestions.push("Run an AI preview on your draft to get a baseline score.");
  }

  if (ecsCount >= 5)
    doingWell.push("Healthy breadth of extracurriculars — consider deepening 1–2.");
  else suggestions.push("Add another EC or expand responsibility/impact on one activity.");

  const submitted = apps.filter((a) => normStatus(a.status) === "submitted").length;

  if (submitted > 0)
    doingWell.push(`${submitted} application(s) submitted — nice momentum.`);
  else suggestions.push("No submitted apps yet — set a mini-deadline this week.");

  return { suggestions, doingWell };
}

function Row({ label, value, total }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>{label}</span>
        <span className="tabular-nums">{pct}%</span>
      </div>
      <div className="mt-1">
        <ProgressBar value={value} max={total || 1} />
      </div>
    </div>
  );
}
