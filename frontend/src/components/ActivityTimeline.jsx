import { useEffect, useState } from "react";
import { apiRequest } from "../services/api.js";

const labels = {
  HOMEPAGE_VISIT: "Homepage visit", WEBSITE_VISIT: "Website visit",
  PRODUCT_PAGE_VISIT: "Product page visit", PRICING_PAGE_VISIT: "Pricing page visit",
  BROCHURE_DOWNLOAD: "Brochure download", CONTACT_FORM_SUBMISSION: "Contact form submission"
};
export default function ActivityTimeline({ companyId }) {
  const [data, setData] = useState({ items: [], pagination: { page: 1, totalPages: 0, total: 0 } });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest("/api/activities/companies/" + companyId + "?page=" + page + "&limit=20")
      .then(result => { if (active) setData(result.data); })
      .catch(e => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [companyId, page]);
  return <section className="panel activity-panel">
    <div className="section-heading"><div><p className="eyebrow">WEBSITE ENGAGEMENT</p><h2>Activity history</h2></div><span>{data.pagination.total} events</span></div>
    {error && <p role="alert" className="form-error">{error}</p>}
    {loading ? <p>Loading activity…</p> : data.items.length === 0 ? <p className="empty-state">No website activity recorded for this company yet.</p> :
      <ol className="activity-list">{data.items.map(item => <li key={item._id}><span className="activity-dot"/><div><strong>{labels[item.eventType] || item.eventType}</strong><p>{item.pagePath}</p><time dateTime={item.occurredAt}>{new Date(item.occurredAt).toLocaleString()}</time></div></li>)}</ol>}
    <div className="pagination"><button disabled={page <= 1 || loading} onClick={() => setPage(v => v - 1)}>Previous</button><span>Page {page} of {Math.max(1, data.pagination.totalPages)}</span><button disabled={loading || page >= data.pagination.totalPages} onClick={() => setPage(v => v + 1)}>Next</button></div>
  </section>;
}
