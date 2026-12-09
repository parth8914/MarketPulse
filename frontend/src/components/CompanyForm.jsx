import { useEffect, useState } from "react";

const blank = { name: "", website: "", industry: "", location: "", size: "Small", status: "Prospect", employeeCount: "", annualRevenue: "" };
export default function CompanyForm({ initialValue, canAssign = false, onSubmit, onCancel, busy = false }) {
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!initialValue) return;
    setForm({ ...blank, ...initialValue,
      assignedTo: typeof initialValue.assignedTo === "object" ? initialValue.assignedTo?._id || "" : initialValue.assignedTo || "",
      employeeCount: initialValue.employeeCount ?? "", annualRevenue: initialValue.annualRevenue ?? ""
    });
  }, [initialValue]);
  function change(event) { setForm((current) => ({ ...current, [event.target.name]: event.target.value })); }
  async function submit(event) {
    event.preventDefault(); setError("");
    const payload = { ...form, employeeCount: form.employeeCount === "" ? null : Number(form.employeeCount), annualRevenue: form.annualRevenue === "" ? null : Number(form.annualRevenue) };
    delete payload.intentScore; delete payload.intentLevel; delete payload.createdBy; delete payload.isArchived; delete payload.archivedAt; delete payload.archivedBy; delete payload._id; delete payload.createdAt; delete payload.updatedAt;
    if (!canAssign || !payload.assignedTo) delete payload.assignedTo;
    try { await onSubmit(payload); } catch (e) { setError(e.message || "Unable to save company"); }
  }
  return <form className="company-form" onSubmit={submit}>
    <label>Company name<input name="name" value={form.name} onChange={change} minLength="2" maxLength="160" required /></label>
    <label>Website<input name="website" type="url" value={form.website || ""} onChange={change} placeholder="https://example.com" /></label>
    <label>Industry<input name="industry" value={form.industry} onChange={change} maxLength="100" required /></label>
    <label>Location<input name="location" value={form.location} onChange={change} maxLength="160" required /></label>
    <label>Company size<select name="size" value={form.size} onChange={change}><option>Small</option><option>Medium</option><option>Large</option></select></label>
    <label>Status<select name="status" value={form.status} onChange={change}><option>Prospect</option><option>Customer</option><option>Inactive</option></select></label>
    <label>Employee count<input name="employeeCount" type="number" min="0" step="1" value={form.employeeCount} onChange={change} /></label>
    <label>Annual revenue<input name="annualRevenue" type="number" min="0" step="0.01" value={form.annualRevenue} onChange={change} /></label>
    {canAssign && <label>Assign to user ID<input name="assignedTo" value={form.assignedTo || ""} onChange={change} placeholder="24-character user ID" /></label>}
    <p className="form-hint">Intent score is calculated by MarketPulse and cannot be edited here.</p>
    {error && <p role="alert" className="form-error">{error}</p>}
    <div className="form-actions"><button disabled={busy}>{busy ? "Saving…" : "Save company"}</button><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button></div>
  </form>;
}
