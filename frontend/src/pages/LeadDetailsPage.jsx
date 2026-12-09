import { useEffect,useState } from "react";
import { Link,useParams } from "react-router-dom";
import { apiRequest } from "../services/api.js";
export default function LeadDetailsPage(){
 const {id}=useParams();const [lead,setLead]=useState(null);const [error,setError]=useState("");const [loading,setLoading]=useState(true);
 async function load(){setLoading(true);try{const r=await apiRequest("/api/leads/"+id);setLead(r.data.lead);}catch(e){setError(e.message);}finally{setLoading(false);}}
 useEffect(()=>{load();},[id]);
 if(loading)return <main className="content-shell">Loading lead…</main>;
 if(error)return <main className="content-shell"><p role="alert" className="form-error">{error}</p><Link to="/leads">Back to pipeline</Link></main>;
 return <main className="content-shell"><p><Link to="/leads">← Pipeline</Link></p><div className="page-heading"><div><p className="eyebrow">OPPORTUNITY RECORD</p><h1>{lead.name}</h1><p className="intro">{lead.company?.name} · {lead.stage}</p></div></div>
 <section className="panel detail-grid"><div><span>Contact</span><strong>{lead.contact?[lead.contact.firstName,lead.contact.lastName].filter(Boolean).join(" "):"—"}</strong></div><div><span>Email</span><strong>{lead.email||lead.contact?.email||"—"}</strong></div><div><span>Phone</span><strong>{lead.phone||"—"}</strong></div><div><span>Assigned to</span><strong>{lead.assignedTo?.name||"—"}</strong></div><div><span>Estimated value</span><strong>{lead.estimatedValue??"—"}</strong></div><div><span>Expected close</span><strong>{lead.expectedCloseDate?new Date(lead.expectedCloseDate).toLocaleDateString():"—"}</strong></div></section>
 <section className="panel"><h2>Lead history</h2><ol className="history-list">{lead.history.map(item=><li key={item._id}><strong>{item.event.replace("_"," ")}</strong><span>{item.from?item.from+" → ":""}{item.to||""}</span><small>{item.actor?.name||"User"} · {new Date(item.at).toLocaleString()}</small>{item.details&&<p>{item.details}</p>}</li>)}</ol></section></main>;
}
