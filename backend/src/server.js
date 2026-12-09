import http from "node:http";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { createApp } from "./app.js";

const app = createApp({ allowedOrigins: env.allowedOrigins });
const server = http.createServer(app);

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.info(`${signal} received. Shutting down gracefully...`);

  server.close(async (serverError) => {
    try {
      await disconnectDatabase();
      if (serverError) throw serverError;
      process.exit(0);
    } catch (error) {
      console.error("Shutdown failed:", error);
      process.exit(1);
    }
  });

  setTimeout(() => {
    console.error("Graceful shutdown timed out.");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

try {
  await connectDatabase(env.MONGODB_URI);
  server.listen(env.PORT, () => {
    console.info(`MarketPulse API listening on http://localhost:${env.PORT}`);
    console.info(`Allowed frontend origins: ${env.allowedOrigins.join(", ")}`);
  });
} catch (error) {
  console.error("Unable to start MarketPulse API:", error.message);
  process.exit(1);
}
