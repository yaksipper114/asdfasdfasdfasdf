import { Router } from "express";
import OpenAI from "openai";

const router = Router();

function demoResponse(reason = "fallback") {
  return {
    score: 7.6,
    feedback: [
      "Open with a decisive moment; trim generic setup.",
      "Quantify outcomes (metrics, people helped, hours saved).",
      "Tie your motivation to the target program in one tight sentence."
    ],
    rewritten_intro:
      "The recycling bin did not overflow because people stopped caring; it overflowed because no one owned the problem. Watching our custodians pull plastic from paper by hand, I started building a low-cost robot arm to sort materials in real time. Early prototypes failed, but each iteration brought me closer to a working solution—and to the kind of engineer I want to become.",
    note: `AI ${reason}`
  };
}

/** Essay preview */
router.post("/essay-preview", async (req, res) => {
  const { essay } = req.body || {};
  if (!essay || String(essay).trim().length < 50) {
    return res.status(400).json({ error: "Please paste at least ~50 characters." });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.json(demoResponse("disabled (no API key)"));
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const system =
      "You are an elite US college admissions coach. Output STRICT JSON only with keys: score (0-10 number), feedback (array of 3 short strings), rewritten_intro (2-3 sentence string).";
    const user = `Essay:\n${essay}\n\nReturn JSON only.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user }
      ],
      temperature: 0.4,
      response_format: { type: "json_object" }
    });

    const raw = completion?.choices?.[0]?.message?.content?.trim();
    let parsed;
    try {
      parsed = JSON.parse(raw || "{}");
    } catch {
      return res.json(demoResponse("non-json"));
    }

    if (
      typeof parsed?.score !== "number" ||
      !Array.isArray(parsed?.feedback) ||
      typeof parsed?.rewritten_intro !== "string"
    ) {
      return res.json(demoResponse("invalid-shape"));
    }

    parsed.score = Math.max(0, Math.min(10, Number(parsed.score)));
    return res.json(parsed);
  } catch (err) {
    const status = err?.status || err?.response?.status;
    const data = err?.response?.data;
    console.error("[/api/ai/essay-preview] OpenAI error:", { status, data, message: err?.message });
    return res.json(demoResponse("error"));
  }
});

/** NEW: SmartFrame suggestions (your client calls /api/ai/smart-frame) */
router.post("/smart-frame", async (req, res) => {
  try {
    const { title = "", organization = "", impact = "", time = "", n = 5 } = req.body || {};
    const raw = [title, organization, impact, time].join("").trim();
    if (!raw) return res.status(400).json({ error: "Need some activity info to improve." });

    if (!process.env.OPENAI_API_KEY) {
      return res.json({ suggestions: [] });
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "Return STRICT JSON {\"suggestions\": string[3..6]} — each ≤150 chars and concrete/impact-focused." },
        { role: "user", content:
          `Title: ${title}\nOrg: ${organization}\nTime: ${time}\nImpact:\n${impact}\n\nJSON only.` }
      ],
    });

    let out = {};
    try { out = JSON.parse(completion.choices?.[0]?.message?.content || "{}"); } catch {}
    const suggestions = Array.isArray(out.suggestions) ? out.suggestions : [];
    return res.json({ suggestions: suggestions.slice(0, Math.max(3, Math.min(n, 6))) });
  } catch (e) {
    console.error("[/api/ai/smart-frame]", e);
    res.status(500).json({ error: "AI SmartFrame failed." });
  }
});

/** Ideas that match your ECs */
router.post("/ideas-for-ecs", async (req, res) => {
  const { prompt, ecs } = req.body || {};
  if (!prompt || String(prompt).trim().length < 10) {
    return res.status(400).json({ error: "Please provide a valid prompt." });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.json({ ideas: [] });
  }

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const system = `You are an admissions brainstorming assistant. 
Return exactly 3 distinct, concise idea starters that connect a student's extracurriculars to the given college prompt. 
Rules:
- Each idea must be <= 40 words.
- Avoid clichés.
- Make the 3 ideas very different angles.
- Output STRICT JSON ONLY: {"ideas":["...","...","..."]}`;

    let ecsSummary = "";
    if (Array.isArray(ecs) && ecs.length) {
      ecsSummary = ecs.map(e => {
        if (typeof e === "string") return e;
        if (e.role || e.org || e.name) {
          return [e.role, e.org || e.name].filter(Boolean).join(" - ");
        }
        return JSON.stringify(e);
      }).join("; ");
    }

    const user = `COLLEGE PROMPT:\n${prompt}\n\nEXTRACURRICULARS:\n${ecsSummary || "(none provided)"}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user }
      ],
      temperature: 0.7,
      response_format: { type: "json_object" },
      max_tokens: 400,
    });

    const raw = completion?.choices?.[0]?.message?.content?.trim();
    let parsed;
    try {
      parsed = JSON.parse(raw || "{}");
    } catch {
      parsed = { ideas: raw?.split("\n").filter(Boolean).slice(0, 3) || [] };
    }

    if (!Array.isArray(parsed?.ideas)) {
      return res.json({ ideas: [] });
    }
    return res.json({ ideas: parsed.ideas.slice(0, 3) });
  } catch (err) {
    const status = err?.status || err?.response?.status;
    const data = err?.response?.data;
    console.error("[/api/ai/ideas-for-ecs] OpenAI error:", { status, data, message: err?.message });
    return res.json({ ideas: [] });
  }
});

export default router;
