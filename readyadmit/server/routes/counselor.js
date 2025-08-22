import { Router } from "express";
import OpenAI from "openai";
import { readCounselor, writeCounselor } from "../utils/store.js";

const router = Router();

function requireAuth(req, res, next) {
  if (!req.user?.id) return res.status(401).json({ error: "Unauthorized" });
  next();
}

router.get("/history", requireAuth, (req, res) => {
  const history = readCounselor().filter(m => m.userId === req.user.id);
  res.json(history.sort((a,b)=> a.id - b.id));
});

router.post("/ask", requireAuth, async (req, res) => {
  const { message = "" } = req.body || {};
  const all = readCounselor();
  const pushMsg = (role, msg) => {
    const row = { id: Date.now() + Math.random(), userId: req.user.id, role, message: msg, ts: Date.now() };
    all.push(row); return row;
  };

  pushMsg("user", message);

  let reply = "Focus depth over breadth; quantify outcomes; tie motivation to the program.";
  if (process.env.OPENAI_API_KEY) {
    try {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const resp = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are a concise, practical college admissions counselor." },
          { role: "user", content: message }
        ],
        temperature: 0.4
      });
      reply = resp?.choices?.[0]?.message?.content?.trim() || reply;
    } catch (e) {}
  }
  const row = pushMsg("assistant", reply);
  writeCounselor(all);
  res.json({ reply, row });
});

export default router;
