import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  return <main className="page-shell"><section className="welcome-card">
    <div className="brand-mark">MP</div><p className="eyebrow">MARKETPULSE WORKSPACE</p>
    <h1>Hello, {user?.name}</h1><p className="intro">You are signed in as <strong>{user?.role}</strong>.</p>
    <div className="connection"><div><strong>Account</strong><p>{user?.email}</p></div></div>
    <p><Link to="/profile">Manage profile and password</Link></p>
    <button onClick={() => logout()}>Sign out</button>
  </section></main>;
}
