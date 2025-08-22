// client/src/components/IdeasForECs.jsx
import { useState } from "react";

export default function IdeasForECs({ promptText, ecsText, content, setContent }) {
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function fetchIdeas() {
    if (!promptText?.trim()) {
      setErr("Add or paste a prompt first.");
      return;
    }
    setLoading(true);
    setErr("");
    setIdeas([]);
    try {
      const res = await fetch("/api/ai/ideas-for-ecs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptText,
          ecs: ecsText ?? "",
        }),
      });
      if (!res.ok) throw new Error("Failed to fetch ideas");
      const data = await res.json(); // { ideas: ["...", "...", "..."] }
      setIdeas(Array.isArray(data.ideas) ? data.ideas : []);
    } catch (e) {
      setErr(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function useIdea(i) {
    // Replace current content with the selected idea as a starting scaffold.
    // If you prefer append, do: setContent((prev) => (prev ? prev + "\n\n" + i : i));
    setContent(i);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={fetchIdeas}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-3 py-2 text-white text-sm font-medium
                     shadow hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
        >
          {loading ? "Finding ideas..." : "Ideas that match your ECs"}
        </button>
        {err ? <span className="text-sm text-red-600">{err}</span> : null}
      </div>

      {ideas.length > 0 && (
        <ul className="divide-y divide-gray-200 rounded-md border border-gray-200 bg-white">
          {ideas.map((idea, idx) => (
            <li key={idx} className="p-3 flex justify-between items-start gap-3">
              <p className="text-sm leading-5 whitespace-normal break-words">{idea}</p>
              <button
                type="button"
                onClick={() => useIdea(idea)}
                className="shrink-0 rounded border px-2 py-1 text-xs font-medium hover:bg-gray-50"
              >
                Use
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
