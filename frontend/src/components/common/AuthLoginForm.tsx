// Shared login form — used by CustomerLogin, AdminLogin, OwnerLogin
import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import useAuthStore from "../../store/authStore";

interface AuthLoginFormProps {
  role: "customer" | "admin" | "owner";
  title: string;
  subtitle: string;
  accentColor: string;         // Tailwind bg class for panel
  redirectPath: string;        // where to go after login
  demoEmail: string;
  demoPassword: string;
  registerLink?: string;       // only for customer
}

const AuthLoginForm: React.FC<AuthLoginFormProps> = ({
  role, title, subtitle, accentColor, redirectPath,
  demoEmail, demoPassword, registerLink,
}) => {
  const { login, isLoading } = useAuthStore();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPass, setShowPass] = useState(false);

  // We import useNavigate here so each page stays self-contained
  const navigate = (() => {
    // lazy dynamic import to avoid circular deps
    const { useNavigate } = require("react-router-dom");
    return useNavigate();
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { success, user } = await login(form.email, form.password);
    if (!success || !user) return;
    if (user.role !== role) {
      const { default: toast } = await import("react-hot-toast");
      toast.error(`This login is for ${role}s only. You are a ${user.role}.`);
      return;
    }
    navigate(redirectPath, { replace: true });
  };

  const fillDemo = async () => {
    setForm({ email: demoEmail, password: demoPassword });
  };

  return (
    <div className="min-h-screen flex">
      {/* Left decorative panel */}
      <div className={`hidden lg:flex lg:w-1/2 ${accentColor} flex-col items-center justify-center p-12 relative overflow-hidden`}>
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 rounded-full bg-white/10 blur-3xl" />
        <div className="relative z-10 text-center">
          <div className="w-20 h-20 rounded-3xl bg-white/20 flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/30">
            <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z"/>
            </svg>
          </div>
          <h2 className="font-display text-4xl font-bold text-white mb-3">StayHub</h2>
          <p className="text-white/80 text-lg">{subtitle}</p>
          <div className="mt-8 px-6 py-4 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/20 text-left">
            <p className="text-white/60 text-xs font-medium mb-2">Demo credentials</p>
            <p className="text-white text-sm font-mono">{demoEmail}</p>
            <p className="text-white/70 text-sm font-mono">{demoPassword}</p>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden mb-8">
            <span className="font-display text-2xl font-bold text-gray-900">
              Stay<span className="text-brand-500">Hub</span>
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold text-gray-900 mb-1">{title}</h1>

          {registerLink ? (
            <p className="text-gray-500 mb-8">
              No account?{" "}
              <Link to={registerLink} className="text-brand-500 hover:text-brand-600 font-medium">Create one free</Link>
            </p>
          ) : (
            <p className="text-gray-500 mb-8">Sign in to your {role} account</p>
          )}

          {/* Quick fill */}
          <button
            type="button"
            onClick={fillDemo}
            className="w-full mb-6 px-4 py-2.5 text-sm font-medium bg-surface-50 border border-gray-200 rounded-xl hover:border-brand-400 hover:bg-brand-50 hover:text-brand-600 transition-all text-gray-600"
          >
            Fill demo credentials
          </button>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="input-label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input pl-10"
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label className="input-label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPass ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input pl-10 pr-10"
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full py-3 text-base">
              {isLoading ? "Signing in…" : "Sign In"}
            </button>
          </form>

          {/* Cross-role links */}
          <div className="mt-8 pt-6 border-t border-gray-100">
            <p className="text-xs text-gray-400 text-center mb-3">Sign in as a different role</p>
            <div className="flex gap-2 justify-center flex-wrap">
              {role !== "customer" && (
                <Link to="/login" className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-brand-400 hover:text-brand-600 transition-all">
                  Customer
                </Link>
              )}
              {role !== "owner" && (
                <Link to="/owner/login" className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-brand-400 hover:text-brand-600 transition-all">
                  Hotel Owner
                </Link>
              )}
              {role !== "admin" && (
                <Link to="/admin/login" className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-brand-400 hover:text-brand-600 transition-all">
                  Admin
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLoginForm;
