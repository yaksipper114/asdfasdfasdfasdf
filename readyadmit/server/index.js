// server/index.js (ESM, Netlify Functions compatible + local dev)

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";

// ---- ROUTES ----
import authRoutes from "./routes/auth.js";
import applicationsRoutes from "./routes/applications.js";
import ecsRoutes from "./routes/ecs.js";
import opportunitiesRoutes from "./routes/opportunities.js"; // exports /search
import aiRoutes from "./routes/ai.js";
// make sure the filename & casing match your file (Linux is case-sensitive):
import commonEssayRoutes from "./routes/commonEssay.js"; // <-- if your file is commonessay.js

dotenv.config();

// ---- JWT ----
let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  JWT_SECRET = crypto.randomBytes(32).toString("hex");
  console.warn("[WARN] JWT_SECRET is not set. Using ephemeral secret (tokens reset on cold starts).");
}
export const signToken = (user) =>
  jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: "7d" });

// ---- App factory ----
export default function createApp() {
  const app = express();

  app.use(cors());
  app.options("*", cors());
  app.use(express.json({ limit: "5mb" }));

  // Attach req.user if Authorization: Bearer <jwt> is present
  app.use((req, _res, next) => {
    const hdr = req.headers.authorization || "";
    const m = hdr.match(/^Bearer\s+(.+)$/i);
    if (m) {
      try {
        const payload = jwt.verify(m[1], JWT_SECRET);
        req.user = { id: payload.id, email: payload.email, name: payload.name };
      } catch {
        // ignore invalid/expired tokens; user stays unauthenticated
      }
    }
    next();
  });

  // Health
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
  });

  // Mount routers
  app.use("/api/auth", authRoutes);
  app.use("/api/apps", applicationsRoutes);
  app.use("/api/ecs", ecsRoutes);

  // IMPORTANT: mount at /api/opps to match client fetch(`/api/opps/search?...`)
  app.use("/api/opps", opportunitiesRoutes);

  app.use("/api/ai", aiRoutes);
  app.use("/api/common-essay", commonEssayRoutes);

  // 404 for unknown /api routes
  app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

  // Error handler (keep last)
  app.use((err, req, res, _next) => {
    console.error(`[err] ${req.method} ${req.originalUrl}`, err);
    if (res.headersSent) return;
    res.status(500).json({ error: err?.message || "Server error" });
  });

  return app;
}

// Local dev: `node server/index.js`
if (import.meta.url === `file://${process.argv[1]}`) {
  const app = createApp();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`API running at http://localhost:${PORT}`);
  });
}
