import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function saveProfile(e) {
    e.preventDefault(); setError(""); setMessage("");
    try { await updateProfile({ name }); setMessage("Profile updated."); }
    catch (err) { setError(err.message); }
  }
  async function savePassword(e) {
    e.preventDefault(); setError(""); setMessage("");
    try { await changePassword(passwords); setMessage("Password changed. Sign in again."); }
    catch (err) { setError(err.message); }
  }

  return <main className="page-shell"><section className="auth-card">
    <p className="eyebrow">ACCOUNT SETTINGS</p><h1>Your profile</h1>
    <form className="auth-form" onSubmit={saveProfile}>
      <label>Name<input required minLength="2" maxLength="80" value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>Email<input value={user?.email || ""} disabled/></label><button>Save profile</button>
    </form>
    <hr/>
    <h2>Change password</h2>
    <form className="auth-form" onSubmit={savePassword}>
      <label>Current password<input type="password" required value={passwords.currentPassword} onChange={e=>setPasswords({...passwords,currentPassword:e.target.value})}/></label>
      <label>New password<input type="password" minLength="12" maxLength="128" required value={passwords.newPassword} onChange={e=>setPasswords({...passwords,newPassword:e.target.value})}/></label>
      <button>Change password</button>
    </form>
    {message && <p className="success-message">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </section></main>;
}
