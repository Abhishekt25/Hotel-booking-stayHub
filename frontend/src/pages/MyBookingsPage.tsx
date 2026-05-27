import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { format } from "date-fns";
import { Calendar, MapPin, ArrowRight, X } from "lucide-react";
import { StatusBadge, PageSpinner, Pagination, EmptyState, Modal } from "../components/ui/index";
import api from "../lib/axios";
import toast from "react-hot-toast";
import type { Booking, Pagination as PaginationData } from "../types";

export const MyBookingsPage = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationData>({ total: 0, page: 1, limit: 8, pages: 1 });
  const [statusFilter, setStatusFilter] = useState("");
  const [cancelModal, setCancelModal] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const fetchBookings = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "8" });
      if (statusFilter) params.set("status", statusFilter);
      const { data } = await api.get(`/bookings/my-bookings?${params}`);
      setBookings(data.data || []);
      setPagination(data.pagination || { total: 0, page, limit: 8, pages: 1 });
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBookings(1); }, [statusFilter]);

  const handleCancel = async () => {
    if (!cancelModal) return;
    setCancelling(true);
    try {
      await api.patch(`/bookings/${cancelModal.id}/cancel`, { reason: "Cancelled by user" });
      toast.success("Booking cancelled successfully");
      setCancelModal(null);
      fetchBookings();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to cancel booking");
    } finally { setCancelling(false); }
  };

  return (
    <div className="container-page py-10 page-enter">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-gray-900">My Bookings</h1>
          <p className="text-gray-500 text-sm mt-0.5">{pagination.total || 0} total booking{pagination.total !== 1 ? "s" : ""}</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {["", "confirmed", "pending", "completed", "cancelled"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-all ${
                statusFilter === s ? "bg-brand-500 text-white border-brand-500" : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              {s ? s.charAt(0).toUpperCase() + s.slice(1) : "All"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="skeleton h-40 rounded-2xl" />)}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No bookings yet"
          description="Start exploring hotels and make your first booking today!"
          action={<Link to="/hotels" className="btn-primary text-sm">Explore Hotels</Link>}
        />
      ) : (
        <>
          <div className="space-y-4">
            {bookings.map((b: Booking) => {
              const nights = Math.ceil((new Date(b.checkOut).getTime() - new Date(b.checkIn).getTime()) / 86400000);
              return (
                <div key={b.id} className="card p-5 flex flex-col sm:flex-row gap-4">
                  <div className="w-full sm:w-28 h-24 sm:h-auto rounded-xl overflow-hidden bg-surface-200 flex-shrink-0">
                    <img
                      src={b.hotel?.images?.[0]}
                      alt=""
                      className="w-full h-full object-cover"
                      onError={({ currentTarget }) => { currentTarget.style.display = "none"; }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                      <div>
                        <h3 className="font-display font-semibold text-gray-900">{b.hotel?.name}</h3>
                        <p className="text-gray-400 text-sm flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {b.hotel?.city}
                        </p>
                      </div>
                      <StatusBadge status={b.status} />
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-3">
                      <span><span className="text-gray-400">Room:</span> {b.room?.name}</span>
                      <span><span className="text-gray-400">Check-in:</span> {format(new Date(b.checkIn), "dd MMM yyyy")}</span>
                      <span><span className="text-gray-400">{nights} night{nights !== 1 ? "s" : ""}</span></span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-gray-900">₹{b.totalPrice?.toLocaleString("en-IN")}</span>
                        <span className="text-xs text-gray-400 ml-1">· {b.confirmationCode}</span>
                      </div>
                      <div className="flex gap-2">
                        {b.status === "confirmed" && (
                          <button onClick={() => setCancelModal(b)} className="btn-secondary text-xs py-1.5 px-3 text-red-500 hover:border-red-300">
                            Cancel
                          </button>
                        )}
                        <Link to={`/my-bookings/${b.id}`} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1">
                          Details <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={fetchBookings} />
        </>
      )}

      <Modal isOpen={!!cancelModal} onClose={() => setCancelModal(null)} title="Cancel Booking" size="sm">
        <p className="text-gray-600 mb-6">Are you sure you want to cancel booking <strong>{cancelModal?.confirmationCode}</strong>? This action cannot be undone.</p>
        <div className="flex gap-3">
          <button onClick={() => setCancelModal(null)} className="btn-secondary flex-1">Keep Booking</button>
          <button onClick={handleCancel} disabled={cancelling} className="btn-danger flex-1">
            {cancelling ? "Cancelling…" : "Yes, Cancel"}
          </button>
        </div>
      </Modal>
    </div>
  );
};

export const BookingDetailPage = () => {
  const { id } = useParams();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/bookings/${id}`)
      .then(({ data }) => setBooking(data.data.booking))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageSpinner />;
  if (!booking) return <div className="container-page py-20 text-center text-gray-400">Booking not found</div>;

  const nights = Math.ceil((new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / 86400000);

  return (
    <div className="container-page py-10 max-w-3xl mx-auto page-enter">
      <Link to="/my-bookings" className="flex items-center gap-2 text-sm text-gray-400 hover:text-brand-500 mb-6 transition-colors">
        ← Back to My Bookings
      </Link>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl font-bold text-gray-900">Booking Details</h1>
        <StatusBadge status={booking.status} />
      </div>
      <div className="grid gap-5">
        <div className="card p-6">
          <div className="font-mono text-xs text-gray-400 mb-1">Confirmation Code</div>
          <div className="font-mono font-bold text-2xl text-brand-500 tracking-widest">{booking.confirmationCode}</div>
        </div>
        <div className="card p-6 grid sm:grid-cols-2 gap-5">
          <div>
            <h3 className="font-semibold text-gray-700 mb-3 text-sm">Hotel</h3>
            <p className="font-display font-semibold text-gray-900">{booking.hotel?.name}</p>
            <p className="text-sm text-gray-500">{booking.hotel?.city}, {booking.hotel?.country}</p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-700 mb-3 text-sm">Room</h3>
            <p className="font-semibold text-gray-900">{booking.room?.name}</p>
            <p className="text-sm text-gray-500 capitalize">{booking.room?.type} room</p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-700 mb-3 text-sm">Dates</h3>
            <p className="text-gray-900">{format(new Date(booking.checkIn), "dd MMM yyyy")} → {format(new Date(booking.checkOut), "dd MMM yyyy")}</p>
            <p className="text-sm text-gray-500">{nights} night{nights !== 1 ? "s" : ""} · {booking.rooms} room{booking.rooms !== 1 ? "s" : ""}</p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-700 mb-3 text-sm">Guests</h3>
            <p className="text-gray-900">{booking.adults} adult{booking.adults !== 1 ? "s" : ""}</p>
          </div>
        </div>
        <div className="card p-6">
          <h3 className="font-semibold text-gray-700 mb-4 text-sm">Price Breakdown</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-gray-600"><span>₹{booking.pricePerNight?.toLocaleString("en-IN")} × {booking.nights} nights × {booking.rooms} rooms</span><span>₹{(booking.pricePerNight * booking.nights * booking.rooms)?.toLocaleString("en-IN")}</span></div>
            <div className="flex justify-between text-gray-600"><span>Taxes</span><span>₹{booking.taxes?.toLocaleString("en-IN")}</span></div>
            <div className="flex justify-between text-gray-600"><span>Service fee</span><span>₹{booking.serviceFee?.toLocaleString("en-IN")}</span></div>
            <div className="border-t border-gray-200 pt-2 flex justify-between font-bold text-gray-900 text-base"><span>Total Paid</span><span>₹{booking.totalPrice?.toLocaleString("en-IN")}</span></div>
          </div>
        </div>
        <div className="card p-6 grid sm:grid-cols-2 gap-5 text-sm">
          <div>
            <h3 className="font-semibold text-gray-700 mb-3">Guest Details</h3>
            <p>{booking.guestName}</p>
            <p className="text-gray-500">{booking.guestEmail}</p>
            <p className="text-gray-500">{booking.guestPhone}</p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-700 mb-3">Payment</h3>
            <p className="capitalize">{booking.paymentMethod?.replace("_", " ")}</p>
            <p className="text-gray-500">TXN: {booking.transactionId}</p>
            <p className={booking.paymentStatus === "paid" ? "text-green-600 font-medium" : "text-gray-500"}>
              {booking.paymentStatus?.toUpperCase()}
            </p>
          </div>
        </div>
        {booking.specialRequests && (
          <div className="card p-6 text-sm">
            <h3 className="font-semibold text-gray-700 mb-2">Special Requests</h3>
            <p className="text-gray-600">{booking.specialRequests}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookingsPage;
