import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { users } from "../schema.js";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

const signToken = (u) =>
  jwt.sign({ id: u.id, email: u.email, name: u.name }, JWT_SECRET, { expiresIn: "7d" });

// Debug: env & db
router.get("/_debug/env", (_req, res) => {
  res.json({
    NETLIFY_DATABASE_URL: process.env.NETLIFY_DATABASE_URL ? "set" : "missing",
    NEON_DATABASE_URL: process.env.NEON_DATABASE_URL ? "set" : "missing",
    NODE_ENV: process.env.NODE_ENV,
  });
});

router.get("/_debug/db", async (_req, res) => {
  try {
    const rows = await db.select().from(users).limit(1);
    res.json({ ok: true, sample: rows });
  } catch (e) {
    console.error("[auth/_debug/db]", e);
    res.status(500).json({ ok: false, error: e.message });
  }
});

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name = "", email = "", password = "" } = req.body || {};
    const cleanName = String(name).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    if (!cleanName || !cleanEmail || !password || password.length < 6) {
      return res.status(400).json({ error: "Name, valid email, and password (6+ chars) are required." });
    }

    const existing = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);
    if (existing.length) return res.status(409).json({ error: "Email already registered." });

    const passwordHash = await bcrypt.hash(password, 10);
    const [inserted] = await db
      .insert(users)
      .values({ name: cleanName, email: cleanEmail, passwordHash })
      .returning({ id: users.id, name: users.name, email: users.email });

    const token = signToken(inserted);
    res.json({ token, user: inserted });
  } catch (e) {
    console.error("[auth/register]", e);
    res.status(500).json({ error: "Registration failed." });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email = "", password = "" } = req.body || {};
    const cleanEmail = String(email).trim().toLowerCase();

    const [user] = await db.select().from(users).where(eq(users.email, cleanEmail)).limit(1);
    if (!user) return res.status(401).json({ error: "Invalid credentials." });

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials." });

    const token = signToken(user);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (e) {
    console.error("[auth/login]", e);
    res.status(500).json({ error: "Login failed" });
  }
});

export default router;
