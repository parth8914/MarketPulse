import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";

const STATUSES = ["Pending", "In Progress", "Completed", "Cancelled"];
export default function TaskListPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", assignedTo: user?.id || "", dueDate: "", company: "", lead: "" });
  const load = useCallback(async () => {
    setLoading(true);
    try { const [response, users] = await Promise.all([apiRequest("/api/tasks?limit=100"), apiRequest("/api/tasks/assignees")]); setTasks(response.data.items || []); setAssignees(users.data.users || []); setError(""); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  async function createTask(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await apiRequest("/api/tasks", { method: "POST", body: JSON.stringify({
        ...form, dueDate: new Date(form.dueDate).toISOString(),
        company: form.company || null, lead: form.lead || null
      }) });
      setForm((current) => ({ ...current, title: "", description: "", dueDate: "", company: "", lead: "" }));
      await load();
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }
  async function changeStatus(task, status) {
    try {
      const response = await apiRequest(`/api/tasks/${task._id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setTasks((current) => current.map((item) => item._id === task._id ? response.data.task : item));
    } catch (err) { setError(err.message); }
  }
  async function archive(task) {
    if (!window.confirm("Archive this task?")) return;
    try { await apiRequest(`/api/tasks/${task._id}`, { method: "DELETE" }); setTasks((current) => current.filter((item) => item._id !== task._id)); }
    catch (err) { setError(err.message); }
  }
  return <main className="page-shell task-page">
    <div className="page-heading"><div><p className="eyebrow">WORK MANAGEMENT</p><h1>Tasks</h1><p>Assign follow-ups, track progress, and stay ahead of due dates.</p></div><button type="button" onClick={load}>Refresh</button></div>
    <section className="panel task-create-panel"><h2>Create a task</h2>
      <form className="task-form" onSubmit={createTask}>
        <label>Title<input required minLength="3" maxLength="180" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Follow up with potential customer"/></label>
        <label>Assign to<select required value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}><option value="">Select an assignee</option>{assignees.map((person) => <option key={person.id} value={person.id}>{person.name} · {person.role}</option>)}</select></label>
        <label>Due date<input required type="datetime-local" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })}/></label>
        <label>Description<textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength="3000"/></label>
        <div className="task-form-links"><label>Company ID (optional)<input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })}/></label><label>Lead ID (optional)<input value={form.lead} onChange={(e) => setForm({ ...form, lead: e.target.value })}/></label></div>
        <button type="submit" disabled={saving}>{saving ? "Creating…" : "Create task"}</button>
      </form>
    </section>
    {error && <p className="form-error" role="alert">{error}</p>}
    <section className="task-list-section"><div className="section-heading"><h2>Task board</h2><span>{tasks.length} tasks</span></div>
      {loading ? <p>Loading tasks…</p> : !tasks.length ? <div className="panel empty-state">No tasks yet. Create your first follow-up above.</div> :
        <div className="task-list">{tasks.map((task) => <article className="panel task-card" key={task._id}>
          <div className="task-card-main"><div className="task-card-title"><h3>{task.title}</h3><span className={`task-status status-${(task.effectiveStatus || task.status).toLowerCase().replace(" ", "-")}`}>{task.effectiveStatus || task.status}</span></div>
            {task.description && <p>{task.description}</p>}
            <div className="task-meta"><span>Due {new Date(task.dueDate).toLocaleString()}</span><span>Assigned: {task.assignedTo?.name || "User"}</span>{task.company?.name && <span>{task.company.name}</span>}{task.lead?.name && <span>Lead: {task.lead.name}</span>}</div>
          </div>
          <div className="task-actions"><select aria-label={`Status for ${task.title}`} value={task.status} disabled={["Completed", "Cancelled"].includes(task.status)} onChange={(e) => changeStatus(task, e.target.value)}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select>{(user?.role === "Admin" || user?.role === "Sales Manager" || String(task.createdBy?._id || task.createdBy) === String(user?.id)) && <button className="button-quiet" type="button" onClick={() => archive(task)}>Archive</button>}</div>
        </article>)}</div>}
    </section>
  </main>;
}
