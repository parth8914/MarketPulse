import { useEffect,useState } from "react";
export default function ContactForm({initialValue,onSubmit,onCancel,busy=false}) {
 const [form,setForm]=useState({firstName:"",lastName:"",email:"",phone:"",designation:"",company:""});
 const [error,setError]=useState("");
 useEffect(()=>{if(initialValue)setForm({firstName:initialValue.firstName||"",lastName:initialValue.lastName||"",email:initialValue.email||"",phone:initialValue.phone||"",designation:initialValue.designation||"",company:initialValue.company?._id||initialValue.company||""});},[initialValue]);
 function change(e){setForm(v=>({...v,[e.target.name]:e.target.value}));}
 async function submit(e){e.preventDefault();setError("");const payload={...form,email:form.email||undefined,phone:form.phone||null,designation:form.designation||null};if(initialValue)delete payload.company;try{await onSubmit(payload);}catch(err){setError(err.message||"Unable to save contact");}}
 return <form className="crm-form" onSubmit={submit}>
  <label>First name<input name="firstName" value={form.firstName} onChange={change} required maxLength="80"/></label>
  <label>Last name<input name="lastName" value={form.lastName} onChange={change} required maxLength="80"/></label>
  <label>Email<input name="email" type="email" value={form.email||""} onChange={change}/></label>
  <label>Phone<input name="phone" value={form.phone||""} onChange={change} maxLength="32"/></label>
  <label>Designation<input name="designation" value={form.designation||""} onChange={change} maxLength="120"/></label>
  {!initialValue&&<label>Company ID<input name="company" value={form.company} onChange={change} required placeholder="Paste an authorized company ID"/></label>}
  {error&&<p role="alert" className="form-error">{error}</p>}
  <div className="form-actions wide-field"><button disabled={busy}>{busy?"Saving…":initialValue?"Update contact":"Save contact"}</button><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button></div>
 </form>;
}
