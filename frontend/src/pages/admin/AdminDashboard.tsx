import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from "recharts";
import {
  Users, Building2, Calendar, TrendingUp, TrendingDown,
  Clock, CheckCircle, XCircle, Star, ArrowRight
} from "lucide-react";
import { StatusBadge, PageSpinner } from "../../components/ui/index";
import { format } from "date-fns";
import api from "../../lib/axios";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  sub?: string;
  trend?: number;
  color?: ColorKey;
}

interface TooltipProps {
  active?: boolean;
  payload?: { color: string; name: string; value: number }[];
  label?: string;
}

interface BookingStatus {
  id: string;
  count: number;
}

interface RecentBooking {
  id: string;
  totalPrice: number;
  status: string;
  user?: { name: string };
  hotel?: { name: string };
}

interface TopHotel {
  id: string;
  name: string;
  city: string;
  avgRating: number;
  reviewCount: number;
}

type ColorKey = "brand" | "blue" | "green" | "amber";

interface DashboardStats {
  totalUsers: number;
  totalHotels: number;
  totalBookings: number;
  pendingHotels: number;
  monthRevenue: number;
  revenueGrowth: number;
}

interface DashboardData {
  stats: DashboardStats;
  recentBookings: RecentBooking[];
  bookingsByStatus: BookingStatus[];
  chartData: { month: string; revenue: number; bookings: number }[];
  topHotels: TopHotel[];
}

const COLORS = ["#f97316", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"];
const StatCard: React.FC<StatCardProps> = ({
  icon: Icon, label, value, sub, trend, color = "brand"
}) => {
  const colorMap: Record<ColorKey, { bg: string; text: string }> = {
    brand: { bg: "bg-brand-50", text: "text-brand-500" },
    blue: { bg: "bg-blue-50", text: "text-blue-500" },
    green: { bg: "bg-green-50", text: "text-green-500" },
    amber: { bg: "bg-amber-50", text: "text-amber-500" },
  };
  const c = colorMap[color as ColorKey] || colorMap.brand;
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-2xl ${c.bg} flex items-center justify-center`}>
          <Icon className={`w-5 h-5 ${c.text}`} />
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium ${trend >= 0 ? "text-green-600" : "text-red-500"}`}>
            {trend >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <p className="text-gray-400 text-sm mb-0.5">{label}</p>
      <p className="font-display font-bold text-2xl text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
};

const CustomTooltip: React.FC<TooltipProps> = ({ active, payload, label }) =>{
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-card p-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.name === "revenue" ? `₹${p.value?.toLocaleString("en-IN")}` : p.value}
        </p>
      ))}
    </div>
  );
};

const AdminDashboard = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/admin/dashboard")
      .then(({ data }) => setData(data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSpinner />;
  if (!data) return null;

  const { stats, recentBookings, bookingsByStatus, chartData, topHotels } = data;

  const pieData = bookingsByStatus.map((b) => ({
    name: b.id.charAt(0).toUpperCase() + b.id.slice(1),
    value: b.count,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-400 text-sm">Welcome back — here's what's happening.</p>
        </div>
        {stats.pendingHotels > 0 && (
          <Link to="/admin/hotels?status=pending" className="flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl text-sm font-medium hover:bg-amber-100 transition-colors">
            <Clock className="w-4 h-4" />
            {stats.pendingHotels} pending approval{stats.pendingHotels !== 1 ? "s" : ""}
          </Link>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label="Total Customers"
          value={stats.totalUsers?.toLocaleString("en-IN")}
          color="blue"
        />
        <StatCard
          icon={Building2}
          label="Active Hotels"
          value={stats.totalHotels?.toLocaleString("en-IN")}
          sub={`${stats.pendingHotels} pending approval`}
          color="brand"
        />
        <StatCard
          icon={Calendar}
          label="Total Bookings"
          value={stats.totalBookings?.toLocaleString("en-IN")}
          color="green"
        />
        <StatCard
          icon={TrendingUp}
          label="Month Revenue"
          value={`₹${(stats.monthRevenue / 1000).toFixed(0)}K`}
          trend={stats.revenueGrowth}
          sub="vs last month"
          color="amber"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Revenue & Bookings area chart */}
        <div className="card p-6 xl:col-span-2">
          <h2 className="font-display font-semibold text-gray-900 mb-1">Revenue & Bookings</h2>
          <p className="text-gray-400 text-xs mb-5">Last 6 months</p>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradBookings" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
              <Area type="monotone" dataKey="revenue" name="revenue" stroke="#f97316" strokeWidth={2} fill="url(#gradRevenue)" />
              <Area type="monotone" dataKey="bookings" name="bookings" stroke="#3b82f6" strokeWidth={2} fill="url(#gradBookings)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Booking status pie */}
        <div className="card p-6">
          <h2 className="font-display font-semibold text-gray-900 mb-1">Bookings by Status</h2>
          <p className="text-gray-400 text-xs mb-5">Distribution overview</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={3}
                dataKey="value"
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => [v, "bookings"]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {pieData.map((d, i) => (
              <div key={d.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-gray-600">{d.name}</span>
                </div>
                <span className="font-semibold text-gray-800">{d.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent bookings */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-gray-900">Recent Bookings</h2>
            <Link to="/admin/bookings" className="text-sm text-brand-500 hover:text-brand-600 flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentBookings.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">No bookings yet</p>
          ) : (
            <div className="space-y-3">
              {recentBookings.map((b) => (
                <div key={b.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-brand-700 text-xs font-bold">{b.user?.name?.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{b.user?.name}</p>
                      <p className="text-xs text-gray-400">{b.hotel?.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">₹{b.totalPrice?.toLocaleString("en-IN")}</p>
                    <StatusBadge status={b.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top hotels */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-gray-900">Top Rated Hotels</h2>
            <Link to="/admin/hotels" className="text-sm text-brand-500 hover:text-brand-600 flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {topHotels.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-6">No approved hotels yet</p>
          ) : (
            <div className="space-y-3">
              {topHotels.map((h, idx) => (
                <div key={h.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-50 transition-colors">
                  <span className="w-6 h-6 rounded-lg bg-surface-100 flex items-center justify-center text-xs font-bold text-gray-500 flex-shrink-0">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 text-sm truncate">{h.name}</p>
                    <p className="text-xs text-gray-400">{h.city}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span className="text-sm font-semibold text-gray-700">{h.avgRating?.toFixed(1)}</span>
                    <span className="text-xs text-gray-400">({h.reviewCount})</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
