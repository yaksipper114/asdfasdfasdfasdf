import express from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { applications } from "../schema.js";

const router = express.Router();

function requireAuth(req, res, next) {
  if (!req.user?.id) return res.status(401).json({ error: "Unauthorized" });
  next();
}

// GET /api/apps
router.get("/", requireAuth, async (req, res) => {
  try {
    const rows = await db.select().from(applications).where(eq(applications.userId, req.user.id));
    res.json(rows.map(a => ({
      id: a.id, college: a.college, status: a.status, deadline: a.deadline
    })));
  } catch (e) {
    console.error("[apps/list]", e);
    res.status(500).json({ error: "Failed to list applications" });
  }
});

// POST /api/apps
router.post("/", requireAuth, async (req, res) => {
  try {
    const { college = "", status = "drafting", deadline = "" } = req.body || {};
    const [row] = await db.insert(applications).values({
      userId: req.user.id,
      college: String(college).trim(),
      status: String(status).trim().toLowerCase() === "submitted" ? "submitted" : "drafting",
      deadline: String(deadline)
    }).returning();
    res.json(row);
  } catch (e) {
    console.error("[apps/create]", e);
    res.status(500).json({ error: "Failed to create application" });
  }
});

// GET /api/apps/:id
router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [row] = await db.select().from(applications).where(eq(applications.id, id)).limit(1);
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(row);
  } catch (e) {
    console.error("[apps/get]", e);
    res.status(500).json({ error: "Failed to load application" });
  }
});

// PUT /api/apps/:id
router.put("/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const patch = {};
    if (req.body.college !== undefined) patch.college = String(req.body.college).trim();
    if (req.body.status !== undefined) patch.status =
      (String(req.body.status).trim().toLowerCase() === "submitted" ? "submitted" : "drafting");
    if (req.body.deadline !== undefined) patch.deadline = String(req.body.deadline);

    const [row] = await db.update(applications).set(patch).where(eq(applications.id, id)).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(row);
  } catch (e) {
    console.error("[apps/update]", e);
    res.status(500).json({ error: "Failed to update application" });
  }
});

// DELETE /api/apps/:id
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const del = await db.delete(applications).where(eq(applications.id, id)).returning({ id: applications.id });
    if (!del.length) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true });
  } catch (e) {
    console.error("[apps/delete]", e);
    res.status(500).json({ error: "Failed to delete application" });
  }
});

// OPTIONAL: stub so client’s /api/apps/:id/drafts doesn’t 500
router.get("/:id/drafts", requireAuth, async (_req, res) => {
  res.json([]); // TODO: replace with real drafts table later
});

export default router;
