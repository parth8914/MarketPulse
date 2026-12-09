import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault(); setError(""); setBusy(true);
    try { await register(form); navigate("/login", { replace: true, state: { message: "Account created. Please sign in." } }); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <main className="page-shell"><section className="auth-card">
    <div className="brand-mark">MP</div><p className="eyebrow">JOIN MARKETPULSE</p>
    <h1>Create account</h1><p className="intro">Create your workspace account. New accounts start as Sales Representatives.</p>
    <form onSubmit={submit} className="auth-form">
      <label>Full name<input autoComplete="name" minLength="2" maxLength="80" required value={form.name} onChange={e => setForm({...form,name:e.target.value})}/></label>
      <label>Email<input type="email" autoComplete="email" required value={form.email} onChange={e => setForm({...form,email:e.target.value})}/></label>
      <label>Password<input type="password" autoComplete="new-password" minLength="12" maxLength="72" required value={form.password} onChange={e => setForm({...form,password:e.target.value})}/><small>Use 12–72 characters (maximum 72 UTF-8 bytes).</small></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
    </form>
    <p className="auth-foot">Already registered? <Link to="/login">Sign in</Link></p>
  </section></main>;
}
