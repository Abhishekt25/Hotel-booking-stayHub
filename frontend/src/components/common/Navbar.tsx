import { useState, useRef, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Hotel, Menu, X, ChevronDown, Heart,
  LogOut, LayoutDashboard, Settings,
} from "lucide-react";
import useAuthStore from "../../store/authStore";
import { UserRole } from "../../types";

const Navbar: React.FC = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropOpen, setDropOpen]     = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleLogout = async () => {
    setDropOpen(false);
    await logout();
    navigate("/");
  };

  const dashboardMap: Record<UserRole, string> = {
    admin: "/admin", owner: "/owner", customer: "/",
  };
  const loginMap: Record<UserRole, string> = {
    admin: "/admin/login", owner: "/owner/login", customer: "/login",
  };
  const dashboardLink = user ? dashboardMap[user.role] : "/";

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm">
      <div className="container-page">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center shadow-sm group-hover:bg-brand-600 transition-colors">
              <Hotel className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-xl font-semibold text-gray-900">
              Stay<span className="text-brand-500">Hub</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/hotels"
              className={({ isActive }) => `px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-brand-50 text-brand-600" : "text-gray-600 hover:text-gray-900 hover:bg-surface-100"}`}>
              Explore Hotels
            </NavLink>
            {user?.role === "customer" && (
              <>
                <NavLink to="/my-bookings"
                  className={({ isActive }) => `px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-brand-50 text-brand-600" : "text-gray-600 hover:text-gray-900 hover:bg-surface-100"}`}>
                  My Bookings
                </NavLink>
                <NavLink to="/wishlist"
                  className={({ isActive }) => `px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${isActive ? "bg-brand-50 text-brand-600" : "text-gray-600 hover:text-gray-900 hover:bg-surface-100"}`}>
                  <Heart className="w-4 h-4" /> Wishlist
                </NavLink>
              </>
            )}
          </nav>

          {/* Right */}
          <div className="flex items-center gap-3">
            {!user ? (
              <div className="hidden md:flex items-center gap-2">
                <Link to="/login"    className="btn-secondary text-sm py-2 px-4">Sign In</Link>
                <Link to="/register" className="btn-primary  text-sm py-2 px-4">Join Free</Link>
              </div>
            ) : (
              <div className="relative hidden md:block" ref={dropRef}>
                <button onClick={() => setDropOpen(!dropOpen)}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-gray-200 hover:border-gray-300 hover:bg-surface-50 transition-all">
                  <div className="w-7 h-7 rounded-full bg-brand-100 flex items-center justify-center overflow-hidden">
                    {user.avatar
                      ? <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                      : <span className="text-brand-700 text-xs font-bold">{user.name?.charAt(0).toUpperCase()}</span>
                    }
                  </div>
                  <span className="text-sm font-medium text-gray-700 max-w-[6rem] truncate">{user.name}</span>
                  <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${dropOpen ? "rotate-180" : ""}`} />
                </button>

                {dropOpen && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl shadow-card-hover border border-gray-100 py-1.5 animate-slide-down">
                    <div className="px-4 py-2.5 border-b border-gray-100 mb-1">
                      <p className="text-xs text-gray-400">Signed in as</p>
                      <p className="text-sm font-semibold text-gray-800 truncate">{user.email}</p>
                      <span className="badge badge-info mt-1">{user.role}</span>
                    </div>
                    {(user.role === "admin" || user.role === "owner") && (
                      <Link to={dashboardLink} onClick={() => setDropOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-surface-50 transition-colors">
                        <LayoutDashboard className="w-4 h-4 text-gray-400" /> Dashboard
                      </Link>
                    )}
                    <Link to="/profile" onClick={() => setDropOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-surface-50 transition-colors">
                      <Settings className="w-4 h-4 text-gray-400" /> Settings
                    </Link>
                    <div className="border-t border-gray-100 mt-1 pt-1">
                      <button onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors">
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-surface-100 transition-colors">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-gray-100 py-4 space-y-1 animate-slide-down">
            <MobileLink to="/hotels" onClick={() => setMobileOpen(false)}>Explore Hotels</MobileLink>
            {user?.role === "customer" && (
              <>
                <MobileLink to="/my-bookings" onClick={() => setMobileOpen(false)}>My Bookings</MobileLink>
                <MobileLink to="/wishlist"    onClick={() => setMobileOpen(false)}>Wishlist</MobileLink>
              </>
            )}
            {(user?.role === "admin" || user?.role === "owner") && (
              <MobileLink to={dashboardLink} onClick={() => setMobileOpen(false)}>Dashboard</MobileLink>
            )}
            {user && <MobileLink to="/profile" onClick={() => setMobileOpen(false)}>Profile</MobileLink>}

            <div className="pt-2 mt-2 border-t border-gray-100 flex gap-2">
              {!user ? (
                <>
                  <Link to="/login"    onClick={() => setMobileOpen(false)} className="flex-1 btn-secondary text-sm text-center">Sign In</Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1 btn-primary  text-sm text-center">Join Free</Link>
                </>
              ) : (
                <button onClick={handleLogout} className="flex-1 btn-danger text-sm">Sign Out</button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

interface MobileLinkProps { to: string; children: React.ReactNode; onClick: () => void; }
const MobileLink: React.FC<MobileLinkProps> = ({ to, children, onClick }) => (
  <NavLink to={to} onClick={onClick}
    className={({ isActive }) => `block px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${isActive ? "bg-brand-50 text-brand-600" : "text-gray-700 hover:bg-surface-100"}`}>
    {children}
  </NavLink>
);

export default Navbar;
