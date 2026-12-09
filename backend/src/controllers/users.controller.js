import { z } from "zod";
import User, { ROLES } from "../models/User.js";
import { httpError } from "../utils/httpError.js";

export async function listUsers(req, res) {
  const users = await User.find().sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, data: { users: users.map((user) => user.toSafeJSON()) } });
}

export async function changeUserRole(req, res) {
  const parsed = z.object({ role: z.enum(ROLES) }).strict().safeParse(req.body);
  if (!parsed.success) throw httpError(400, "A valid role is required");
  if (req.params.id === req.user.id && parsed.data.role !== "Admin") {
    throw httpError(400, "You cannot remove your own Admin role");
  }
  const user = await User.findByIdAndUpdate(req.params.id, { role: parsed.data.role }, { new: true, runValidators: true });
  if (!user) throw httpError(404, "User not found");
  res.json({ success: true, data: { user: user.toSafeJSON() } });
}
