import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Calendar } from "lucide-react";
import { StatusBadge, EmptyState, Pagination } from "../../components/ui/index";
import api from "../../lib/axios";

interface BookingUser {
  id: string;
  name: string;
  email?: string;
}

interface BookingHotel {
  id: string;
  name: string;
  city?: string;
}

interface BookingRoom {
  id: string;
  name: string;
}

interface Booking {
  id: string;
  confirmationCode: string;
  user?: BookingUser;
  hotel?: BookingHotel;
  room?: BookingRoom;
  checkIn: string;
  checkOut: string;
  totalPrice?: number;
  status: string;
}

interface PaginationState {
  page: number;
  pages: number;
  total?: number;
}

const OwnerBookings = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, pages: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState("");

  const fetchBookings = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "10");
      if (statusFilter) params.set("status", statusFilter);
      const { data } = await api.get(`/bookings/owner-bookings?${params.toString()}`);
      setBookings(data.data || []);
      setPagination(data.pagination || { page, pages: 1, total: 0 });
    } catch (error) {
      console.error(error);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchBookings(1); }, [statusFilter]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Bookings</h1>
          <p className="text-gray-400 text-sm">{pagination.total || 0} total</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {["", "pending", "confirmed", "completed", "cancelled"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                statusFilter === s ? "bg-brand-500 text-white border-brand-500" : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              {s ? s.charAt(0).toUpperCase() + s.slice(1) : "All"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-20 rounded-2xl" />)}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState icon={Calendar} title="No bookings found" description="Bookings for your properties will appear here." />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-surface-50">
                    {["Confirmation", "Guest", "Hotel", "Room", "Dates", "Amount", "Status"].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {bookings.map((b) => {
                    const nights = Math.ceil((new Date(b.checkOut).getTime() - new Date(b.checkIn).getTime()) / 86400000);
                    return (
                      <tr key={b.id} className="hover:bg-surface-50 transition-colors">
                        <td className="px-4 py-3.5 font-mono text-xs text-brand-600 font-semibold whitespace-nowrap">{b.confirmationCode}</td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-gray-800">{b.user?.name}</p>
                          <p className="text-gray-400 text-xs">{b.user?.email}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-gray-700 max-w-32 truncate">{b.hotel?.name}</p>
                          <p className="text-gray-400 text-xs">{b.hotel?.city}</p>
                        </td>
                        <td className="px-4 py-3.5 text-gray-600 whitespace-nowrap">{b.room?.name}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className="text-gray-700">{format(new Date(b.checkIn), "dd MMM yyyy")}</p>
                          <p className="text-gray-400 text-xs">{nights} night{nights !== 1 ? "s" : ""}</p>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-gray-900 whitespace-nowrap">
                          ₹{b.totalPrice?.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    );
                  })}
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

export default OwnerBookings;
