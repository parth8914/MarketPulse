import http from "node:http";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { createApp } from "./app.js";
import { initializeSocketServer, closeSocketServer } from "./realtime/socket.js";
import { runDueTaskReminders } from "./services/task.service.js";
import Notification from "./models/Notification.js";
import Activity from "./models/Activity.js";

const app = createApp({ allowedOrigins: env.allowedOrigins });
const server = http.createServer(app);
initializeSocketServer(server, { allowedOrigins: env.allowedOrigins });
let reminderTimer = null;

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.info(`${signal} received. Shutting down gracefully...`);

  if (reminderTimer) clearInterval(reminderTimer);
  closeSocketServer();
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
  console.info("MongoDB URI diagnostic:", {
  present: Boolean(env.MONGODB_URI),
  startsWithMongoDB: env.MONGODB_URI?.startsWith("mongodb://"),
  startsWithMongoDBSRV: env.MONGODB_URI?.startsWith("mongodb+srv://"),
  length: env.MONGODB_URI?.length
});

  await connectDatabase(env.MONGODB_URI);
  // Ensure the unique dedupe index exists before accepting notification-producing traffic.
  await Promise.all([Notification.createIndexes(), Activity.createIndexes()]);
  await runDueTaskReminders().catch((error) => console.error("Initial task reminder scan failed:", error));
  reminderTimer = setInterval(() => runDueTaskReminders().catch((error) => console.error("Task reminder scan failed:", error)), 5 * 60 * 1000);
  reminderTimer.unref();
  server.listen(env.PORT, () => {
    console.info(`MarketPulse API listening on http://localhost:${env.PORT}`);
    console.info(`Allowed frontend origins: ${env.allowedOrigins.join(", ")}`);
  });
} catch (error) {
  console.error("Unable to start MarketPulse API:", error.message);
  process.exit(1);
}
