import { useState } from "react";
export default function LeadForm({onSubmit,onCancel,busy=false}) {
 const [form,setForm]=useState({name:"",company:"",contact:"",email:"",phone:"",estimatedValue:"",expectedCloseDate:"",notes:""});
 const [error,setError]=useState("");
 function change(e){setForm(v=>({...v,[e.target.name]:e.target.value}));}
 async function submit(e){e.preventDefault();setError("");const body={...form,contact:form.contact||null,email:form.email||undefined,phone:form.phone||null,estimatedValue:form.estimatedValue===""?null:Number(form.estimatedValue),expectedCloseDate:form.expectedCloseDate||null};try{await onSubmit(body);}catch(err){setError(err.message||"Unable to save lead");}}
 return <form className="crm-form" onSubmit={submit}>
  <label>Lead / opportunity name<input name="name" value={form.name} onChange={change} required minLength="2" maxLength="160"/></label>
  <label>Company ID<input name="company" value={form.company} onChange={change} required placeholder="Authorized company ID"/></label>
  <label>Contact ID (optional)<input name="contact" value={form.contact} onChange={change} placeholder="Contact belonging to this company"/></label>
  <label>Email<input name="email" type="email" value={form.email} onChange={change}/></label>
  <label>Phone<input name="phone" value={form.phone} onChange={change}/></label>
  <label>Estimated value<input name="estimatedValue" type="number" min="0" step="0.01" value={form.estimatedValue} onChange={change}/></label>
  <label>Expected close date<input name="expectedCloseDate" type="date" value={form.expectedCloseDate} onChange={change}/></label>
  <label className="wide-field">Notes<textarea name="notes" rows="3" value={form.notes} onChange={change}/></label>
  <p className="form-hint">New leads always start in the New stage. Stage changes and assignment changes are audited separately.</p>
  {error&&<p role="alert" className="form-error">{error}</p>}
  <div className="form-actions wide-field"><button disabled={busy}>{busy?"Saving…":"Create lead"}</button><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button></div>
 </form>;
}
