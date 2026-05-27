import { useEffect, useState, useCallback } from "react";
import { format } from "date-fns";
import { Calendar, Search } from "lucide-react";
import { StatusBadge, EmptyState, Pagination, PageSpinner } from "../../components/ui/index";
import api from "../../lib/axios";


interface Booking {
  id: string;
  confirmationCode: string;
  checkIn: string;
  checkOut: string;
  totalPrice: number;
  paymentStatus: "paid" | "refunded" | "pending";
  status: string;
  user?: { name: string; email: string };
  hotel?: { name: string; city: string };
  room?: { name: string };
}

const AdminBookings = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState("");

  const fetchBookings = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "15" });
      if (statusFilter) params.set("status", statusFilter);
      const { data } = await api.get(`/admin/bookings?${params}`);
      setBookings(data.data || []);
      setPagination(data.pagination || {});
    } catch {}
    finally { setLoading(false); }
  }, [statusFilter]);

  useEffect(() => { fetchBookings(1); }, [fetchBookings]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">All Bookings</h1>
          <p className="text-gray-400 text-sm">{pagination.total || 0} total bookings</p>
        </div>
      </div>

      {/* Status filter */}
      <div className="flex gap-2 flex-wrap mb-6">
        {["", "confirmed", "pending", "completed", "cancelled", "no_show"].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
              statusFilter === s ? "bg-brand-500 text-white border-brand-500" : "border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            {s ? s.replace("_", " ").replace(/^\w/, c => c.toUpperCase()) : "All"}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1,2,3,4,5].map(i => <div key={i} className="skeleton h-16 rounded-xl" />)}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState icon={Calendar} title="No bookings found" description="Bookings matching your filter will appear here." />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-surface-50">
                    {["Booking Code", "Customer", "Hotel", "Room", "Check-in", "Check-out", "Total", "Payment", "Status"].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-surface-50 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-xs text-brand-600 font-bold whitespace-nowrap">{b.confirmationCode}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-gray-800 whitespace-nowrap">{b.user?.name}</p>
                        <p className="text-xs text-gray-400">{b.user?.email}</p>
                      </td>
                      <td className="px-4 py-3.5 max-w-40">
                        <p className="font-medium text-gray-700 truncate">{b.hotel?.name}</p>
                        <p className="text-xs text-gray-400">{b.hotel?.city}</p>
                      </td>
                      <td className="px-4 py-3.5 text-gray-600 whitespace-nowrap">{b.room?.name || "—"}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-gray-600">
                        {format(new Date(b.checkIn), "dd MMM yy")}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-gray-600">
                        {format(new Date(b.checkOut), "dd MMM yy")}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-gray-900 whitespace-nowrap">
                        ₹{b.totalPrice?.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`badge ${b.paymentStatus === "paid" ? "badge-success" : b.paymentStatus === "refunded" ? "badge-info" : "badge-warning"} capitalize`}>
                          {b.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={b.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={fetchBookings} />
        </>
      )}
    </div>
  );
};

export default AdminBookings;
