import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import env from "./config/env.js";
import apiRoutes from "./routes/index.js";

import notFound from "./middlewares/notFound.js";
import errorHandler from "./middlewares/errorHandler.js";

const app = express();

// Global middleware
app.use(helmet());

app.use(cors({
    credentials: true, origin: env.CLIENT_URL
}));

app.use(morgan("dev"));

app.use(express.json({
    limit: "1mb"
}));

// Root route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to EPTMS API"
    });
});

// Central API router
app.use("/api/v1", apiRoutes);

// Handle unmatched routes
app.use(notFound);

// Global error handler
app.use(errorHandler);

export default app;