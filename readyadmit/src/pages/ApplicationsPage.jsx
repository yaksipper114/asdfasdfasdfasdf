import { useState, useEffect, useMemo } from "react";
import AppLayout from "../components/AppLayout";
import {
  STATUS,
  loadApps,
  createApp,
  updateApp,
  deleteApp as removeApp,
  normStatus,
  statusLabel,
} from "../lib/store";
import { Link } from "react-router-dom";
import NiceSelect from "../components/NiceSelect";

/* =========================================================================
   Applications — Calendar with grid, drag & drop, per-college workspace link
   ========================================================================= */

export default function ApplicationsPage() {
  const [apps, setApps] = useState([]);
  const [calendarRef, setCalendarRef] = useState(new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [drawerApp, setDrawerApp] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem("token")) window.location.href = "/signin";
    refresh();
  }, []);

  async function refresh() {
    const data = await loadApps();
    setApps(data);
  }

  function openModal(app = null) {
    setEditing(app || { college: "", status: "drafting", deadline: "" });
    setModalOpen(true);
  }
  function closeModal() {
    setModalOpen(false);
    setEditing(null);
  }

  async function saveModal() {
    const payload = {
      college: (editing.college || "").trim(),
      status: normStatus(editing.status),
      deadline: editing.deadline || "",
    };
    if (editing?.id) await updateApp(editing.id, payload);
    else await createApp(payload);

    closeModal();
    await refresh();
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this application? This cannot be undone.")) return;
    await removeApp(id);
    await refresh();
    setDrawerApp((prev) => (prev && prev.id === id ? null : prev));
  }

  async function onDropDeadline(appId, targetDateISO) {
    await updateApp(appId, { deadline: targetDateISO });
    await refresh();
  }

  function openDrawer(app) {
    setDrawerApp(app);
  }
  function closeDrawer() {
    setDrawerApp(null);
  }

  const { weeks } = useMemo(
    () => buildCalendar(calendarRef, apps),
    [calendarRef, apps]
  );

  return (
    <AppLayout active="apps">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-400 bg-clip-text text-transparent">
          Applications
        </h1>
        <button
  onClick={() => openModal()}
  className="mt-0 px-4 py-2 rounded-xl text-white font-semibold
             bg-gradient-to-r from-blue-600 to-blue-400
             shadow-[0_0_20px_rgba(99,102,241,0.7)]
             transition-transform duration-150 will-change-transform
             hover:scale-[1.04] active:scale-95"
  title="Add a new application"
>
  + Add Application
</button>

      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        {/* Calendar (2 cols) */}
        <div className="xl:col-span-2 p-5 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white shadow-sm">
          <CalendarHeader
            refDate={calendarRef}
            onPrev={() => setCalendarRef(addMonth(calendarRef, -1))}
            onNext={() => setCalendarRef(addMonth(calendarRef, 1))}
          />
          <CalendarGrid
            weeks={weeks}
            onDropDeadline={onDropDeadline}
            onOpenApp={(app) => openDrawer(app)}
          />
          <Legend />
        </div>

        {/* List (1 col) */}
        <div>
          <h2 className="font-semibold text-gray-800 mb-3">Application List</h2>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm divide-y">
            {apps.length === 0 && (
              <div className="p-4 text-sm text-gray-500">
                No applications yet — add your first one.
              </div>
            )}
            {apps.map((app) => (
              <div
                key={app.id}
                className="p-4 hover:bg-gray-50 transition"
              >
                {/* Top: FULL NAME spanning width */}
                <button
                  className="text-left w-full"
                  onClick={() => openDrawer(app)}
                  title="Open details"
                >
                  <div
                    className={`font-medium leading-snug whitespace-normal break-words hyphens-auto ${
                      normStatus(app.status) === "submitted"
                        ? "line-through text-gray-400"
                        : "text-gray-900"
                    }`}
                  >
                    {app.college || "Untitled"}
                  </div>
                </button>

                {/* Bottom: actions, aligned right */}
                <div className="mt-2 flex items-center gap-2 justify-end">
                  <span
                    className={`px-2 py-1 text-xs rounded-full border ${statusBadgeClass(
                      app.status
                    )}`}
                  >
                    {statusLabel(app.status)}
                  </span>
                  <Link
                    className="inline-flex px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs hover:bg-blue-700"
                    to={`/applications/${app.id}`}
                    title="Edit Supplementals"
                  >
                    Edit Supplementals
                  </Link>
                  <button
                    onClick={() => handleDelete(app.id)}
                    className="text-sm text-red-600 hover:underline"
                    title="Delete application"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create/Edit modal */}
      {modalOpen && (
        <Modal
          onClose={closeModal}
          title={editing?.id ? "Edit Application" : "Add Application"}
        >
          <div className="space-y-3">
            <input
              placeholder="College Name"
              value={editing?.college || ""}
              onChange={(e) =>
                setEditing((s) => ({ ...s, college: e.target.value }))
              }
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={editing?.deadline || ""}
              onChange={(e) =>
                setEditing((s) => ({ ...s, deadline: e.target.value }))
              }
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
            <NiceSelect
  value={normStatus(editing?.status || "drafting")}
  onChange={(v) => setEditing((s) => ({ ...s, status: v }))}
  options={STATUS.map((s) => ({ value: s, label: statusLabel(s) }))}
  className="w-full"
/>

          </div>
          <div className="mt-5 flex items-center justify-between">
            {editing?.id ? (
              <button
                onClick={() => handleDelete(editing.id)}
                className="px-4 py-2 rounded-lg border border-red-200 text-red-600 text-sm hover:bg-red-50"
              >
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                onClick={closeModal}
                className="px-4 py-2 rounded-lg border border-gray-200 text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={saveModal}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
              >
                Save
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Drawer */}
      {drawerApp && (
        <Drawer onClose={closeDrawer} title={drawerApp.college || "Application"}>
          <AppDetail
            app={drawerApp}
            onDelete={() => handleDelete(drawerApp.id)}
            onChanged={async () => {
              await refresh();
              const fresh = await loadApps();
              setDrawerApp((prev) =>
                prev ? fresh.find((a) => a.id === prev.id) ?? null : null
              );
            }}
          />
        </Drawer>
      )}
    </AppLayout>
  );
}

/* ================================= Drawer ================================ */

function Drawer({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="absolute right-0 top-0 h-full w-full max-w-xl bg-white border-l border-gray-200 shadow-xl p-6 overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <h3
            className="text-xl font-semibold text-gray-900 flex-1 min-w-0 whitespace-normal break-words hyphens-auto leading-snug"
            title={title}
          >
            {title}
          </h3>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm shrink-0"
          >
            Close
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function AppDetail({ app, onChanged, onDelete }) {
  async function setStatus(status) {
    await updateApp(app.id, { status });
    await onChanged?.();
  }
  return (
    <div className="space-y-6">
      <section className="p-5 rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-sm text-gray-500">Deadline</div>
            <div className="text-base font-medium">{app.deadline || "—"}</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Status</div>
            <div className="mt-1 flex flex-wrap gap-2">
              {STATUS.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(s)}
                  className={`px-2 py-1 rounded-lg border text-xs ${
                    s === normStatus(app.status)
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {statusLabel(s)}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between">
          <Link
            className="inline-flex px-3 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            to={`/applications/${app.id}`}
          >
            Open Workspace
          </Link>
          <button
            onClick={onDelete}
            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-sm hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      </section>
    </div>
  );
}

/* =============================== Calendar =============================== */

function CalendarHeader({ refDate, onPrev, onNext }) {
  const month = refDate.toLocaleString(undefined, {
    month: "long",
    year: "numeric",
  });
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="text-base font-semibold text-gray-900">{month}</div>
      <div className="flex gap-2">
        <button
          onClick={onPrev}
          className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm"
        >
          ← Prev
        </button>
        <button
          onClick={onNext}
          className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm"
        >
          Next →
        </button>
      </div>
    </div>
  );
}

function CalendarGrid({ weeks = [], onDropDeadline, onOpenApp }) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const safeWeeks = Array.isArray(weeks) ? weeks : [];
  return (
    <div>
      <div className="grid grid-cols-7 text-xs text-gray-500 px-1">
        {days.map((d) => (
          <div key={d} className="px-1 py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {safeWeeks.flat().map((cell, idx) => (
          <DayCell
            key={idx}
            cell={cell || {}}
            onDropDeadline={onDropDeadline}
            onOpenApp={onOpenApp}
          />
        ))}
      </div>
    </div>
  );
}


/* Visual helper for chip dot/border/strike based on status & urgency */
function visualForApp(app = {}) {
  const s = normStatus(app.status || "");
  if (s === "submitted") {
    return {
      dot: "#2563eb",     // Submitted: blue dot
      border: "#bfdbfe",  // soft blue border
      strike: true,
      textClass: "text-gray-400",
    };
  }
  const urg = urgencyColor(app.deadline);
  return {
    dot: urg.dot,
    border: urg.border,
    strike: false,
    textClass: "text-gray-900",
  };
}


/* ---------- drop in below your utilities; replaces CalendarChip & DayCell and adds helpers ---------- */

// Make a clean 2–4 letter code (e.g., “University of Maryland” → “UMD”, “MIT” → “MIT”)
function shortCode(name = "") {
  const trimmed = String(name).trim();
  if (!trimmed) return "—";
  // If already looks like an acronym (mostly caps, <= 6 chars), keep it
  if (/^[A-Z0-9&.\-]{2,6}$/.test(trimmed)) return trimmed.toUpperCase();
  // Otherwise build from significant words
  const words = trimmed
    .replace(/[(),]/g, " ")
    .split(/\s+/)
    .filter((w) => !/^(of|and|the|at|for|&|university|college)$/i.test(w));
  const letters = words.map((w) => (w[0] || "").toUpperCase()).join("");
  const code = (letters || trimmed[0] || "—").slice(0, 4);
  return code;
}

/* Visual helper stays the same (uses urgency & status) */
// function visualForApp(...) { ... }


/* “+N more” chip with an inline popover listing all items (full names) */
function MoreChip({ count, items = [], onOpenApp }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left rounded-xl border bg-white/90 px-2.5 py-1.5 min-h-[32px]
                   flex items-center gap-2 shadow-sm hover:shadow-md transition ring-1 ring-black/5"
        title={`${count} more due`}
      >
        <span className="inline-block w-2 h-2 rounded-full bg-gray-300 ring-2 ring-white" />
        <span className="font-medium text-gray-700 text-[11px]">+{count} more</span>
      </button>

      {open && (
        <div
          className="absolute z-20 mt-2 w-64 rounded-2xl border border-gray-200 bg-white shadow-xl ring-1 ring-black/5 p-2"
          onMouseLeave={() => setOpen(false)}
        >
          <div className="max-h-56 overflow-auto divide-y divide-gray-100">
            {items.map((a) => {
              const vis = visualForApp(a);
              return (
                <button
                  key={a.id}
                  onClick={() => (setOpen(false), onOpenApp?.(a))}
                  className="w-full text-left px-2 py-2 flex items-center gap-2 hover:bg-gray-50"
                  title={a.college}
                >
                  <span
                    className="inline-block w-2 h-2 rounded-full ring-2 ring-white"
                    style={{ backgroundColor: vis.dot }}
                  />
                  <span className="text-xs text-gray-800 leading-snug">{a.college}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ↓↓↓ Replace these pieces in your calendar code ↓↓↓ */

/* Tighter dynamic sizing so long names still fit */
function nameSizeClass(s = "") {
  const n = (s || "").length;
  if (n <= 14) return "text-[11px] md:text-[12px]";
  if (n <= 22) return "text-[10px]";
  if (n <= 34) return "text-[9px]";
  return "text-[8px]";
}

/* Smaller, full-name chip (no acronyms), wraps up to 2 lines */
// Replace your existing CalendarChip with this version (full-width name, no drag "⋮⋮")
function CalendarChip({ app = {}, onOpen }) {
  function onDragStart(e) {
    if (!app?.id) return;
    e.dataTransfer.setData("text/appId", String(app.id));
    e.dataTransfer.effectAllowed = "move";
  }
  const vis = visualForApp(app);

  return (
    <button
      draggable={!!app?.id}
      onDragStart={onDragStart}
      onClick={onOpen}
      title={app.college ?? "Untitled"}
      aria-label={app.college ?? "Untitled"}
      className="group relative w-full text-left rounded-xl border bg-white/95 px-2 py-1 min-h-[26px]
                 shadow-sm hover:shadow-md active:shadow-sm transition ring-1 ring-black/5"
      style={{ borderColor: vis.border, cursor: app?.id ? "grab" : "default" }}
    >
      {/* color rail */}
      <span
        className="pointer-events-none absolute inset-y-0 left-0 w-1 rounded-l-xl"
        style={{ backgroundColor: vis.dot, opacity: 0.35 }}
        aria-hidden="true"
      />
      {/* status dot (positioned so it doesn't eat text width) */}
      <span
        className="pointer-events-none absolute left-1.5 top-1.5 w-1.5 h-1.5 rounded-full ring-2 ring-white"
        style={{ backgroundColor: vis.dot }}
        aria-hidden="true"
      />
      {/* FULL-WIDTH NAME — small, wraps up to 2 lines */}
      <span
        className={[
          "block w-full pl-4", // room for the dot
          "leading-tight whitespace-normal break-words hyphens-auto font-medium",
          vis.strike ? "line-through text-gray-400" : "text-gray-900",
          nameSizeClass(app.college || ""), // keep your dynamic sizing helper
        ].join(" ")}
        style={{
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {app.college ?? "Untitled"}
      </span>
    </button>
  );
}

/* Show more items per day now that chips are smaller */
function DayCell({ cell = {}, onDropDeadline, onOpenApp }) {
  const date = cell.date instanceof Date ? cell.date : new Date();
  const inMonth = !!cell.inMonth;
  const isToday = !!cell.isToday;
  const items = Array.isArray(cell.apps) ? cell.apps : [];
  const label = date.getDate();
  const dateISO = toLocalISODate(date);

  function handleDragOver(e) { e.preventDefault(); }
  async function handleDrop(e) {
    e.preventDefault();
    const appId = e.dataTransfer.getData("text/appId");
    if (!appId) return;
    await onDropDeadline?.(appId, dateISO);
  }

  const visible = items.slice(0, 5);              // ⬅️ up to 5 chips per day
  const overflow = items.length - visible.length;

  return (
    <div
      className={`min-h-[150px] rounded-2xl border p-3 transition
                  ${inMonth ? "bg-white border-gray-200" : "bg-gray-50 border-gray-100"}`}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="flex items-center justify-between">
        <div className={`text-xs ${inMonth ? "text-gray-700" : "text-gray-400"}`}>{label}</div>
        {isToday && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-600 text-white">Today</span>
        )}
      </div>

      <div className="mt-2 space-y-1">
        {visible.map((a) => (
          <CalendarChip
            key={a?.id ?? `${dateISO}-${Math.random()}`}
            app={a}
            onOpen={() => onOpenApp?.(a)}
          />
        ))}
        {overflow > 0 && (
          <MoreChip
            count={overflow}
            items={items.slice(5)}
            onOpenApp={(a) => onOpenApp?.(a)}
          />
        )}
      </div>
    </div>
  );
}


function Legend() {
  return (
    <div className="flex items-center gap-4 mt-4 text-xs text-gray-500">
      <LegendItem color="#22c55e" label="14+ days" />
      <LegendItem color="#f59e0b" label="7–13 days" />
      <LegendItem color="#ef4444" label="≤ 6 days" />
      <LegendItem color="#2563eb" label="Submitted" />
    </div>
  );
}
function LegendItem({ color, label }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="inline-block w-3 h-3 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

/* ============================== Modal Base ============================== */

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white border border-gray-200 shadow-xl">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-lg font-semibold">{title}</h3>
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm"
            >
              Close
            </button>
          </div>
          <div className="p-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

/* ============================== Utilities =============================== */

function statusBadgeClass(status) {
  const s = String(status || "").toLowerCase();
  if (s === "submitted") return "bg-green-50 border-green-200 text-green-700";
  if (s === "drafting") return "bg-amber-50 border-amber-200 text-amber-700";
  return "bg-gray-50 border-gray-200 text-gray-600";
}

function toLocalISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function parseLocalISO(s) {
  if (!s) return null;
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function addMonth(d, delta) {
  const x = new Date(d);
  x.setMonth(x.getMonth() + delta);
  return x;
}
function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function endOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}
function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function sameDate(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function buildCalendar(refDate, apps) {
  const safeApps = Array.isArray(apps) ? apps : [];
  const start = startOfMonth(refDate);
  const end = endOfMonth(refDate);

  const first = addDays(start, -start.getDay());
  const last = addDays(end, 6 - end.getDay());

  const days = [];
  for (let cur = new Date(first); cur <= last; cur = addDays(cur, 1)) {
    const dayApps = safeApps.filter((a) => {
      const d = parseLocalISO(a.deadline);
      return d && sameDate(d, cur);
    });
    days.push({
      date: new Date(cur),
      inMonth: cur.getMonth() === refDate.getMonth(),
      isToday: sameDate(cur, new Date()),
      apps: dayApps,
    });
  }

  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  while (weeks.length < 6) {
    weeks.push(
      new Array(7).fill({
        date: new Date(),
        inMonth: false,
        isToday: false,
        apps: [],
      })
    );
  }
  return { weeks };
}

function urgencyColor(deadline) {
  const today = parseLocalISO(toLocalISODate(new Date()));
  const d = parseLocalISO(deadline);
  if (!d) return { dot: "#d1d5db", border: "#e5e7eb" };
  const msPerDay = 1000 * 60 * 60 * 24;
  const days = Math.ceil((d - today) / msPerDay);
  if (days <= 6) return { dot: "#ef4444", border: "#fecaca" };
  if (days <= 13) return { dot: "#f59e0b", border: "#fde68a" };
  return { dot: "#22c55e", border: "#bbf7d0" };
}
