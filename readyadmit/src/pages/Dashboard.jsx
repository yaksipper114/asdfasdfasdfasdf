import { useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import { api, authHeader } from "../lib/api";

export default function Dashboard() {
  useEffect(() => { if (!localStorage.getItem('token')) window.location.href = '/signin'; }, []);
  const [active, setActive] = useState("essays");

  useEffect(() => {
    const onHash = () => setActive(window.location.hash.replace("#","") || "essays");
    onHash(); window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <AppLayout active={active}>
      <div className="space-y-10">
        <section id="essays" className="scroll-mt-24">
          <EssaysBlock />
        </section>

        <section id="ecs" className="scroll-mt-24">
          <ECsBlock />
        </section>

        <section id="counselor" className="scroll-mt-24">
          <CounselorBlock />
        </section>

        <section id="apps" className="scroll-mt-24">
          <AppsBlock />
        </section>
      </div>
    </AppLayout>
  );
}

/* ---------- Essays with inline AI editor ---------- */
function EssaysBlock() {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  async function runPreview() {
    if (!text || text.trim().length < 50) return;
    setLoading(true);
    try {
      const res = await api("/essay-preview", { method: "POST", body: JSON.stringify({ essay: text }) });
      setResult(res);
    } finally { setLoading(false); }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Essays</h2>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card-flat">
          <div className="text-sm text-gray-700 mb-2">Draft (select text for AI help)</div>
          <InlineAIEditor value={text} onChange={setText} placeholder="Start writing your Common App or supplemental essay…" />
          <div className="mt-3 flex gap-2">
            <button onClick={runPreview} disabled={loading} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700">
              {loading ? "Analyzing…" : "Get AI Feedback"}
            </button>
            <span className="text-sm text-gray-500">You’ll get a score, 3 bullets, and a rewritten intro.</span>
          </div>
        </div>

        <div className="card-flat">
          <div className="text-sm text-gray-700 mb-2">Feedback</div>
          {!result ? (
            <div className="text-gray-500 text-sm">No feedback yet.</div>
          ) : (
            <div className="space-y-3">
              {typeof result.score === "number" && (
                <div className="rounded-lg border border-gray-200 p-3">
                  <div className="text-sm font-semibold text-gray-900">Score</div>
                  <div className="text-2xl font-bold mt-1">{result.score.toFixed(1)} / 10</div>
                </div>
              )}
              {Array.isArray(result.feedback) && (
                <div className="rounded-lg border border-gray-200 p-3">
                  <div className="text-sm font-semibold text-gray-900">Feedback</div>
                  <ul className="list-disc pl-5 text-sm text-gray-800 mt-2">
                    {result.feedback.map((f,i)=><li key={i}>{f}</li>)}
                  </ul>
                </div>
              )}
              {result.rewritten_intro && (
                <div className="rounded-lg border border-gray-200 p-3 bg-gray-50">
                  <div className="text-sm font-semibold text-gray-900">Rewritten Intro</div>
                  <p className="mt-2 text-gray-800">{result.rewritten_intro}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- ECs ---------- */
function ECsBlock() {
  const [list, setList] = useState([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [impact, setImpact] = useState("");

  async function load() {
    const r = await fetch("/api/ecs", { headers: { ...authHeader() } });
    setList(await r.json());
  }
  useEffect(() => { load() }, []);

  async function add() {
    const r = await fetch("/api/ecs", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify({ title, description: desc, impact })
    });
    if (r.ok) {
      const row = await r.json();
      setList([row, ...list]); setTitle(""); setDesc(""); setImpact("");
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Extracurriculars</h2>
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card-flat space-y-3">
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
          <textarea className="w-full border rounded-lg px-3 py-2" placeholder="Description" value={desc} onChange={e=>setDesc(e.target.value)} />
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Impact (metrics/outcomes)" value={impact} onChange={e=>setImpact(e.target.value)} />
          <button onClick={add} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 w-full">Add EC</button>
        </div>
        <div className="lg:col-span-2 space-y-3">
          {list.map((item) => (
            <div key={item.id} className="card-flat">
              <div className="font-medium">{item.title}</div>
              <div className="text-gray-700">{item.description}</div>
              {item.impact && <div className="text-gray-700 mt-1">Impact: {item.impact}</div>}
            </div>
          ))}
          {list.length === 0 && <div className="text-gray-500 text-sm">No ECs yet.</div>}
        </div>
      </div>
    </div>
  );
}

/* ---------- Counselor ---------- */
function CounselorBlock() {
  const [history, setHistory] = useState([]);
  const [msg, setMsg] = useState("");

  async function load() {
    const r = await fetch("/api/counselor/history", { headers: { ...authHeader() } });
    setHistory(await r.json());
  }
  useEffect(() => { load() }, []);

  async function send() {
    if (!msg.trim()) return;
    const r = await fetch("/api/counselor/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify({ message: msg })
    });
    if (r.ok) { setMsg(""); load(); }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Counselor</h2>
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card-flat space-y-3">
          <textarea className="w-full border rounded-lg px-3 py-2 h-40" value={msg} onChange={e=>setMsg(e.target.value)} placeholder="Ask the AI counselor…" />
          <button onClick={send} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 w-full">Send</button>
        </div>
        <div className="lg:col-span-2 space-y-3">
          {history.map(h => (
            <div key={h.id} className={`p-3 rounded-lg border ${h.role === "user" ? "bg-white border-gray-200" : "bg-gray-50 border-gray-200"}`}>
              <div className="text-xs text-gray-500">{h.role}</div>
              <div className="text-gray-800 whitespace-pre-wrap">{h.message}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Applications ---------- */
function AppsBlock() {
  const [list, setList] = useState([]);
  const [college, setCollege] = useState("");
  const [deadline, setDeadline] = useState("");
  const [status, setStatus] = useState("planning");

  async function load() {
    const r = await fetch("/api/apps", { headers: { ...authHeader() } });
    setList(await r.json());
  }
  useEffect(() => { load() }, []);

  async function add() {
    const r = await fetch("/api/apps", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify({ college, deadline, status })
    });
    if (r.ok) {
      const row = await r.json();
      setList([row, ...list]); setCollege(""); setDeadline(""); setStatus("planning");
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Applications</h2>
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card-flat space-y-3">
          <input className="w-full border rounded-lg px-3 py-2" placeholder="College" value={college} onChange={e=>setCollege(e.target.value)} />
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Deadline (YYYY-MM-DD)" value={deadline} onChange={e=>setDeadline(e.target.value)} />
          <select className="w-full border rounded-lg px-3 py-2" value={status} onChange={e=>setStatus(e.target.value)}>
            {["planning","drafting","submitted","admitted","rejected","waitlisted"].map(s => <option key={s}>{s}</option>)}
          </select>
          <button onClick={add} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 w-full">Add</button>
        </div>
        <div className="lg:col-span-2 space-y-3">
          {list.map(a => (
            <div key={a.id} className="card-flat">
              <div className="font-medium">{a.college}</div>
              <div className="text-gray-700">Deadline: {a.deadline || "—"}</div>
              <div className="text-gray-700">Status: {a.status}</div>
            </div>
          ))}
          {list.length === 0 && <div className="text-gray-500 text-sm">No applications yet.</div>}
        </div>
      </div>
    </div>
  );
}
