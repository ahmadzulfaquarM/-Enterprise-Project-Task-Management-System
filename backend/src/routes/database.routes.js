import { Router } from "express";
import db from "../config/prisma.js";
const router = Router();

// Keep the Day 1 liveness route independent of MySQL.
router.get("/ready", async (_req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    // This checks connectivity and access to a migrated table, even before seeding.
    await db.task.findFirst({ select: { id: true } });
    return res.status(200).json({ success: true, message: "Database ready" });
  } catch {
    return res.status(503).json({ success: false, message: "Database unavailable", errors: [] });
  }
});
export default router;
