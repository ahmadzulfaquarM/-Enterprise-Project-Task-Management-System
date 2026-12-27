import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import cookieParser from "cookie-parser";
import { z } from "zod";
import env from "../../config/env.js";
import validate from "../../middlewares/validate.js";
import * as c from "./auth.controller.js";
import { authenticate } from "./auth.service.js";

const router = Router();
const credentials = {
  email: z.string().trim().toLowerCase().email().max(191),
  password: z.string().min(12).refine(p => Buffer.byteLength(p,"utf8") <= 72,
    "Password must fit in 72 UTF-8 bytes")
};
const signup = z.strictObject({ ...credentials, name: z.string().trim().min(2).max(100) });
const limit = rateLimit({ windowMs: 900000, limit: 30, standardHeaders: true,
  legacyHeaders: false, message: { success:false, message:"Try again later", errors:[] } });
router.use(cookieParser());
router.use((req,res,next) => {
  res.set("Cache-Control","no-store");
  const origin = req.get("origin");
  if (req.method === "POST" && ((origin && origin !== new URL(env.CLIENT_URL).origin)
      || req.get("X-EPTMS") !== "1")) {
    return res.status(403).json({success:false,message:"Invalid request origin or header",errors:[]});
  }
  next();
});
router.post("/register", limit, validate(signup), c.register);
router.post("/login", limit, validate(z.strictObject(credentials)), c.login);
router.post("/refresh", c.refresh);
router.post("/logout", c.logout);
router.get("/me", authenticate, c.me);
export default router;
