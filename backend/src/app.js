import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/users.routes.js";
import companyRoutes from "./routes/companies.routes.js";
import contactRoutes from "./routes/contacts.routes.js";
import leadRoutes from "./routes/leads.routes.js";
import activityRoutes from "./routes/activities.routes.js";
import campaignRoutes from "./routes/campaigns.routes.js";
import analyticsRoutes from "./routes/analytics.routes.js";
import taskRoutes from "./routes/tasks.routes.js";
import notificationRoutes from "./routes/notifications.routes.js";
import { notFoundHandler } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { env } from "./config/env.js";

export function createApp({ allowedOrigins = env.allowedOrigins, trustProxyHops = env.TRUST_PROXY_HOPS } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", trustProxyHops);
  app.use(helmet());

  const appCors = cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(Object.assign(new Error("Origin is not allowed by CORS"), { statusCode: 403 }));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Accept", "X-CSRF-Token"],
    credentials: true
  });
  const trackingCors = cors({
    origin: true, credentials: false, methods: ["POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Accept"]
  });

  app.use((req, res, next) => req.path.startsWith("/api/activities/tracking/") ? trackingCors(req, res, next) : appCors(req, res, next));
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));
  app.use(cookieParser());
  if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

  app.use("/api/health", healthRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/companies", companyRoutes);
  app.use("/api/contacts", contactRoutes);
  app.use("/api/leads", leadRoutes);
  app.use("/api/activities", activityRoutes);
  app.use("/api/campaigns", campaignRoutes);
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/tasks", taskRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
