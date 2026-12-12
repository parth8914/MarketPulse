import { useTheme } from "./context/ThemeContext.jsx";
import { Navigate, Route, Routes, Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import CompanyListPage from "./pages/CompanyListPage.jsx";
import CompanyDetailsPage from "./pages/CompanyDetailsPage.jsx";
import ContactsPage from "./pages/ContactsPage.jsx";
import LeadPipelinePage from "./pages/LeadPipelinePage.jsx";
import LeadDetailsPage from "./pages/LeadDetailsPage.jsx";
import CampaignsPage from "./pages/CampaignsPage.jsx";
import TaskListPage from "./pages/TaskListPage.jsx";
import NotificationCenter from "./components/NotificationCenter.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
export default function App(){
    const {loading,user}=useAuth();
    const { theme, toggleTheme } = useTheme();
 if(loading)return <main className="page-shell"><p>Loading MarketPulse…</p></main>;
 const canManageCampaigns=["Admin","Marketing Manager"].includes(user?.role);
 return <><nav className="top-nav"><Link to="/" className="nav-brand">MarketPulse</Link>{user&&<div className="nav-links"><button
  type="button"
  className="theme-toggle"
  onClick={toggleTheme}
  aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
  title="Change appearance"
>
  <span className="theme-toggle-icon">
    {theme === "dark" ? "☀" : "☾"}
  </span>
  <span>
    {theme === "dark" ? "Light mode" : "Dark mode"}
  </span>
</button><Link to="/companies">Companies</Link><Link to="/contacts">Contacts</Link><Link to="/leads">Leads</Link><Link to="/tasks">Tasks</Link><NotificationCenter/>{canManageCampaigns&&<Link to="/campaigns">Campaigns</Link>}<Link to="/profile">Profile</Link><span>{user.role}</span></div>}</nav><Routes>
 <Route path="/login" element={user?<Navigate to="/" replace/>:<LoginPage/>}/><Route path="/register" element={user?<Navigate to="/" replace/>:<RegisterPage/>}/>
 <Route element={<ProtectedRoute/>}><Route path="/" element={<DashboardPage/>}/><Route path="/profile" element={<ProfilePage/>}/><Route path="/companies" element={<CompanyListPage/>}/><Route path="/companies/:id" element={<CompanyDetailsPage/>}/><Route path="/contacts" element={<ContactsPage/>}/><Route path="/leads" element={<LeadPipelinePage/>}/><Route path="/leads/:id" element={<LeadDetailsPage/>}/><Route path="/tasks" element={<TaskListPage/>}/><Route path="/campaigns" element={<CampaignsPage/>}/><Route path="/campaigns/:id" element={<CampaignsPage/>}/></Route>
 <Route path="*" element={<Navigate to={user?"/":"/login"} replace/>}/></Routes></>;
}