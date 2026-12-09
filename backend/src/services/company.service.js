import mongoose from "mongoose";
import Company from "../models/Company.js";
import User from "../models/User.js";
import { httpError } from "../utils/httpError.js";
import { companyAccessKind, canWriteCompanies, canArchiveCompanies } from "./company-access.js";

const isAdmin = (user) => user.role === "Admin";
const isManager = (user) => user.role === "Sales Manager";
const isRep = (user) => user.role === "Sales Representative";
const isMarketing = (user) => user.role === "Marketing Manager";

export async function companyScope(user) {
  const access = companyAccessKind(user.role);
  if (access === "global" || access === "read-only-global") return {};
  if (access === "team") {
    const reports = await User.find({ manager: user._id, isActive: true, role: { $in: ["Sales Representative", "Sales Manager"] } }).select("_id").lean();
    return { assignedTo: { $in: [user._id, ...reports.map((item) => item._id)] } };
  }
  if (access === "assigned") return { assignedTo: user._id };
  throw httpError(403, "You do not have permission to access company records");
}
function ensureObjectId(id) {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, "Invalid company ID");
}
async function findScopedCompany(id, user) {
  ensureObjectId(id);
  const scope = await companyScope(user);
  const company = await Company.findOne({ _id: id, ...scope, isArchived: false });
  if (!company) throw httpError(404, "Company not found");
  return company;
}
function escapeRegex(value) {
  const slash = String.fromCharCode(92);
  const special = ".*+?^" + "$" + "{}()|[]";
  return [...value].map((char) => special.includes(char) || char === slash ? slash + char : char).join("");
}
function validateAssignmentRole(target) {
  if (!target || !target.isActive || !["Sales Representative", "Sales Manager"].includes(target.role)) {
    throw httpError(400, "Company must be assigned to an active sales user");
  }
}
async function canAssignTo(user, targetId) {
  if (isAdmin(user)) return;
  if (isManager(user)) {
    if (String(targetId) === String(user._id)) return;
    const report = await User.findOne({ _id: targetId, manager: user._id, isActive: true });
    if (!report) throw httpError(403, "You can assign companies only to your direct reports");
    return;
  }
  throw httpError(403, "You cannot change company assignment");
}
export async function listCompanies(user, query) {
  const filter = { isArchived: false, ...(await companyScope(user)) };
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: regex }, { industry: regex }, { location: regex }, { website: regex }];
  }
  for (const field of ["industry", "location", "size", "status"]) if (query[field]) filter[field] = query[field];
  if (query.minIntent !== undefined || query.maxIntent !== undefined) {
    filter.intentScore = {};
    if (query.minIntent !== undefined) filter.intentScore.$gte = query.minIntent;
    if (query.maxIntent !== undefined) filter.intentScore.$lte = query.maxIntent;
  }
  const { page, limit } = query;
  const sort = { [query.sortBy]: query.sortOrder === "asc" ? 1 : -1, _id: 1 };
  const [items, total] = await Promise.all([
    Company.find(filter).sort(sort).skip((page - 1) * limit).limit(limit)
      .select("-__v").populate("assignedTo", "name email role").populate("createdBy", "name email").lean(),
    Company.countDocuments(filter)
  ]);
  return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNextPage: page * limit < total, hasPreviousPage: page > 1 } };
}
export async function getCompany(id, user) {
  const company = await findScopedCompany(id, user);
  return company.populate([{ path: "assignedTo", select: "name email role" }, { path: "createdBy", select: "name email" }]);
}
export async function createCompany(input, user) {
  if (!canWriteCompanies(user.role)) throw httpError(403, "You do not have permission to create companies");
  if (isAdmin(user) && !input.assignedTo) throw httpError(400, "Admin must assign the company to an active sales user");
  let assignedTo = user._id;
  if (input.assignedTo) {
    if (isRep(user) && String(input.assignedTo) !== String(user._id)) throw httpError(403, "Sales Representatives can create only records assigned to themselves");
    await canAssignTo(user, input.assignedTo);
    assignedTo = input.assignedTo;
  }
  if (isAdmin(user) || isManager(user)) {
    const target = await User.findById(assignedTo).select("role isActive");
    validateAssignmentRole(target);
  }
  const { assignedTo: _ignored, ...data } = input;
  return Company.create({ ...data, assignedTo, createdBy: user._id });
}
export async function updateCompany(id, input, user) {
  if (!canWriteCompanies(user.role)) throw httpError(403, "You do not have permission to update companies");
  if (isRep(user) && input.assignedTo !== undefined) throw httpError(403, "Sales Representatives cannot reassign companies");
  const company = await findScopedCompany(id, user);
  if (input.assignedTo !== undefined) {
    await canAssignTo(user, input.assignedTo);
    const target = await User.findById(input.assignedTo).select("role isActive");
    validateAssignmentRole(target);
    company.assignedTo = input.assignedTo;
  }
  const { assignedTo: _ignored, ...data } = input;
  Object.assign(company, data);
  await company.save();
  return company;
}
export async function archiveCompany(id, user) {
  if (!canArchiveCompanies(user.role)) throw httpError(403, "Only Admins and Sales Managers can archive companies");
  const company = await findScopedCompany(id, user);
  company.isArchived = true;
  company.archivedAt = new Date();
  company.archivedBy = user._id;
  await company.save();
  return company;
}
