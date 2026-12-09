import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault(); setError(""); setBusy(true);
    try { await login(form); navigate("/", { replace: true }); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <main className="page-shell"><section className="auth-card">
    <div className="brand-mark">MP</div><p className="eyebrow">MARKETPULSE ACCOUNT</p>
    <h1>Welcome back</h1><p className="intro">Sign in to your workspace.</p>
    <form onSubmit={submit} className="auth-form">
      <label>Email<input type="email" autoComplete="email" required value={form.email} onChange={e => setForm({...form,email:e.target.value})}/></label>
      <label>Password<input type="password" autoComplete="current-password" required value={form.password} onChange={e => setForm({...form,password:e.target.value})}/></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
    <p className="auth-foot">New to MarketPulse? <Link to="/register">Create an account</Link></p>
  </section></main>;
}
