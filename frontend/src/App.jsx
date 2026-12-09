import { Navigate, Route, Routes, Link } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";

export default function App(){
 const {loading,user}=useAuth();
 if(loading) return <main className="page-shell"><p>Loading MarketPulse…</p></main>;
 return <><nav className="top-nav"><Link to="/" className="nav-brand">MarketPulse</Link>{user&&<span>{user.role}</span>}</nav>
 <Routes>
  <Route path="/login" element={user?<Navigate to="/" replace/>:<LoginPage/>}/>
  <Route path="/register" element={user?<Navigate to="/" replace/>:<RegisterPage/>}/>
  <Route element={<ProtectedRoute/>}>
   <Route path="/" element={<DashboardPage/>}/>
   <Route path="/profile" element={<ProfilePage/>}/>
  </Route>
  <Route path="*" element={<Navigate to={user?"/":"/login"} replace/>}/>
 </Routes></>;
}
