// client/src/lib/store.js

export const STATUS = ["drafting", "submitted"];
export function normStatus(s) {
  const v = (s || "").toString().trim().toLowerCase();
  return STATUS.includes(v) ? v : "drafting";
}
export function statusLabel(s) {
  const v = normStatus(s);
  return v.charAt(0).toUpperCase() + v.slice(1); // "Drafting" / "Submitted"
}

/* helper at top of file (if you don't have it yet) */
function safeReadArray(json) {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

const APPS_KEY = "apps";
const draftsKey = (appId) => `app:${appId}:drafts`;
const tasksKey  = (appId) => `app:${appId}:tasks`;

// ---------- apps ----------
function readJSON(key, fallback) {
  try {
    const val = JSON.parse(localStorage.getItem(key));
    return val ?? fallback;
  } catch {
    return fallback;
  }
}
function writeJSON(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

export async function loadApps() {
  const raw = safeReadArray(localStorage.getItem("apps"));
  // normalize & de-dupe by id (as string)
  const seen = new Set();
  const normalized = [];
  for (const a of raw) {
    const id = a?.id ?? Date.now();
    const idStr = String(id);
    if (seen.has(idStr)) continue;
    seen.add(idStr);
    normalized.push({
      id, // keep original type so older data keeps working
      college: (a?.college ?? "").toString(),
      deadline: (a?.deadline ?? "").toString(),
      status: normStatus(a?.status),
    });
  }
  localStorage.setItem("apps", JSON.stringify(normalized));
  return normalized;
}

export async function getApp(id) {
  const idStr = String(id);
  const apps = await loadApps();
  // match regardless of number/string type
  const found = apps.find(a => String(a.id) === idStr);
  return found || null;
}

export async function createApp(data) {
  const apps = await loadApps();
  const next = {
    id: Date.now(),
    college: (data.college || "").trim(),
    deadline: data.deadline || "",
    status: normStatus(data.status),
  };
  apps.push(next);
  writeJSON(APPS_KEY, apps);
  return next;
}

export async function updateApp(id, patch) {
  const apps = await loadApps();
  const idStr = String(id);
  const updated = apps.map(a =>
    String(a.id) === idStr
      ? { ...a, ...patch, status: patch?.status ? normStatus(patch.status) : a.status }
      : a
  );
  writeJSON(APPS_KEY, updated);
  return updated.find(a => String(a.id) === idStr) || null;
}

export async function deleteApp(id) {
  const idStr = String(id);
  const apps = await loadApps();
  const filtered = apps.filter(a => String(a.id) !== idStr);
  writeJSON(APPS_KEY, filtered);
  // cleanup related local data
  localStorage.removeItem(draftsKey(idStr));
  localStorage.removeItem(tasksKey(idStr));
  return true;
}

// ---------- drafts (per-app) ----------
export function readDrafts(appId) {
  return readJSON(draftsKey(appId), []);
}
export function writeDrafts(appId, drafts) {
  writeJSON(draftsKey(appId), Array.isArray(drafts) ? drafts : []);
}
export function upsertDraft(appId, draft) {
  const drafts = readDrafts(appId);
  const idx = drafts.findIndex(d => String(d.id) === String(draft.id));
  if (idx >= 0) drafts[idx] = draft;
  else drafts.unshift(draft);
  writeDrafts(appId, drafts);
  return draft;
}
export function removeDraft(appId, draftId) {
  const drafts = readDrafts(appId).filter(d => String(d.id) !== String(draftId));
  writeDrafts(appId, drafts);
}

// ---------- aggregate: all drafts across all apps ----------
export async function loadAllDrafts() {
  // 1) Load apps and create a quick lookup map
  const apps = await loadApps();
  const appMap = new Map(apps.map(a => [String(a.id), a]));

  // 2) Scan localStorage for any drafts buckets: app:{id}:drafts
  const all = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const m = key.match(/^app:(.+):drafts$/);
    if (!m) continue;
    const appId = m[1];

    let drafts = [];
    try { drafts = JSON.parse(localStorage.getItem(key) || "[]"); } catch { drafts = []; }
    if (!Array.isArray(drafts)) drafts = [];

    const meta = appMap.get(String(appId)) || { id: appId, college: "Unknown", status: "drafting", deadline: "" };

    for (const d of drafts) {
      all.push({
        ...d,
        appId,
        college: meta.college,
        status: meta.status,
        deadline: meta.deadline,
      });
    }
  }

  // 3) Sort newest first
  all.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  return all;
}
