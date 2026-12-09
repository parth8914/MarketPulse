import { useCallback,useEffect,useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import LeadForm from "../components/LeadForm.jsx";
const stages=["New","Contacted","Qualified","Proposal","Negotiation","Converted","Lost"];
const nextStage={New:"Contacted",Contacted:"Qualified",Qualified:"Proposal",Proposal:"Negotiation",Negotiation:"Converted"};
export default function LeadPipelinePage(){
 const {user}=useAuth();const [items,setItems]=useState([]);const [page,setPage]=useState(1);const [pagination,setPagination]=useState({total:0,totalPages:0,hasNextPage:false});const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [showForm,setShowForm]=useState(false);const [busy,setBusy]=useState(false);
 const canCreate=["Admin","Sales Manager","Sales Representative"].includes(user?.role);
 const load=useCallback(async()=>{setLoading(true);setError("");try{const r=await apiRequest("/api/leads?limit=100&page="+page+"&sortBy=updatedAt&sortOrder=desc");setItems(r.data.items);setPagination(r.data.pagination);}catch(e){setError(e.message);}finally{setLoading(false);}},[page]);
 useEffect(()=>{load();},[load]);
 async function create(payload){setBusy(true);try{await apiRequest("/api/leads",{method:"POST",body:JSON.stringify(payload)});setShowForm(false);if(page===1)await load();else setPage(1);}finally{setBusy(false);}}
 async function move(lead,stage){try{await apiRequest("/api/leads/"+lead._id+"/stage",{method:"PATCH",body:JSON.stringify({stage})});await load();}catch(e){setError(e.message);}}
 async function lose(lead){try{await apiRequest("/api/leads/"+lead._id+"/stage",{method:"PATCH",body:JSON.stringify({stage:"Lost",details:"Marked lost from pipeline"})});await load();}catch(e){setError(e.message);}}
 return <main className="content-shell"><div className="page-heading"><div><p className="eyebrow">SALES PIPELINE</p><h1>Leads</h1><p className="intro">Track opportunities through validated sales stages.</p></div>{canCreate&&<button onClick={()=>setShowForm(v=>!v)}>{showForm?"Close":"Add lead"}</button>}</div>
 {showForm&&<section className="panel"><h2>New lead</h2><LeadForm onSubmit={create} onCancel={()=>setShowForm(false)} busy={busy}/></section>}
 {error&&<p role="alert" className="form-error">{error}</p>}
 {loading?<section className="panel">Loading pipeline…</section>:<><div className="pipeline-board">{stages.map(stage=><section className="pipeline-column" key={stage}><header><strong>{stage}</strong><span>{items.filter(l=>l.stage===stage).length}</span></header>{items.filter(l=>l.stage===stage).map(lead=><article className="lead-card" key={lead._id}><h3>{lead.name}</h3><p>{lead.company?.name||"Company"}</p><small>{lead.contact?lead.contact.firstName+" "+lead.contact.lastName:lead.email||"No contact linked"}</small><strong className="lead-value">{lead.estimatedValue==null?"Value not set":new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(lead.estimatedValue)}</strong><small>Owner: {lead.assignedTo?.name||"—"}</small><Link to={"/leads/"+lead._id}>View history & details</Link>{nextStage[stage]&&<button onClick={()=>move(lead,nextStage[stage])}>Move to {nextStage[stage]}</button>}{!["Converted","Lost"].includes(stage)&&<button className="secondary-button" onClick={()=>lose(lead)}>Mark lost</button>}</article>)}</section>)}</div><div className="pagination"><span>{pagination.total} leads · Page {page} of {Math.max(1,pagination.totalPages||1)}</span><div><button className="secondary-button" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>Previous</button><button disabled={!pagination.hasNextPage||loading} onClick={()=>setPage(p=>p+1)}>Next</button></div></div></>}</main>;
}
