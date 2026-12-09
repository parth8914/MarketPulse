import { useCallback,useEffect,useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import ContactForm from "../components/ContactForm.jsx";
export default function ContactsPage(){
 const {user}=useAuth();const [items,setItems]=useState([]);const [search,setSearch]=useState("");const [company,setCompany]=useState("");const [page,setPage]=useState(1);const [pagination,setPagination]=useState({total:0,totalPages:0});const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [showForm,setShowForm]=useState(false);const [busy,setBusy]=useState(false);
 const canCreate=["Admin","Sales Manager","Sales Representative"].includes(user?.role);
 const load=useCallback(async()=>{setLoading(true);setError("");try{const q=new URLSearchParams({page:String(page),limit:"20",...(search?{search}:{}),...(company?{company}:{})});const r=await apiRequest("/api/contacts?"+q);setItems(r.data.items);setPagination(r.data.pagination);}catch(e){setError(e.message);}finally{setLoading(false);}},[page,search,company]);
 useEffect(()=>{load();},[load]);
 async function create(payload){setBusy(true);try{await apiRequest("/api/contacts",{method:"POST",body:JSON.stringify(payload)});setShowForm(false);await load();}finally{setBusy(false);}}
 async function archive(id){if(!window.confirm("Archive this contact? Existing lead references will be preserved."))return;try{await apiRequest("/api/contacts/"+id,{method:"DELETE"});await load();}catch(e){setError(e.message);}}
 return <main className="content-shell"><div className="page-heading"><div><p className="eyebrow">RELATIONSHIP MANAGEMENT</p><h1>Contacts</h1><p className="intro">People associated with authorized company accounts.</p></div>{canCreate&&<button onClick={()=>setShowForm(v=>!v)}>{showForm?"Close":"Add contact"}</button>}</div>
 {showForm&&<section className="panel"><h2>New contact</h2><ContactForm onSubmit={create} onCancel={()=>setShowForm(false)} busy={busy}/></section>}
 <section className="panel filter-grid"><label>Search<input value={search} onChange={e=>{setPage(1);setSearch(e.target.value);}} placeholder="Name, email or designation"/></label><label>Company ID filter<input value={company} onChange={e=>{setPage(1);setCompany(e.target.value);}} placeholder="Optional company ObjectId"/></label></section>
 {error&&<p role="alert" className="form-error">{error}</p>}
 <section className="panel">{loading?<p>Loading contacts…</p>:items.length===0?<p>No contacts found.</p>:<div className="company-table-wrap"><table className="company-table"><thead><tr><th>Contact</th><th>Company</th><th>Designation</th><th>Email / Phone</th><th>Assigned to</th><th>Actions</th></tr></thead><tbody>{items.map(c=><tr key={c._id}><td><strong>{c.firstName} {c.lastName}</strong></td><td>{c.company?.name||"—"}</td><td>{c.designation||"—"}</td><td>{c.email||"—"}<small>{c.phone||""}</small></td><td>{c.assignedTo?.name||"—"}</td><td>{["Admin","Sales Manager"].includes(user?.role)&&<button className="danger-button" onClick={()=>archive(c._id)}>Archive</button>}</td></tr>)}</tbody></table></div>}
 <div className="pagination"><span>{pagination.total} contacts · Page {page} of {Math.max(1,pagination.totalPages||1)}</span><div><button className="secondary-button" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>Previous</button><button disabled={loading||page>=pagination.totalPages} onClick={()=>setPage(p=>p+1)}>Next</button></div></div></section></main>;
}
