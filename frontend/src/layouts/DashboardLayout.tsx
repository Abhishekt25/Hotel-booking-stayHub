import { useState } from "react";
import { Outlet, NavLink, useNavigate, Link } from "react-router-dom";
import {
  Hotel, LayoutDashboard, Users, Calendar,
  Building2, LogOut, Menu, X, ChevronRight, Bell,
} from "lucide-react";
import useAuthStore from "../store/authStore";

interface NavItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  exact?: boolean;
}

interface DashboardLayoutProps {
  role: "admin" | "owner";
}

const adminNav: NavItem[] = [
  { to: "/admin",          label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/users",    label: "Users",     icon: Users },
  { to: "/admin/hotels",   label: "Hotels",    icon: Building2 },
  { to: "/admin/bookings", label: "Bookings",  icon: Calendar },
];

const ownerNav: NavItem[] = [
  { to: "/owner",          label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/owner/hotels",   label: "My Hotels", icon: Building2 },
  { to: "/owner/bookings", label: "Bookings",  icon: Calendar },
];

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ role }) => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navItems = role === "admin" ? adminNav : ownerNav;

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const SidebarContent: React.FC = () => (
    <div className="flex flex-col h-full">
      <div className="px-6 py-5 border-b border-white/10">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center">
            <Hotel className="w-4 h-4 text-white" />
          </div>
          <span className="font-display text-lg font-semibold text-white">
            Stay<span className="text-brand-400">Hub</span>
          </span>
        </Link>
        <div className="mt-3">
          <span className="badge bg-brand-500/20 text-brand-300 text-xs px-2.5 py-0.5 rounded-full font-medium capitalize">
            {role} Panel
          </span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map(({ to, label, icon: Icon, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive ? "bg-brand-500 text-white shadow-md" : "text-gray-400 hover:text-white hover:bg-white/8"
              }`
            }
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0">
            <span className="text-brand-300 text-sm font-bold">
              {user?.name?.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-gray-500 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-surface-100 overflow-hidden">
      <aside className="hidden lg:flex lg:flex-col w-60 bg-navy-950 flex-shrink-0">
        <SidebarContent />
      </aside>

      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-60 bg-navy-950 flex flex-col animate-slide-up z-10">
            <button onClick={() => setSidebarOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-surface-100 text-gray-500 transition-colors">
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-sm text-gray-400">
              <span className="capitalize">{role}</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-gray-700 font-medium">Panel</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-lg hover:bg-surface-100 text-gray-500 transition-colors">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-500" />
            </button>
            <Link to="/" className="btn-secondary text-xs py-1.5 px-3">← Back to Site</Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          <div className="max-w-7xl mx-auto page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
