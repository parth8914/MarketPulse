import { taskCreateSchema, taskUpdateSchema, taskStatusSchema, taskQuerySchema, taskIdSchema } from "../validators/task.schemas.js";
import * as service from "../services/task.service.js";
import { httpError } from "../utils/httpError.js";
function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw httpError(400, result.error.issues.map((issue) => issue.message).join(", "));
  return result.data;
}
export async function assignees(req, res) { res.json({ success: true, data: { users: await service.listAssignableUsers(req.user) } }); }
export async function list(req, res) { res.json({ success: true, data: await service.listTasks(req.user, parse(taskQuerySchema, req.query)) }); }
export async function create(req, res) { res.status(201).json({ success: true, data: { task: await service.createTask(parse(taskCreateSchema, req.body), req.user) } }); }
export async function get(req, res) { const { id } = parse(taskIdSchema, req.params); res.json({ success: true, data: { task: await service.getTask(id, req.user) } }); }
export async function update(req, res) { const { id } = parse(taskIdSchema, req.params); res.json({ success: true, data: { task: await service.updateTask(id, parse(taskUpdateSchema, req.body), req.user) } }); }
export async function status(req, res) { const { id } = parse(taskIdSchema, req.params); const { status } = parse(taskStatusSchema, req.body); res.json({ success: true, data: { task: await service.updateTaskStatus(id, status, req.user) } }); }
export async function archive(req, res) { const { id } = parse(taskIdSchema, req.params); res.json({ success: true, data: await service.archiveTask(id, req.user) }); }
