import "dotenv/config";
import { PrismaClient } from "@prisma/client";

// One module instance shares its pool across requests.
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL missing in backend/.env");
const db = new PrismaClient();
export default db;
