import databaseRoutes from "./database.routes.js";
import { Router } from "express";
import systemRoutes from "./system.routes.js";

const router = Router();

router.use("/", systemRoutes);

router.use("/", databaseRoutes);

export default router;