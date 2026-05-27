import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, User, Mail, Lock, Phone, Building2 } from "lucide-react";
import useAuthStore from "../../store/authStore";
import { UserRole } from "../../types";

const RegisterPage: React.FC = () => {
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
    { value: "customer", label: "Book Hotels",   icon: User,      desc: "Explore and book stays" },
    { value: "owner",    label: "List Property", icon: Building2, desc: "List and manage hotels" },
  ];

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-mesh flex-col items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative z-10 text-center">
          <h2 className="font-display text-4xl font-bold text-white mb-4">Join StayHub</h2>
          <p className="text-gray-300 text-lg max-w-xs">Create your account and start discovering extraordinary stays.</p>
          <div className="mt-8 space-y-3 text-left">
            {["Free to join — no hidden fees", "Exclusive member rates", "Manage bookings in one place"].map(b => (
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

      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 overflow-y-auto bg-white">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z"/>
              </svg>
            </div>
            <span className="font-display text-xl font-semibold">Stay<span className="text-brand-500">Hub</span></span>
          </div>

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
            <div>
              <label className="input-label">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                  className={`input pl-10 ${errors.name ? "ring-2 ring-red-300 border-red-300" : ""}`} placeholder="Your full name" />
              </div>
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="input-label">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                  className={`input pl-10 ${errors.email ? "ring-2 ring-red-300 border-red-300" : ""}`} placeholder="you@example.com" />
              </div>
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
            </div>

            <div>
              <label className="input-label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type={showPass ? "text" : "password"} value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  className={`input pl-10 pr-10 ${errors.password ? "ring-2 ring-red-300 border-red-300" : ""}`} placeholder="Min 6 characters" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
            </div>

            <div>
              <label className="input-label">Phone <span className="text-gray-400 font-normal">(optional)</span></label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                  className="input pl-10" placeholder="+91 98765 43210" />
              </div>
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full py-3 text-base">
              {isLoading ? "Creating account…" : "Create Account"}
            </button>
            <p className="text-xs text-gray-400 text-center">
              By signing up you agree to our <a href="#" className="text-brand-500 hover:underline">Terms</a> and <a href="#" className="text-brand-500 hover:underline">Privacy Policy</a>.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
