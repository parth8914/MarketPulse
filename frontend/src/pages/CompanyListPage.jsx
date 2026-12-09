import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import CompanyForm from "../components/CompanyForm.jsx";

export default function CompanyListPage() {
  const { user } = useAuth(); const navigate = useNavigate();
  const [items,setItems]=useState([]); const [pagination,setPagination]=useState({page:1,limit:20,total:0,totalPages:0});
  const [filters,setFilters]=useState({search:"",industry:"",location:"",size:"",status:"",minIntent:"",maxIntent:"",sortBy:"createdAt",sortOrder:"desc"});
  const [page,setPage]=useState(1); const [loading,setLoading]=useState(true); const [error,setError]=useState(""); const [showForm,setShowForm]=useState(false); const [saving,setSaving]=useState(false);
  const canCreate=["Admin","Sales Manager","Sales Representative"].includes(user?.role);
  const load=useCallback(async()=>{setLoading(true);setError("");try{const params=new URLSearchParams({...Object.fromEntries(Object.entries(filters).filter(([,v])=>v)),page:String(page),limit:"20"});const r=await apiRequest("/api/companies?"+params);setItems(r.data.items);setPagination(r.data.pagination);}catch(e){setError(e.message);}finally{setLoading(false);}},[filters,page]);
  useEffect(()=>{load();},[load]);
  function updateFilter(e){setPage(1);setFilters(v=>({...v,[e.target.name]:e.target.value}));}
  async function create(payload){setSaving(true);try{const r=await apiRequest("/api/companies",{method:"POST",body:JSON.stringify(payload)});setShowForm(false);navigate("/companies/"+r.data.company._id);}finally{setSaving(false);}}
  return <main className="content-shell">
    <div className="page-heading"><div><p className="eyebrow">ACCOUNT INTELLIGENCE</p><h1>Companies</h1><p className="intro">Search and manage your authorized company accounts.</p></div>{canCreate&&<button onClick={()=>setShowForm(v=>!v)}>{showForm?"Close":"Add company"}</button>}</div>
    {showForm&&<section className="panel"><h2>New company</h2><CompanyForm canAssign={["Admin","Sales Manager"].includes(user?.role)} onSubmit={create} onCancel={()=>setShowForm(false)} busy={saving}/></section>}
    <section className="panel filter-grid">
      <label>Search<input name="search" value={filters.search} onChange={updateFilter} placeholder="Name, industry, location…"/></label>
      <label>Industry<input name="industry" value={filters.industry} onChange={updateFilter}/></label>
      <label>Location<input name="location" value={filters.location} onChange={updateFilter}/></label>
      <label>Size<select name="size" value={filters.size} onChange={updateFilter}><option value="">All sizes</option><option>Small</option><option>Medium</option><option>Large</option></select></label>
      <label>Min intent<input name="minIntent" type="number" min="0" max="100" value={filters.minIntent} onChange={updateFilter} /></label>
      <label>Max intent<input name="maxIntent" type="number" min="0" max="100" value={filters.maxIntent} onChange={updateFilter} /></label>
      <label>Status<select name="status" value={filters.status} onChange={updateFilter}><option value="">All statuses</option><option>Prospect</option><option>Customer</option><option>Inactive</option></select></label>
      <label>Sort by<select name="sortBy" value={filters.sortBy} onChange={updateFilter}><option value="createdAt">Recently added</option><option value="name">Name</option><option value="industry">Industry</option><option value="intentScore">Intent score</option><option value="updatedAt">Recently updated</option></select></label>
      <label>Order<select name="sortOrder" value={filters.sortOrder} onChange={updateFilter}><option value="desc">Descending</option><option value="asc">Ascending</option></select></label>
    </section>
    {error&&<p role="alert" className="form-error">{error}</p>}
    <section className="panel">
      {loading?<p>Loading companies…</p>:items.length===0?<p>No companies found for these filters.</p>:<div className="company-table-wrap"><table className="company-table"><thead><tr><th>Company</th><th>Industry</th><th>Location</th><th>Size</th><th>Status</th><th>Intent</th></tr></thead><tbody>{items.map(c=><tr key={c._id}><td><Link to={"/companies/"+c._id}>{c.name}</Link></td><td>{c.industry}</td><td>{c.location}</td><td>{c.size}</td><td><span className="status-pill">{c.status}</span></td><td><strong>{c.intentScore}/100</strong><small className="intent-level">{c.intentLevel} intent</small></td></tr>)}</tbody></table></div>}
      <div className="pagination"><span>{pagination.total} companies · Page {pagination.page} of {Math.max(1,pagination.totalPages)}</span><div><button className="secondary-button" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>Previous</button><button disabled={!pagination.hasNextPage||loading} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>
    </section>
  </main>;
}
