import { useEffect,useState } from "react";
import { Link,useNavigate,useParams } from "react-router-dom";
import { apiRequest } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import LeadForm from "../components/LeadForm.jsx";
export default function LeadDetailsPage(){
 const {id}=useParams();const navigate=useNavigate();const {user}=useAuth();const [lead,setLead]=useState(null);const [error,setError]=useState("");const [loading,setLoading]=useState(true);const [editing,setEditing]=useState(false);const [assignedTo,setAssignedTo]=useState("");const [details,setDetails]=useState("");
 const canAssign=["Admin","Sales Manager"].includes(user?.role);const canArchive=["Admin","Sales Manager"].includes(user?.role);
 async function load(){setLoading(true);setError("");try{const r=await apiRequest("/api/leads/"+id);setLead(r.data.lead);setAssignedTo(r.data.lead.assignedTo?._id||"");}catch(e){setError(e.message);}finally{setLoading(false);}}
 useEffect(()=>{load();},[id]);
 async function update(payload){await apiRequest("/api/leads/"+id,{method:"PUT",body:JSON.stringify(payload)});setEditing(false);await load();}
 async function assign(e){e.preventDefault();try{await apiRequest("/api/leads/"+id+"/assignment",{method:"PATCH",body:JSON.stringify({assignedTo,details:details||undefined})});setDetails("");await load();}catch(e){setError(e.message);}}
 async function archive(){if(!window.confirm("Archive this lead? Its history will be retained."))return;try{await apiRequest("/api/leads/"+id,{method:"DELETE"});navigate("/leads");}catch(e){setError(e.message);}}
 if(loading)return <main className="content-shell">Loading lead…</main>;
 if(error&&!lead)return <main className="content-shell"><p role="alert" className="form-error">{error}</p><Link to="/leads">Back to pipeline</Link></main>;
 return <main className="content-shell"><p><Link to="/leads">← Pipeline</Link></p><div className="page-heading"><div><p className="eyebrow">OPPORTUNITY RECORD</p><h1>{lead.name}</h1><p className="intro">{lead.company?.name} · {lead.stage}</p></div>{!["Converted","Lost"].includes(lead.stage)&&<button onClick={()=>setEditing(v=>!v)}>{editing?"Cancel edit":"Edit details"}</button>}{canArchive&&<button className="danger-button" onClick={archive}>Archive lead</button>}</div>
 {error&&<p role="alert" className="form-error">{error}</p>}
 {editing&&<section className="panel"><h2>Edit lead</h2><LeadForm initialValue={lead} onSubmit={update} onCancel={()=>setEditing(false)}/></section>}
 <section className="panel detail-grid"><div><span>Contact</span><strong>{lead.contact?[lead.contact.firstName,lead.contact.lastName].filter(Boolean).join(" "):"—"}</strong></div><div><span>Email</span><strong>{lead.email||lead.contact?.email||"—"}</strong></div><div><span>Phone</span><strong>{lead.phone||"—"}</strong></div><div><span>Assigned to</span><strong>{lead.assignedTo?.name||"—"}</strong></div><div><span>Estimated value</span><strong>{lead.estimatedValue??"—"}</strong></div><div><span>Expected close</span><strong>{lead.expectedCloseDate?new Date(lead.expectedCloseDate).toLocaleDateString():"—"}</strong></div></section>
 {canAssign&&!["Converted","Lost"].includes(lead.stage)&&<section className="panel"><h2>Reassign lead</h2><form className="crm-form" onSubmit={assign}><label>Assignee user ID<input value={assignedTo} onChange={e=>setAssignedTo(e.target.value)} required placeholder="Active sales user ObjectId"/></label><label>Reason<input value={details} onChange={e=>setDetails(e.target.value)} maxLength="500"/></label><div className="form-actions wide-field"><button>Save assignment</button></div></form></section>}
 <section className="panel"><h2>Lead history</h2><ol className="history-list">{lead.history.map(item=><li key={item._id}><strong>{item.event.replace("_"," ")}</strong><span>{item.from?item.from+" → ":""}{item.to||""}</span><small>{item.actor?.name||"User"} · {new Date(item.at).toLocaleString()}</small>{item.details&&<p>{item.details}</p>}</li>)}</ol></section></main>;
}
