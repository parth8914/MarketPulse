import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
  MONGODB_URI: z.string().min(1),
  CLIENT_ORIGIN: z.string().min(1),
  JWT_SECRET: z.string().min(32).refine((value) => !value.startsWith("replace-with-"), "Replace the example JWT_SECRET before starting the server"),
  JWT_TTL_SECONDS: z.coerce.number().int().min(300).max(86400).default(3600),
  JWT_ISSUER: z.string().min(1).default("marketpulse-api"),
  JWT_AUDIENCE: z.string().min(1).default("marketpulse-web"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(14).default(12)
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:\n" + parsed.error.issues.map((issue) => "- " + issue.path.join(".") + ": " + issue.message).join("\n"));
  process.exit(1);
}

const allowedOrigins = parsed.data.CLIENT_ORIGIN.split(",").map((value) => value.trim()).filter(Boolean);
if (!allowedOrigins.length || allowedOrigins.includes("*")) {
  console.error("CLIENT_ORIGIN must contain one or more exact origins; wildcard origins are not allowed.");
  process.exit(1);
}
for (const origin of allowedOrigins) {
  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.origin !== origin || parsedOrigin.username || parsedOrigin.password ||
        (parsed.data.NODE_ENV === "production" && parsedOrigin.protocol !== "https:")) throw new Error();
  } catch {
    console.error("CLIENT_ORIGIN entries must be exact origins without paths; production origins must use HTTPS.");
    process.exit(1);
  }
}
if (parsed.data.NODE_ENV === "production" && new Set(parsed.data.JWT_SECRET).size === 1) {
  console.error("JWT_SECRET must not be a repeated-character placeholder.");
  process.exit(1);
}

export const env = Object.freeze({
  ...parsed.data,
  allowedOrigins,
  AUTH_COOKIE_NAME: parsed.data.NODE_ENV === "production" ? "__Host-mp_session" : "mp_session"
});
