import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import useAuthStore from "../../store/authStore";
import toast from "react-hot-toast";
import { UserRole } from "../../types";

// ─── Shared inner form ────────────────────────────────────────────
interface LoginFormProps {
  expectedRole: UserRole;
  redirectPath: string;
  demoEmail: string;
  demoPassword: string;
  accentClass: string;
  panelTitle: string;
  panelSubtitle: string;
  formTitle: string;
  formSubtitle: React.ReactNode;
}

const LoginForm: React.FC<LoginFormProps> = ({
  expectedRole, redirectPath, demoEmail, demoPassword,
  accentClass, panelTitle, panelSubtitle, formTitle, formSubtitle,
}) => {
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname;

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { success, user } = await login(form.email, form.password);
    if (!success || !user) return;
    if (user.role !== expectedRole) {
      toast.error(`This login is for ${expectedRole}s only. You are a ${user.role}.`);
      return;
    }
    navigate(from || redirectPath, { replace: true });
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className={`hidden lg:flex lg:w-2/5 ${accentClass} flex-col items-center justify-center p-12 relative overflow-hidden`}>
        <div className="absolute top-0 right-0 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-56 h-56 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center mx-auto mb-5 backdrop-blur-sm border border-white/30">
            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z"/>
            </svg>
          </div>
          <h2 className="font-display text-3xl font-bold text-white mb-2">StayHub</h2>
          <p className="text-xl font-semibold text-white/90 mb-1">{panelTitle}</p>
          <p className="text-white/70 text-sm">{panelSubtitle}</p>

          {/* Demo credentials card */}
          <div className="mt-8 px-5 py-4 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/20 text-left">
            <p className="text-white/50 text-xs font-medium mb-2 uppercase tracking-wider">Demo credentials</p>
            <p className="text-white text-sm font-mono mb-1">{demoEmail}</p>
            <p className="text-white/70 text-sm font-mono">{demoPassword}</p>
            <button
              onClick={() => setForm({ email: demoEmail, password: demoPassword })}
              className="mt-3 w-full py-1.5 px-3 bg-white/20 hover:bg-white/30 text-white text-xs rounded-lg transition-colors font-medium"
            >
              Click to fill →
            </button>
          </div>
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8 flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z"/>
              </svg>
            </div>
            <span className="font-display text-xl font-bold">Stay<span className="text-brand-500">Hub</span></span>
          </div>

          <h1 className="font-display text-3xl font-bold text-gray-900 mb-1">{formTitle}</h1>
          <div className="mb-8 text-gray-500">{formSubtitle}</div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="input-label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input pl-10" placeholder="you@example.com" required autoComplete="email" />
              </div>
            </div>

            <div>
              <label className="input-label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type={showPass ? "text" : "password"} value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input pl-10 pr-10" placeholder="••••••••" required autoComplete="current-password" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full py-3 text-base">
              {isLoading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          {/* Cross-role nav */}
          <div className="mt-8 pt-6 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-400 mb-3">Sign in as a different role</p>
            <div className="flex gap-2 justify-center">
              {expectedRole !== "customer" && (
                <Link to="/login" className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-brand-400 hover:text-brand-600 transition-all">Guest</Link>
              )}
              {expectedRole !== "owner" && (
                <Link to="/owner/login" className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-brand-400 hover:text-brand-600 transition-all">Owner</Link>
              )}
              {expectedRole !== "admin" && (
                <Link to="/admin/login" className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-brand-400 hover:text-brand-600 transition-all">Admin</Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── CustomerLogin (/login) ───────────────────────────────────────
const CustomerLogin: React.FC = () => (
  <LoginForm
    expectedRole="customer"
    redirectPath="/"
    demoEmail="user@stayhub.com"
    demoPassword="User@123"
    accentClass="bg-gradient-to-br from-brand-500 to-brand-700"
    panelTitle="Welcome Back"
    panelSubtitle="Discover extraordinary stays"
    formTitle="Sign In"
    formSubtitle={
      <>Don't have an account? <Link to="/register" className="text-brand-500 hover:text-brand-600 font-medium">Join for free</Link></>
    }
  />
);

export default CustomerLogin;

// ─── AdminLogin (/admin/login) ────────────────────────────────────
export const AdminLogin: React.FC = () => (
  <LoginForm
    expectedRole="admin"
    redirectPath="/admin"
    demoEmail="admin@stayhub.com"
    demoPassword="Admin@123"
    accentClass="bg-gradient-to-br from-navy-800 to-navy-950"
    panelTitle="Admin Portal"
    panelSubtitle="Manage the entire StayHub platform"
    formTitle="Admin Sign In"
    formSubtitle={<span className="text-sm">Restricted access — authorised personnel only</span>}
  />
);

// ─── OwnerLogin (/owner/login) ────────────────────────────────────
export const OwnerLogin: React.FC = () => (
  <LoginForm
    expectedRole="owner"
    redirectPath="/owner"
    demoEmail="owner@stayhub.com"
    demoPassword="Owner@123"
    accentClass="bg-gradient-to-br from-emerald-600 to-emerald-800"
    panelTitle="Owner Portal"
    panelSubtitle="Manage your hotels and bookings"
    formTitle="Owner Sign In"
    formSubtitle={<span className="text-sm">Don't have a hotel listed? <Link to="/register" className="text-brand-500 hover:text-brand-600 font-medium">Register as owner</Link></span>}
  />
);
