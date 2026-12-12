
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import LeadForm from "../components/LeadForm.jsx";

const currency = (value) =>
  value == null
    ? "Not specified"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(value);

const dateFormat = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }) : "Not specified";

export default function LeadDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [lead, setLead] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [assignedTo, setAssignedTo] = useState("");
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);

  const canAssign = ["Admin", "Sales Manager"].includes(user?.role);
  const canArchive = ["Admin", "Sales Manager"].includes(user?.role);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest("/api/leads/" + id);
      const currentLead = response.data.lead;

      setLead(currentLead);
      setAssignedTo(currentLead.assignedTo?._id || "");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function update(payload) {
    setSaving(true);

    try {
      await apiRequest("/api/leads/" + id, {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      setEditing(false);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function assign(e) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await apiRequest("/api/leads/" + id + "/assignment", {
        method: "PATCH",
        body: JSON.stringify({
          assignedTo,
          details: details || undefined,
        }),
      });

      setDetails("");
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function archive() {
    if (
      !window.confirm(
        "Archive this lead? Its history will be retained."
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      await apiRequest("/api/leads/" + id, {
        method: "DELETE",
      });

      navigate("/leads");
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="content-shell">
        <section className="panel lead-loading">
          Loading opportunity details...
        </section>
      </main>
    );
  }

  if (error && !lead) {
    return (
      <main className="content-shell">
        <p role="alert" className="form-error">{error}</p>
        <Link to="/leads">← Back to pipeline</Link>
      </main>
    );
  }

  if (!lead) return null;

  const terminal = ["Converted", "Lost"].includes(lead.stage);
  const history = [...(lead.history || [])].sort(
    (a, b) => new Date(b.at) - new Date(a.at)
  );

  const contactName = lead.contact
    ? [
        lead.contact.firstName,
        lead.contact.lastName,
      ].filter(Boolean).join(" ")
    : "No linked contact";

  return (
    <main className="content-shell lead-detail-page">

      {/* Breadcrumb */}
      <div className="lead-breadcrumb">
        <Link to="/leads">← Sales pipeline</Link>
        <span>/</span>
        <span>Opportunity details</span>
      </div>

      {/* Lead header */}
      <section className="panel lead-profile-header">
        <div className="lead-profile-main">
          <p className="eyebrow">OPPORTUNITY RECORD</p>

          <h1>{lead.name}</h1>

          <p className="lead-profile-company">
            {lead.company?.name || "Company not available"}
          </p>

          <div className="lead-profile-badges">
            <span className={`lead-stage-badge stage-badge-${lead.stage.toLowerCase()}`}>
              {lead.stage}
            </span>

            <span className="lead-owner-badge">
              {lead.assignedTo?.name || "Unassigned"}
            </span>
          </div>
        </div>

        <div className="lead-profile-actions">
          {!terminal && (
            <button
              type="button"
              onClick={() => setEditing((value) => !value)}
            >
              {editing ? "Cancel edit" : "Edit details"}
            </button>
          )}

          {canArchive && (
            <button
              type="button"
              className="danger-button"
              disabled={saving}
              onClick={archive}
            >
              Archive lead
            </button>
          )}
        </div>
      </section>

      {error && (
        <p role="alert" className="form-error">{error}</p>
      )}

      {/* Edit form */}
      {editing && (
        <section className="panel lead-edit-panel">
          <div className="lead-section-heading">
            <div>
              <p className="eyebrow">UPDATE OPPORTUNITY</p>
              <h2>Edit lead information</h2>
            </div>
          </div>

          <LeadForm
            initialValue={lead}
            onSubmit={update}
            onCancel={() => setEditing(false)}
            busy={saving}
          />
        </section>
      )}

      {/* Main overview */}
      <div className="lead-detail-layout">

        <div className="lead-detail-main">

          {/* Deal overview */}
          <section className="panel lead-overview-panel">
            <div className="lead-section-heading">
              <div>
                <p className="eyebrow">OVERVIEW</p>
                <h2>Opportunity information</h2>
              </div>
            </div>

            <div className="lead-detail-grid">

              <div className="lead-detail-item lead-detail-highlight">
                <span>Estimated deal value</span>
                <strong>{currency(lead.estimatedValue)}</strong>
              </div>

              <div className="lead-detail-item">
                <span>Expected close date</span>
                <strong>{dateFormat(lead.expectedCloseDate)}</strong>
              </div>

              <div className="lead-detail-item">
                <span>Company</span>
                <strong>{lead.company?.name || "—"}</strong>
              </div>

              <div className="lead-detail-item">
                <span>Current stage</span>
                <strong>{lead.stage}</strong>
              </div>

              <div className="lead-detail-item">
                <span>Assigned representative</span>
                <strong>{lead.assignedTo?.name || "Unassigned"}</strong>
              </div>

              <div className="lead-detail-item">
                <span>Created</span>
                <strong>{dateFormat(lead.createdAt)}</strong>
              </div>

            </div>
          </section>

          {/* Contact information */}
          <section className="panel lead-contact-panel">
            <div className="lead-section-heading">
              <div>
                <p className="eyebrow">RELATIONSHIP</p>
                <h2>Contact information</h2>
              </div>
            </div>

            <div className="lead-contact-card">
              <div className="lead-contact-avatar">
                {contactName === "No linked contact"
                  ? "?"
                  : contactName.charAt(0).toUpperCase()}
              </div>

              <div className="lead-contact-identity">
                <strong>{contactName}</strong>
                <span>{lead.contact?.designation || "Contact person"}</span>
              </div>
            </div>

            <div className="lead-contact-details">
              <div>
                <span>Email address</span>
                <strong>{lead.email || lead.contact?.email || "Not available"}</strong>
              </div>

              <div>
                <span>Phone number</span>
                <strong>{lead.phone || lead.contact?.phone || "Not available"}</strong>
              </div>
            </div>
          </section>

          {/* Notes */}
          <section className="panel lead-notes-panel">
            <div className="lead-section-heading">
              <div>
                <p className="eyebrow">NOTES</p>
                <h2>Opportunity notes</h2>
              </div>
            </div>

            <p className="lead-notes-content">
              {lead.notes || "No notes have been added to this opportunity."}
            </p>
          </section>

          {/* History */}
          <section className="panel lead-history-panel">
            <div className="lead-section-heading">
              <div>
                <p className="eyebrow">AUDIT TRAIL</p>
                <h2>Activity history</h2>
                <p>Track the changes made to this opportunity.</p>
              </div>

              <span className="lead-history-count">
                {history.length} events
              </span>
            </div>

            {history.length === 0 ? (
              <p className="lead-history-empty">
                No activity has been recorded yet.
              </p>
            ) : (
              <ol className="lead-timeline">
                {history.map((item) => (
                  <li key={item._id}>
                    <span className="lead-timeline-dot" />

                    <div className="lead-timeline-content">
                      <div className="lead-timeline-heading">
                        <strong>
                          {item.event.replaceAll("_", " ")}
                        </strong>
                        <time>
                          {new Date(item.at).toLocaleString("en-IN")}
                        </time>
                      </div>

                      {(item.from || item.to) && (
                        <p>
                          {item.from ? item.from + " → " : ""}
                          {item.to || ""}
                        </p>
                      )}

                      <small>
                        By {item.actor?.name || "User"}
                      </small>

                      {item.details && <p>{item.details}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

        </div>

        {/* Sidebar */}
        <aside className="lead-detail-sidebar">

          <section className="panel lead-assignment-panel">
            <p className="eyebrow">OWNERSHIP</p>
            <h2>Lead assignment</h2>

            <div className="lead-assigned-user">
              <div className="lead-contact-avatar">
                {lead.assignedTo?.name
                  ? lead.assignedTo.name.charAt(0).toUpperCase()
                  : "?"}
              </div>

              <div>
                <strong>{lead.assignedTo?.name || "Unassigned"}</strong>
                <span>Current owner</span>
              </div>
            </div>

            {canAssign && !terminal && (
              <form className="lead-assignment-form" onSubmit={assign}>
                <label>
                  Assignee user ID
                  <input
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    required
                    placeholder="Enter sales user ObjectId"
                  />
                </label>

                <label>
                  Assignment reason
                  <textarea
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    maxLength="500"
                    rows="3"
                    placeholder="Why is this lead being reassigned?"
                  />
                </label>

                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save assignment"}
                </button>
              </form>
            )}
          </section>

          <section className="panel lead-quick-info">
            <p className="eyebrow">QUICK INFORMATION</p>
            <h2>At a glance</h2>

            <div>
              <span>Lead stage</span>
              <strong>{lead.stage}</strong>
            </div>

            <div>
              <span>Company</span>
              <strong>{lead.company?.name || "—"}</strong>
            </div>

            <div>
              <span>Contact</span>
              <strong>{contactName}</strong>
            </div>

            <div>
              <span>Activity records</span>
              <strong>{history.length}</strong>
            </div>
          </section>

        </aside>
      </div>
    </main>
  );
}
