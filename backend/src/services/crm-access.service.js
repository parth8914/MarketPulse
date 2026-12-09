import mongoose from "mongoose";
import User from "../models/User.js";
import Company from "../models/Company.js";
import { httpError } from "../utils/httpError.js";

export const isSalesRole = (role) => ["Admin", "Sales Manager", "Sales Representative"].includes(role);
export async function salesScope(user) {
  if (user.role === "Admin") return {};
  if (user.role === "Sales Manager") {
    const reports = await User.find({ manager: user._id, isActive: true, role: { $in: ["Sales Representative", "Sales Manager"] } }).select("_id").lean();
    return { $in: [user._id, ...reports.map((item) => item._id)] };
  }
  if (user.role === "Sales Representative") return user._id;
  throw httpError(403, "You do not have permission to access sales records");
}
export async function assertCompanyAccess(companyId, user) {
  if (!mongoose.isValidObjectId(companyId)) throw httpError(400, "Invalid company ID");
  const company = await Company.findOne({ _id: companyId, isArchived: false }).select("_id assignedTo website websiteTrackingKeyHash");
  if (!company) throw httpError(400, "Company does not exist or is archived");
  if (user.role === "Admin") return company;
  const scope = await salesScope(user);
  const allowed = Array.isArray(scope.$in) ? scope.$in.some((id) => String(id) === String(company.assignedTo)) : String(scope) === String(company.assignedTo);
  if (!allowed) throw httpError(403, "You cannot access this company");
  return company;
}
export async function assertEligibleAssignee(assignedTo, user) {
  if (!mongoose.isValidObjectId(assignedTo)) throw httpError(400, "Invalid assignee ID");
  const target = await User.findById(assignedTo).select("_id role isActive manager");
  if (!target || !target.isActive || !["Sales Manager", "Sales Representative"].includes(target.role)) {
    throw httpError(400, "Assignee must be an active Sales Manager or Sales Representative");
  }
  if (user.role === "Admin") return target;
  if (user.role === "Sales Manager") {
    const isSelf = String(target._id) === String(user._id);
    const isReport = String(target.manager || "") === String(user._id);
    if (!isSelf && !isReport) throw httpError(403, "You can assign records only to yourself or your direct reports");
    return target;
  }
  if (user.role === "Sales Representative" && String(target._id) === String(user._id)) return target;
  throw httpError(403, "You cannot assign records to this user");
}
export function canManageRecord(record, user) {
  if (user.role === "Admin") return true;
  if (user.role === "Sales Manager") return true; // Caller must first apply team-scoped query.
  return user.role === "Sales Representative" && String(record.assignedTo) === String(user._id);
}
