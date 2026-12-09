import { useEffect,useState } from "react";
export default function LeadForm({initialValue,onSubmit,onCancel,busy=false}) {
 const [form,setForm]=useState({name:"",company:"",contact:"",email:"",phone:"",estimatedValue:"",expectedCloseDate:"",notes:""});
 const [error,setError]=useState("");
 useEffect(()=>{if(initialValue)setForm({name:initialValue.name||"",company:initialValue.company?._id||initialValue.company||"",contact:initialValue.contact?._id||initialValue.contact||"",email:initialValue.email||"",phone:initialValue.phone||"",estimatedValue:initialValue.estimatedValue??"",expectedCloseDate:initialValue.expectedCloseDate?new Date(initialValue.expectedCloseDate).toISOString().slice(0,10):"",notes:initialValue.notes||""});},[initialValue]);
 function change(e){setForm(v=>({...v,[e.target.name]:e.target.value}));}
 async function submit(e){e.preventDefault();setError("");const body={...form,email:form.email||undefined,phone:form.phone||null,estimatedValue:form.estimatedValue===""?null:Number(form.estimatedValue),expectedCloseDate:form.expectedCloseDate||null};if(initialValue){delete body.company;delete body.contact;}else body.contact=body.contact||null;try{await onSubmit(body);}catch(err){setError(err.message||"Unable to save lead");}}
 return <form className="crm-form" onSubmit={submit}>
  <label>Lead / opportunity name<input name="name" value={form.name} onChange={change} required minLength="2" maxLength="160"/></label>
  {!initialValue&&<><label>Company ID<input name="company" value={form.company} onChange={change} required placeholder="Authorized company ID"/></label><label>Contact ID (optional)<input name="contact" value={form.contact} onChange={change} placeholder="Contact belonging to this company"/></label></>}
  <label>Email<input name="email" type="email" value={form.email||""} onChange={change}/></label>
  <label>Phone<input name="phone" value={form.phone||""} onChange={change}/></label>
  <label>Estimated value<input name="estimatedValue" type="number" min="0" step="0.01" value={form.estimatedValue} onChange={change}/></label>
  <label>Expected close date<input name="expectedCloseDate" type="date" value={form.expectedCloseDate} onChange={change}/></label>
  <label className="wide-field">Notes<textarea name="notes" rows="3" value={form.notes||""} onChange={change}/></label>
  {!initialValue&&<p className="form-hint wide-field">New leads always start in the New stage. Stage changes and assignment changes are audited separately.</p>}
  {error&&<p role="alert" className="form-error">{error}</p>}
  <div className="form-actions wide-field"><button disabled={busy}>{busy?"Saving…":initialValue?"Update lead":"Create lead"}</button><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button></div>
 </form>;
}
