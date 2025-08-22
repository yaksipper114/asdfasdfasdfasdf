import express from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { commonEssays } from "../schema.js";

const router = express.Router();

function requireAuth(req, res, next) {
  if (!req.user?.id) return res.status(401).json({ error: "Unauthorized" });
  next();
}

// GET /api/common-essay
router.get("/", requireAuth, async (req, res) => {
  try {
    const [row] = await db
      .select()
      .from(commonEssays)
      .where(eq(commonEssays.userId, req.user.id))
      .limit(1);

    res.json(row || { prompt: "", content: "", updatedAt: null });
  } catch (err) {
    console.error("[common-essay/get]", err);
    res.status(500).json({ error: "Failed to load common essay" });
  }
});

// PUT /api/common-essay
router.put("/", requireAuth, async (req, res) => {
  try {
    const { prompt = "", content = "" } = req.body || {};
    const now = new Date().toISOString();

    const [row] = await db
      .insert(commonEssays)
      .values({ userId: req.user.id, prompt, content, updatedAt: now })
      .onConflictDoUpdate({
        target: commonEssays.userId,
        set: { prompt, content, updatedAt: now },
      })
      .returning();

    res.json({ ok: true, ...row });
  } catch (err) {
    console.error("[common-essay/put]", err);
    res.status(500).json({ error: "Failed to save common essay" });
  }
});

export default router;
