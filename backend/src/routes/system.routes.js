import { Router } from "express";
import { z } from "zod";

import env from "../config/env.js";
import { sendSuccess } from "../utils/apiResponse.js";
import validate from "../middlewares/validate.js";

const router = Router();

// Health check
router.get("/health", (req, res) => {
    return sendSuccess(
        res,
        200,
        "EPTMS backend is running",
        {
            environment: env.NODE_ENV,
            timestamp: new Date().toISOString()
        }
    );
});

// Application information
router.get("/info", (req, res) => {
    return sendSuccess(
        res,
        200,
        "Application information",
        {
            name: "Enterprise Project & Task Management System",
            version: "1.0.0",
            architecture: "Modular Monolith",
            database: "MySQL"
        }
    );
});

// Temporary project validation schema
const projectSchema = z.strictObject({
    name: z.string()
        .trim()
        .min(3)
        .max(100),

    description: z.string()
        .trim()
        .max(1000)
        .optional(),

    priority: z.enum([
        "LOW",
        "MEDIUM",
        "HIGH"
    ]).default("MEDIUM")
});

// Temporary development-only validation API
if (env.NODE_ENV === "development") {
    router.post(
        "/test/validation",
        validate(projectSchema),
        (req, res) => {
            return sendSuccess(
                res,
                200,
                "Validation successful",
                req.body
            );
        }
    );
}

export default router;