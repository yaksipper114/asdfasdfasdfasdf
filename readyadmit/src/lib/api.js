// client/src/lib/api.js

export function getToken() {
  try {
    return localStorage.getItem("token") || "";
  } catch {
    return "";
  }
}

export function authHeader() {
  const t = getToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

/**
 * api('/path', { method, body, headers, auth, signal })
 * - path: '/apps', '/common-essay', '/ai/score-essay-100', etc. (NO leading /api)
 */
export async function api(path, opts = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    auth = true,
    signal, // ✅ forward to fetch
  } = opts;

  const init = {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(auth ? authHeader() : {}),
      ...headers,
    },
    signal, // ✅
  };

  if (body !== undefined) {
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }

  const res = await fetch(`/api${path}`, init);

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const j = await res.json();
      if (j && typeof j.error === "string") message = j.error;
    } catch {}
    throw new Error(message);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
