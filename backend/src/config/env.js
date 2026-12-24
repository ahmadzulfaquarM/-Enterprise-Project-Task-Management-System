import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
    PORT: z.coerce.number()
        .int()
        .min(1)
        .max(65535)
        .default(5000),

    NODE_ENV: z.enum([
        "development",
        "production",
        "test"
    ]).default("development"),

    CLIENT_URL: z.url()
        .default("http://localhost:5173")
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
    console.error(
        "Invalid environment configuration:",
        result.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message
        }))
    );

    process.exit(1);
}

const env = result.data;

export default env;