import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Hotel, Mail, Lock, User, Phone, Building2 } from "lucide-react";
import useAuthStore from "../../store/authStore";
import { UserRole } from "../../types";

// ─── LoginPage ────────────────────────────────────────────────────
const LoginPage: React.FC = () => {
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname;

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPass, setShowPass] = useState(false);

  const redirectMap: Record<UserRole, string> = { admin: "/admin", owner: "/owner", customer: from || "/" };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { success, user } = await login(form.email, form.password);
    if (success && user) navigate(redirectMap[user.role] || "/", { replace: true });
  };

  const demoLogin = async (email: string, password: string) => {
    const { success, user } = await login(email, password);
    if (success && user) navigate(redirectMap[user.role] || "/");
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-mesh flex-col items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative z-10 text-center">
          <div className="w-20 h-20 rounded-3xl bg-brand-500 flex items-center justify-center mx-auto mb-6 shadow-glow">
            <Hotel className="w-10 h-10 text-white" />
          </div>
          <h2 className="font-display text-4xl font-bold text-white mb-4">Welcome Back</h2>
          <p className="text-gray-300 text-lg max-w-xs">Sign in to access your bookings, wishlist, and exclusive deals.</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center">
              <Hotel className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-xl font-semibold">Stay<span className="text-brand-500">Hub</span></span>
          </div>

          <h1 className="font-display text-3xl font-bold text-gray-900 mb-1">Sign In</h1>
          <p className="text-gray-500 mb-8">Don't have an account? <Link to="/register" className="text-brand-500 hover:text-brand-600 font-medium">Join for free</Link></p>

          <div className="bg-surface-50 rounded-2xl p-4 mb-6 border border-gray-100">
            <p className="text-xs text-gray-400 font-medium mb-2.5">Demo accounts (click to fill)</p>
            <div className="flex flex-wrap gap-2">
              {[
                { label: "Admin",    email: "admin@stayhub.com", pass: "Admin@123" },
                { label: "Owner",    email: "owner@stayhub.com", pass: "Owner@123" },
                { label: "Customer", email: "user@stayhub.com",  pass: "User@123"  },
              ].map((d) => (
                <button key={d.label} type="button" onClick={() => demoLogin(d.email, d.pass)}
                  className="flex-1 min-w-20 py-1.5 px-3 text-xs font-medium bg-white border border-gray-200 rounded-lg hover:border-brand-400 hover:text-brand-600 transition-all">
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="input-label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input pl-10" placeholder="you@example.com" required />
              </div>
            </div>
            <div>
              <label className="input-label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type={showPass ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input pl-10 pr-10" placeholder="••••••••" required />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={isLoading} className="btn-primary w-full py-3 text-base">
              {isLoading ? "Signing in…" : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

// ─── RegisterPage ─────────────────────────────────────────────────
export const RegisterPage: React.FC = () => {
  const { register, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", role: "customer" as UserRole });
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.name || form.name.length < 2) errs.name = "Name must be at least 2 characters";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Invalid email address";
    if (form.password.length < 6) errs.password = "Password must be at least 6 characters";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const { success, user } = await register(form);
    if (success && user) {
      const redirectMap: Record<UserRole, string> = { customer: "/", owner: "/owner", admin: "/admin" };
      navigate(redirectMap[user.role] || "/");
    }
  };

  const roleOptions: Array<{ value: UserRole; label: string; icon: React.FC<{ className?: string }>; desc: string }> = [
    { value: "customer", label: "Book Hotels",    icon: User,      desc: "I want to explore and book stays" },
    { value: "owner",    label: "List Property",  icon: Building2, desc: "I want to list my hotel" },
  ];

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-mesh flex-col items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative z-10 text-center">
          <div className="w-20 h-20 rounded-3xl bg-brand-500 flex items-center justify-center mx-auto mb-6 shadow-glow">
            <Hotel className="w-10 h-10 text-white" />
          </div>
          <h2 className="font-display text-4xl font-bold text-white mb-4">Join StayHub</h2>
          <p className="text-gray-300 text-lg max-w-xs">Create your account and start discovering the world's most extraordinary stays.</p>
          <div className="mt-8 space-y-3 text-left">
            {["Free to join — no hidden fees", "Exclusive member rates & offers", "Manage bookings in one place"].map((b) => (
              <div key={b} className="flex items-center gap-3 text-gray-300 text-sm">
                <div className="w-5 h-5 rounded-full bg-brand-500/30 flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3 text-brand-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                {b}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 overflow-y-auto">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl font-bold text-gray-900 mb-1">Create Account</h1>
          <p className="text-gray-500 mb-8">Already have an account? <Link to="/login" className="text-brand-500 hover:text-brand-600 font-medium">Sign in</Link></p>

          <div className="grid grid-cols-2 gap-3 mb-6">
            {roleOptions.map(({ value, label, icon: Icon, desc }) => (
              <button key={value} type="button" onClick={() => setForm({ ...form, role: value })}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all ${form.role === value ? "border-brand-500 bg-brand-50" : "border-gray-200 hover:border-gray-300"}`}>
                <Icon className={`w-5 h-5 mb-1.5 ${form.role === value ? "text-brand-500" : "text-gray-400"}`} />
                <p className={`font-semibold text-sm ${form.role === value ? "text-brand-700" : "text-gray-700"}`}>{label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { label: "Full Name", key: "name", type: "text", icon: User, placeholder: "Your full name" },
              { label: "Email Address", key: "email", type: "email", icon: Mail, placeholder: "you@example.com" },
            ].map(({ label, key, type, icon: Icon, placeholder }) => (
              <div key={key}>
                <label className="input-label">{label}</label>
                <div className="relative">
                  <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type={type} value={form[key as keyof typeof form] as string}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className={`input pl-10 ${errors[key] ? "ring-2 ring-red-300 border-red-300" : ""}`}
                    placeholder={placeholder} />
                </div>
                {errors[key] && <p className="text-red-500 text-xs mt-1">{errors[key]}</p>}
              </div>
            ))}

            <div>
              <label className="input-label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type={showPass ? "text" : "password"} value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={`input pl-10 pr-10 ${errors.password ? "ring-2 ring-red-300 border-red-300" : ""}`}
                  placeholder="Min 6 characters" />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
            </div>

            <div>
              <label className="input-label">Phone Number <span className="text-gray-400 font-normal">(optional)</span></label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input pl-10" placeholder="+91 98765 43210" />
              </div>
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full py-3 text-base">
              {isLoading ? "Creating account…" : "Create Account"}
            </button>
            <p className="text-xs text-gray-400 text-center">
              By signing up, you agree to our <a href="#" className="text-brand-500 hover:underline">Terms of Service</a> and <a href="#" className="text-brand-500 hover:underline">Privacy Policy</a>.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};
