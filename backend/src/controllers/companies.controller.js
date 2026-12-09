import { companyCreateSchema, companyUpdateSchema, companyIdSchema, companyListQuerySchema } from "../validators/company.schemas.js";
import { listCompanies, getCompany, createCompany, updateCompany, archiveCompany } from "../services/company.service.js";
import { httpError } from "../utils/httpError.js";

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw httpError(400, result.error.issues.map((issue) => issue.message).join(", "));
  return result.data;
}
export async function listCompaniesController(req, res) {
  const query = parse(companyListQuerySchema, req.query);
  res.json({ success: true, data: await listCompanies(req.user, query) });
}
export async function createCompanyController(req, res) {
  const input = parse(companyCreateSchema, req.body);
  const company = await createCompany(input, req.user);
  res.status(201).json({ success: true, data: { company } });
}
export async function getCompanyController(req, res) {
  const { id } = parse(companyIdSchema, req.params);
  res.json({ success: true, data: { company: await getCompany(id, req.user) } });
}
export async function updateCompanyController(req, res) {
  const { id } = parse(companyIdSchema, req.params);
  const input = parse(companyUpdateSchema, req.body);
  res.json({ success: true, data: { company: await updateCompany(id, input, req.user) } });
}
export async function archiveCompanyController(req, res) {
  const { id } = parse(companyIdSchema, req.params);
  const company = await archiveCompany(id, req.user);
  res.json({ success: true, message: "Company archived; historical references remain intact", data: { company } });
}
