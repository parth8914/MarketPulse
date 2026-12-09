import mongoose from "mongoose";
import { env } from "../src/config/env.js";
import User from "../src/models/User.js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run promote-admin -- user@example.com");
  process.exit(1);
}
try {
  await mongoose.connect(env.MONGODB_URI);
  const user = await User.findOneAndUpdate({ email }, { role: "Admin" }, { new: true, runValidators: true });
  if (!user) throw new Error("User not found. Register the account first.");
  console.info(`${user.email} is now an Admin.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
