import express from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { ecs } from "../schema.js";

const router = express.Router();

function requireAuth(req, res, next) {
  if (!req.user?.id) return res.status(401).json({ error: "Unauthorized" });
  next();
}

// GET /api/ecs
router.get("/", requireAuth, async (req, res) => {
  try {
    const rows = await db.select().from(ecs).where(eq(ecs.userId, req.user.id));
    res.json(rows);
  } catch (e) {
    console.error("[ecs/list]", e);
    res.status(500).json({ error: "Failed to list ECs" });
  }
});

// POST /api/ecs
router.post("/", requireAuth, async (req, res) => {
  try {
    const { org = "", role = "", impact = "", location = "", dates = "", hours = "" } = req.body || {};
    const [row] = await db.insert(ecs).values({
      userId: req.user.id,
      org: String(org), role: String(role), impact: String(impact),
      location: String(location), dates: String(dates), hours: String(hours)
    }).returning();
    res.json(row);
  } catch (e) {
    console.error("[ecs/create]", e);
    res.status(500).json({ error: "Failed to create EC" });
  }
});

// PUT /api/ecs/:id
router.put("/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const patch = {};
    for (const k of ["org","role","impact","location","dates","hours"]) {
      if (req.body?.[k] !== undefined) patch[k] = String(req.body[k]);
    }
    const [row] = await db.update(ecs).set(patch).where(eq(ecs.id, id)).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(row);
  } catch (e) {
    console.error("[ecs/update]", e);
    res.status(500).json({ error: "Failed to update EC" });
  }
});

// DELETE /api/ecs/:id
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const del = await db.delete(ecs).where(eq(ecs.id, id)).returning({ id: ecs.id });
    if (!del.length) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true });
  } catch (e) {
    console.error("[ecs/delete]", e);
    res.status(500).json({ error: "Failed to delete EC" });
  }
});

export default router;
