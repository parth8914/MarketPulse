import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import CompanyForm from "../components/CompanyForm.jsx";
import ActivityTimeline from "../components/ActivityTimeline.jsx";

export default function CompanyDetailsPage() {
  const { id } = useParams(); const navigate = useNavigate(); const { user } = useAuth();
  const [company, setCompany] = useState(null); const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [busy, setBusy] = useState(false); const [siteKey, setSiteKey] = useState(""); const [keyError, setKeyError] = useState("");
  const canEdit = ["Admin", "Sales Manager", "Sales Representative"].includes(user?.role);
  const canArchive = ["Admin", "Sales Manager"].includes(user?.role);
  const canManageTracking = ["Admin", "Sales Manager"].includes(user?.role);
  async function load() { setLoading(true); try { const r = await apiRequest("/api/companies/" + id); setCompany(r.data.company); } catch (e) { setError(e.message); } finally { setLoading(false); } }
  useEffect(() => { load(); }, [id]);
  async function save(payload) { setBusy(true); try { const r = await apiRequest("/api/companies/" + id, { method: "PUT", body: JSON.stringify(payload) }); setCompany(r.data.company); setEditing(false); } finally { setBusy(false); } }
  async function issueTrackingKey() { setBusy(true); setKeyError(""); setSiteKey(""); try { const r = await apiRequest("/api/activities/companies/" + id + "/tracking-key", { method: "POST" }); setSiteKey(r.data.siteKey); } catch (e) { setKeyError(e.message); } finally { setBusy(false); } }
  async function archive() { if (!window.confirm("Archive this company? Historical relationships will be preserved.")) return; setBusy(true); try { await apiRequest("/api/companies/" + id, { method: "DELETE" }); navigate("/companies"); } catch (e) { setError(e.message); } finally { setBusy(false); } }
  if (loading) return <main className="content-shell"><p>Loading company…</p></main>;
  if (error && !company) return <main className="content-shell"><p role="alert" className="form-error">{error}</p><Link to="/companies">Back to companies</Link></main>;
  return <main className="content-shell">
    <p><Link to="/companies">← Companies</Link></p>
    <div className="page-heading"><div><p className="eyebrow">COMPANY PROFILE</p><h1>{company.name}</h1><p className="intro">{company.industry} · {company.location}</p></div>
      <div className="form-actions">{canEdit && <button onClick={() => setEditing(v => !v)}>{editing ? "Cancel edit" : "Edit"}</button>}{canArchive && <button className="danger-button" disabled={busy} onClick={archive}>Archive</button>}</div>
    </div>
    {error && <p role="alert" className="form-error">{error}</p>}
    {editing ? <section className="panel"><CompanyForm initialValue={company} canAssign={["Admin", "Sales Manager"].includes(user?.role)} onSubmit={save} onCancel={() => setEditing(false)} busy={busy} /></section> :
      <section className="panel detail-grid">
        <div><span>Website</span><strong>{company.website || "—"}</strong></div><div><span>Company size</span><strong>{company.size}</strong></div><div><span>Status</span><strong>{company.status}</strong></div>
        <div><span>Employees</span><strong>{company.employeeCount ?? "—"}</strong></div><div><span>Annual revenue</span><strong>{company.annualRevenue ?? "—"}</strong></div>
        <div><span>Assigned to</span><strong>{company.assignedTo?.name || "—"}</strong></div><div><span>Intent score</span><strong>{company.intentScore}/100 · {company.intentLevel}</strong></div>
        <div><span>Created</span><strong>{new Date(company.createdAt).toLocaleString()}</strong></div><div><span>Last updated</span><strong>{new Date(company.updatedAt).toLocaleString()}</strong></div>
      </section>}
    <section className="panel">
      <div className="section-heading"><div><p className="eyebrow">WEBSITE INTEGRATION</p><h2>Tracking setup</h2></div>{canManageTracking && <button disabled={busy || !company.website} onClick={issueTrackingKey}>Generate / rotate site key</button>}</div>
      {!company.website && <p className="form-hint">Add the company's website before enabling tracking.</p>}
      {company.website && <p className="form-hint">The site key is shown once. Rotating it invalidates the previous integration.</p>}
      {keyError && <p role="alert" className="form-error">{keyError}</p>}
      {siteKey && <><label className="tracking-key-label">Website site key<input readOnly value={siteKey} /></label><pre className="code-snippet">{'import { createMarketPulseTracker } from "./marketpulse-tracker.js";\nconst tracker = createMarketPulseTracker({ apiBaseUrl: "https://YOUR-MARKETPULSE-API", siteKey: "' + siteKey + '" });\ntracker.track("HOMEPAGE_VISIT", { pagePath: "/" });'}</pre></>}
    </section>
    <ActivityTimeline companyId={id} />
  </main>;
}
