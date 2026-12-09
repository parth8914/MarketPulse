import dotenv from "dotenv";
import { z } from "zod";
dotenv.config();
const schema=z.object({
 NODE_ENV:z.enum(["development","test","production"]).default("development"),
 PORT:z.coerce.number().int().min(1).max(65535).default(5000),
 MONGODB_URI:z.string().min(1),
 CLIENT_ORIGIN:z.string().min(1),
 JWT_SECRET:z.string().min(32,"JWT_SECRET must contain at least 32 characters").refine(v=>!v.startsWith("replace-with-"),"Replace the example JWT_SECRET before starting the server"),
 JWT_TTL_SECONDS:z.coerce.number().int().min(300).max(86400).default(3600),
 JWT_ISSUER:z.string().min(1).default("marketpulse-api"),
 JWT_AUDIENCE:z.string().min(1).default("marketpulse-web"),
 BCRYPT_ROUNDS:z.coerce.number().int().min(10).max(14).default(12)
});
const parsed=schema.safeParse(process.env);
if(!parsed.success){console.error("Invalid environment configuration:\n"+parsed.error.issues.map(i=>"- "+i.path.join(".")+": "+i.message).join("\n"));process.exit(1)}
const allowedOrigins=parsed.data.CLIENT_ORIGIN.split(",").map(x=>x.trim()).filter(Boolean);
if(allowedOrigins.includes("*")){console.error("CLIENT_ORIGIN must not contain wildcard origins.");process.exit(1)}
export const env=Object.freeze({...parsed.data,allowedOrigins,AUTH_COOKIE_NAME:parsed.data.NODE_ENV==="production"?"__Host-mp_session":"mp_session"});
