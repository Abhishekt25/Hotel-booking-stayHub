// OwnerDashboard.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Calendar, TrendingUp, Star, ArrowRight, Plus } from "lucide-react";
import { StatusBadge, PageSpinner } from "../../components/ui/index";
import { format } from "date-fns";
import api from "../../lib/axios";

const StatCard = ({ icon: Icon, label, value, color = "brand" }) => (
  <div className="card p-5 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-2xl bg-${color}-50 flex items-center justify-center flex-shrink-0`}>
      <Icon className={`w-6 h-6 text-${color}-500`} />
    </div>
    <div>
      <p className="text-gray-400 text-sm">{label}</p>
      <p className="font-display font-bold text-2xl text-gray-900">{value}</p>
    </div>
  </div>
);

export const OwnerDashboard = () => {
  const [hotels, setHotels] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/hotels/my-hotels"),
      api.get("/bookings/owner-bookings?limit=5"),
    ]).then(([h, b]) => {
      setHotels(h.data.data.hotels || []);
      setBookings(b.data.data || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSpinner />;

  const totalRevenue = bookings.filter(b => b.payment?.status === "paid").reduce((a, b) => a + b.totalPrice, 0);
  const avgRating = hotels.length ? (hotels.reduce((a, h) => a + (h.avgRating || 0), 0) / hotels.length).toFixed(1) : 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-bold text-gray-900">Owner Dashboard</h1>
        <Link to="/owner/hotels/new" className="btn-primary text-sm flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Add Hotel
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Building2} label="My Hotels" value={hotels.length} />
        <StatCard icon={Calendar} label="Total Bookings" value={bookings.length} color="blue" />
        <StatCard icon={TrendingUp} label="Revenue" value={`₹${(totalRevenue / 1000).toFixed(0)}K`} color="green" />
        <StatCard icon={Star} label="Avg Rating" value={avgRating} color="amber" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-gray-900">My Hotels</h2>
            <Link to="/owner/hotels" className="text-sm text-brand-500 hover:text-brand-600 flex items-center gap-1">View all <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          {hotels.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No hotels yet. <Link to="/owner/hotels/new" className="text-brand-500">Add your first hotel</Link></p>
          ) : (
            <div className="space-y-3">
              {hotels.slice(0, 4).map(h => (
                <div key={h.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-50 transition-colors">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface-200 flex-shrink-0">
                    <img src={h.images?.[0]} alt="" className="w-full h-full object-cover" onError={(e) => e.target.style.display="none"} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 text-sm truncate">{h.name}</p>
                    <p className="text-xs text-gray-400">{h.city}</p>
                  </div>
                  <StatusBadge status={h.status} />
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-gray-900">Recent Bookings</h2>
            <Link to="/owner/bookings" className="text-sm text-brand-500 hover:text-brand-600 flex items-center gap-1">View all <ArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
          {bookings.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No bookings yet</p>
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 5).map(b => (
                <div key={b.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-50">
                  <div>
                    <p className="font-medium text-gray-800 text-sm">{b.user?.name}</p>
                    <p className="text-xs text-gray-400">{b.hotel?.name} · {format(new Date(b.checkIn), "dd MMM")}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900 text-sm">₹{b.totalPrice?.toLocaleString("en-IN")}</p>
                    <StatusBadge status={b.status} />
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

export default OwnerDashboard;
