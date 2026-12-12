
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import CompanyForm from "../components/CompanyForm.jsx";

const initialFilters = {
  search: "",
  industry: "",
  location: "",
  size: "",
  status: "",
  minIntent: "",
  maxIntent: "",
  sortBy: "createdAt",
  sortOrder: "desc",
};

export default function CompanyListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const canCreate = [
    "Admin",
    "Sales Manager",
    "Sales Representative",
  ].includes(user?.role);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        ...Object.fromEntries(
          Object.entries(filters).filter(([, value]) => value !== "")
        ),
        page: String(page),
        limit: "20",
      });

      const response = await apiRequest(
        "/api/companies?" + params
      );

      setItems(response.data.items);
      setPagination(response.data.pagination);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  function updateFilter(e) {
    setPage(1);

    setFilters((current) => ({
      ...current,
      [e.target.name]: e.target.value,
    }));
  }

  function resetFilters() {
    setFilters(initialFilters);
    setPage(1);
  }

  async function create(payload) {
    setSaving(true);

    try {
      const response = await apiRequest("/api/companies", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setShowForm(false);
      navigate("/companies/" + response.data.company._id);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="content-shell company-page">

      {/* Page heading */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">ACCOUNT INTELLIGENCE</p>
          <h1>Companies</h1>
          <p className="intro">
            Search, organize and manage your authorized company accounts.
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => setShowForm((value) => !value)}
          >
            {showForm ? "Close" : "+ Add company"}
          </button>
        )}
      </div>

      {/* Add company form */}
      {showForm && (
        <section className="panel">
          <h2>New company</h2>

          <CompanyForm
            canAssign={["Admin", "Sales Manager"].includes(user?.role)}
            onSubmit={create}
            onCancel={() => setShowForm(false)}
            busy={saving}
          />
        </section>
      )}

      {/* Filters */}
      <section className="panel company-filter-panel">

        <div className="company-filter-heading">
          <div>
            <h2>Find companies</h2>
            <p>Use the filters below to narrow down your results.</p>
          </div>

          <button
            type="button"
            className="company-reset-button"
            onClick={resetFilters}
          >
            Reset filters
          </button>
        </div>

        <div className="company-filter-grid">

          <label className="company-filter-field company-search-field">
            <span>Search companies</span>
            <input
              name="search"
              value={filters.search}
              onChange={updateFilter}
              placeholder="Search by company name, industry or location..."
            />
          </label>

          <label className="company-filter-field">
            <span>Industry</span>
            <input
              name="industry"
              value={filters.industry}
              onChange={updateFilter}
              placeholder="e.g. Technology"
            />
          </label>

          <label className="company-filter-field">
            <span>Location</span>
            <input
              name="location"
              value={filters.location}
              onChange={updateFilter}
              placeholder="e.g. Vadodara"
            />
          </label>

          <label className="company-filter-field">
            <span>Company size</span>
            <select
              name="size"
              value={filters.size}
              onChange={updateFilter}
            >
              <option value="">All sizes</option>
              <option value="Small">Small</option>
              <option value="Medium">Medium</option>
              <option value="Large">Large</option>
            </select>
          </label>

          <label className="company-filter-field">
            <span>Company status</span>
            <select
              name="status"
              value={filters.status}
              onChange={updateFilter}
            >
              <option value="">All statuses</option>
              <option value="Prospect">Prospect</option>
              <option value="Customer">Customer</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>

          <label className="company-filter-field">
            <span>Minimum intent score</span>
            <input
              name="minIntent"
              type="number"
              min="0"
              max="100"
              value={filters.minIntent}
              onChange={updateFilter}
              placeholder="0"
            />
          </label>

          <label className="company-filter-field">
            <span>Maximum intent score</span>
            <input
              name="maxIntent"
              type="number"
              min="0"
              max="100"
              value={filters.maxIntent}
              onChange={updateFilter}
              placeholder="100"
            />
          </label>

          <label className="company-filter-field">
            <span>Sort by</span>
            <select
              name="sortBy"
              value={filters.sortBy}
              onChange={updateFilter}
            >
              <option value="createdAt">Recently added</option>
              <option value="name">Company name</option>
              <option value="industry">Industry</option>
              <option value="intentScore">Intent score</option>
              <option value="updatedAt">Recently updated</option>
            </select>
          </label>

          <label className="company-filter-field">
            <span>Sort order</span>
            <select
              name="sortOrder"
              value={filters.sortOrder}
              onChange={updateFilter}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </label>

        </div>

        <div className="company-filter-footer">
          <span>Filters update results automatically.</span>
          <span>{pagination.total} companies found</span>
        </div>

      </section>

      {/* Error */}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}

      {/* Company results */}
      <section className="panel company-results-panel">

        <div className="company-results-heading">
          <div>
            <h2>Company directory</h2>
            <p>View and manage your company accounts.</p>
          </div>

          <span className="company-count">
            {pagination.total} Total
          </span>
        </div>

        {loading ? (
          <p>Loading companies...</p>
        ) : items.length === 0 ? (
          <div className="company-empty-state">
            <h3>No companies found</h3>
            <p>
              Try changing your search terms or resetting the filters.
            </p>
            <button
              type="button"
              className="company-reset-button"
              onClick={resetFilters}
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <div className="company-table-wrap">
            <table className="company-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Industry</th>
                  <th>Location</th>
                  <th>Size</th>
                  <th>Status</th>
                  <th>Intent</th>
                </tr>
              </thead>

              <tbody>
                {items.map((company) => (
                  <tr key={company._id}>
                    <td>
                      <Link to={"/companies/" + company._id}>
                        {company.name}
                      </Link>
                    </td>

                    <td>{company.industry}</td>
                    <td>{company.location}</td>
                    <td>{company.size}</td>

                    <td>
                      <span className="status-pill">
                        {company.status}
                      </span>
                    </td>

                    <td>
                      <strong>{company.intentScore}/100</strong>
                      <small className="intent-level">
                        {company.intentLevel} intent
                      </small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="pagination">
          <span>
            {pagination.total} companies · Page {pagination.page} of{" "}
            {Math.max(1, pagination.totalPages)}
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

      </section>
    </main>
  );
}
