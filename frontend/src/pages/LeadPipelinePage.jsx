
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import LeadForm from "../components/LeadForm.jsx";

const stages = [
  "New",
  "Contacted",
  "Qualified",
  "Proposal",
  "Negotiation",
  "Converted",
  "Lost",
];

const nextStage = {
  New: "Contacted",
  Contacted: "Qualified",
  Qualified: "Proposal",
  Proposal: "Negotiation",
  Negotiation: "Converted",
};

const currency = (value) =>
  value == null
    ? "Not specified"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(value);

export default function LeadPipelinePage() {
  const { user } = useAuth();

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
    hasNextPage: false,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [search, setSearch] = useState("");
  const [selectedStage, setSelectedStage] = useState("All");

  const canCreate = [
    "Admin",
    "Sales Manager",
    "Sales Representative",
  ].includes(user?.role);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest(
        "/api/leads?limit=100&page=" +
          page +
          "&sortBy=updatedAt&sortOrder=desc"
      );

      setItems(response.data.items);
      setPagination(response.data.pagination);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter((lead) => {
      const matchesStage =
        selectedStage === "All" || lead.stage === selectedStage;

      const matchesSearch =
        !query ||
        [
          lead.name,
          lead.company?.name,
          lead.contact?.firstName,
          lead.contact?.lastName,
          lead.email,
          lead.assignedTo?.name,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));

      return matchesStage && matchesSearch;
    });
  }, [items, search, selectedStage]);

  const stageCounts = useMemo(() => {
    return stages.reduce((counts, stage) => {
      counts[stage] = items.filter((lead) => lead.stage === stage).length;
      return counts;
    }, {});
  }, [items]);

  const totalPipelineValue = useMemo(() => {
    return items
      .filter((lead) => !["Converted", "Lost"].includes(lead.stage))
      .reduce((sum, lead) => sum + (Number(lead.estimatedValue) || 0), 0);
  }, [items]);

  async function create(payload) {
    setBusy(true);

    try {
      await apiRequest("/api/leads", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setShowForm(false);

      if (page === 1) {
        await load();
      } else {
        setPage(1);
      }
    } finally {
      setBusy(false);
    }
  }

  async function move(lead, stage) {
    setUpdatingId(lead._id);
    setError("");

    try {
      await apiRequest("/api/leads/" + lead._id + "/stage", {
        method: "PATCH",
        body: JSON.stringify({ stage }),
      });

      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setUpdatingId("");
    }
  }

  async function lose(lead) {
    if (!window.confirm(`Mark "${lead.name}" as lost?`)) return;

    setUpdatingId(lead._id);
    setError("");

    try {
      await apiRequest("/api/leads/" + lead._id + "/stage", {
        method: "PATCH",
        body: JSON.stringify({
          stage: "Lost",
          details: "Marked lost from pipeline",
        }),
      });

      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setUpdatingId("");
    }
  }

  return (
    <main className="content-shell lead-page">

      {/* Page header */}
      <header className="lead-page-heading">
        <div>
          <p className="eyebrow">REVENUE MANAGEMENT</p>
          <h1>Sales pipeline</h1>
          <p className="intro">
            Manage opportunities and track every step of your sales journey.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => setShowForm((value) => !value)}
          >
            {showForm ? "Close" : "+ Create lead"}
          </button>
        )}
      </header>

      {/* Summary cards */}
      <section className="lead-summary-grid">
        <article className="lead-summary-card">
          <span>Total opportunities</span>
          <strong>{pagination.total}</strong>
          <small>Accessible leads</small>
        </article>

        <article className="lead-summary-card">
          <span>Active pipeline</span>
          <strong>{currency(totalPipelineValue)}</strong>
          <small>Excludes converted and lost leads</small>
        </article>

        <article className="lead-summary-card">
          <span>Qualified leads</span>
          <strong>{stageCounts.Qualified || 0}</strong>
          <small>Currently in qualification</small>
        </article>

        <article className="lead-summary-card">
          <span>Converted leads</span>
          <strong>{stageCounts.Converted || 0}</strong>
          <small>Successfully converted</small>
        </article>
      </section>

      {/* Create lead */}
      {showForm && (
        <section className="panel lead-create-panel">
          <div className="lead-section-heading">
            <div>
              <p className="eyebrow">NEW OPPORTUNITY</p>
              <h2>Create a lead</h2>
            </div>
          </div>

          <LeadForm
            onSubmit={create}
            onCancel={() => setShowForm(false)}
            busy={busy}
          />
        </section>
      )}

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}

      {/* Pipeline filters */}
      <section className="panel lead-toolbar">
        <div className="lead-toolbar-title">
          <div>
            <h2>Opportunity board</h2>
            <p>Search and organize your sales opportunities.</p>
          </div>

          <span className="lead-result-count">
            {filteredItems.length} shown
          </span>
        </div>

        <div className="lead-toolbar-controls">
          <label className="lead-search">
            <span>Search leads</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Lead, company, contact or owner..."
            />
          </label>

          <label className="lead-stage-filter">
            <span>Filter by stage</span>
            <select
              value={selectedStage}
              onChange={(e) => setSelectedStage(e.target.value)}
            >
              <option value="All">All stages</option>
              {stages.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="secondary-button lead-clear-button"
            onClick={() => {
              setSearch("");
              setSelectedStage("All");
            }}
          >
            Clear filters
          </button>
        </div>
      </section>

      {/* Pipeline */}
      {loading ? (
        <section className="panel lead-loading">
          Loading sales pipeline...
        </section>
      ) : (
        <>
          <section className="pipeline-board lead-pipeline-board">
            {stages.map((stage) => {
              const stageLeads = filteredItems.filter(
                (lead) => lead.stage === stage
              );

              return (
                <div
                  className={`pipeline-column lead-column stage-${stage.toLowerCase()}`}
                  key={stage}
                >
                  <header className="lead-column-heading">
                    <div>
                      <span className="lead-stage-indicator" />
                      <strong>{stage}</strong>
                    </div>
                    <span className="lead-column-count">
                      {stageLeads.length}
                    </span>
                  </header>

                  <div className="lead-column-content">
                    {stageLeads.length === 0 ? (
                      <div className="lead-column-empty">
                        No opportunities
                      </div>
                    ) : (
                      stageLeads.map((lead) => (
                        <article className="lead-card" key={lead._id}>
                          <div className="lead-card-top">
                            <span className="lead-card-label">
                              {stage}
                            </span>
                          </div>

                          <h3>{lead.name}</h3>

                          <p className="lead-company-name">
                            {lead.company?.name || "Company not available"}
                          </p>

                          <div className="lead-card-divider" />

                          <div className="lead-card-info">
                            <span>Contact</span>
                            <strong>
                              {lead.contact
                                ? [
                                    lead.contact.firstName,
                                    lead.contact.lastName,
                                  ]
                                    .filter(Boolean)
                                    .join(" ")
                                : lead.email || "Not linked"}
                            </strong>
                          </div>

                          <div className="lead-card-info">
                            <span>Deal value</span>
                            <strong className="lead-card-value">
                              {currency(lead.estimatedValue)}
                            </strong>
                          </div>

                          <div className="lead-card-info">
                            <span>Owner</span>
                            <strong>
                              {lead.assignedTo?.name || "Unassigned"}
                            </strong>
                          </div>

                          <Link
                            className="lead-details-link"
                            to={"/leads/" + lead._id}
                          >
                            View opportunity details
                            <span>→</span>
                          </Link>

                          {nextStage[stage] && (
                            <button
                              type="button"
                              className="lead-move-button"
                              disabled={updatingId === lead._id}
                              onClick={() =>
                                move(lead, nextStage[stage])
                              }
                            >
                              {updatingId === lead._id
                                ? "Updating..."
                                : `Move to ${nextStage[stage]} →`}
                            </button>
                          )}

                          {!["Converted", "Lost"].includes(stage) && (
                            <button
                              type="button"
                              className="lead-lost-button"
                              disabled={updatingId === lead._id}
                              onClick={() => lose(lead)}
                            >
                              Mark as lost
                            </button>
                          )}
                        </article>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          {filteredItems.length === 0 && (
            <div className="panel lead-no-results">
              <h3>No matching opportunities</h3>
              <p>Try another search term or clear your filters.</p>
            </div>
          )}

          {/* Pagination */}
          <div className="pagination lead-pagination">
            <span>
              {pagination.total} leads · Page {page} of{" "}
              {Math.max(1, pagination.totalPages || 1)}
            </span>

            <div>
              <button
                type="button"
                className="secondary-button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>

              <button
                type="button"
                disabled={!pagination.hasNextPage || loading}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
