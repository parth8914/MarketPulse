
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import ContactForm from "../components/ContactForm.jsx";

export default function ContactsPage() {
  const { user } = useAuth();

  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [company, setCompany] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  // Companies for the contact form dropdown
  const [companies, setCompanies] = useState([]);
  const [companiesLoading, setCompaniesLoading] = useState(false);

  const canCreate = ["Admin", "Sales Manager", "Sales Representative"].includes(user?.role);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const q = new URLSearchParams({
        page: String(page),
        limit: "20",
        ...(search ? { search } : {}),
        ...(company ? { company } : {})
      });

      const r = await apiRequest("/api/contacts?" + q);
      setItems(r.data.items);
      setPagination(r.data.pagination);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, company]);

  useEffect(() => {
    load();
  }, [load]);

  // Fetch all authorized companies, including additional pages
  const loadCompanies = useCallback(async () => {
    setCompaniesLoading(true);
    setError("");

    try {
      const firstResponse = await apiRequest(
        "/api/companies?page=1&limit=100&sortBy=name&sortOrder=asc"
      );

      let allCompanies = [...firstResponse.data.items];

      const totalPages = firstResponse.data.pagination.totalPages;

      for (let currentPage = 2; currentPage <= totalPages; currentPage++) {
        const response = await apiRequest(
          `/api/companies?page=${currentPage}&limit=100&sortBy=name&sortOrder=asc`
        );

        allCompanies = [...allCompanies, ...response.data.items];
      }

      setCompanies(allCompanies);
    } catch (e) {
      setError(e.message);
    } finally {
      setCompaniesLoading(false);
    }
  }, []);

  // Open the form and refresh the company list every time
  async function openContactForm() {
    if (showForm) {
      setShowForm(false);
      return;
    }

    setShowForm(true);
    await loadCompanies();
  }

  async function create(payload) {
    setBusy(true);

    try {
      await apiRequest("/api/contacts", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      setShowForm(false);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function update(payload) {
    setBusy(true);

    try {
      await apiRequest("/api/contacts/" + editing._id, {
        method: "PUT",
        body: JSON.stringify(payload)
      });

      setEditing(null);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function archive(id) {
    if (!window.confirm("Archive this contact? Existing lead references will be preserved.")) return;

    try {
      await apiRequest("/api/contacts/" + id, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main className="content-shell">
      <div className="page-heading">
        <div>
          <p className="eyebrow">RELATIONSHIP MANAGEMENT</p>
          <h1>Contacts</h1>
          <p className="intro">People associated with authorized company accounts.</p>
        </div>

        {canCreate && (
          <button onClick={openContactForm}>
            {showForm ? "Close" : "Add contact"}
          </button>
        )}
      </div>

      {showForm && (
        <section className="panel">
          <h2>New contact</h2>

          <ContactForm
            companies={companies}
            companiesLoading={companiesLoading}
            onSubmit={create}
            onCancel={() => setShowForm(false)}
            busy={busy}
          />
        </section>
      )}

      {editing && (
        <section className="panel">
          <h2>Edit contact</h2>

          <ContactForm
            initialValue={editing}
            onSubmit={update}
            onCancel={() => setEditing(null)}
            busy={busy}
          />
        </section>
      )}

      <section className="panel filter-grid">
        <label>
          Search
          <input
            value={search}
            onChange={e => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Name, email or designation"
          />
        </label>

        <label>
          Company ID filter
          <input
            value={company}
            onChange={e => {
              setPage(1);
              setCompany(e.target.value);
            }}
            placeholder="Optional company ObjectId"
          />
        </label>
      </section>

      {error && <p role="alert" className="form-error">{error}</p>}

      <section className="panel">
        {loading ? (
          <p>Loading contacts…</p>
        ) : items.length === 0 ? (
          <p>No contacts found.</p>
        ) : (
          <div className="company-table-wrap">
            <table className="company-table">
              <thead>
                <tr>
                  <th>Contact</th>
                  <th>Company</th>
                  <th>Designation</th>
                  <th>Email / Phone</th>
                  <th>Assigned to</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {items.map(c => (
                  <tr key={c._id}>
                    <td><strong>{c.firstName} {c.lastName}</strong></td>
                    <td>{c.company?.name || "—"}</td>
                    <td>{c.designation || "—"}</td>
                    <td>
                      {c.email || "—"}
                      <small>{c.phone || ""}</small>
                    </td>
                    <td>{c.assignedTo?.name || "—"}</td>
                    <td className="form-actions">
                      <button
                        className="secondary-button"
                        onClick={() => setEditing(c)}
                      >
                        Edit
                      </button>

                      {["Admin", "Sales Manager"].includes(user?.role) && (
                        <button
                          className="danger-button"
                          onClick={() => archive(c._id)}
                        >
                          Archive
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination">
          <span>
            {pagination.total} contacts · Page {page} of {Math.max(1, pagination.totalPages || 1)}
          </span>

          <div>
            <button
              className="secondary-button"
              disabled={page <= 1 || loading}
              onClick={() => setPage(p => p - 1)}
            >
              Previous
            </button>

            <button
              disabled={loading || page >= pagination.totalPages}
              onClick={() => setPage(p => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
