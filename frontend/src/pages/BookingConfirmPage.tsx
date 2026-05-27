// BookingConfirmPage.jsx
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { CheckCircle, MapPin, Calendar, Users, Download, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { PageSpinner } from "../components/ui/index";
import api from "../lib/axios";

interface BookingHotel {
  name?: string;
  city?: string;
  location?: { country?: string };
  images?: string[];
}

interface BookingRoom {
  name?: string;
}

interface BookingGuests {
  adults?: number;
}

interface Booking {
  confirmationCode?: string;
  guestEmail?: string;
  totalPrice?: number;
  hotel?: BookingHotel;
  room?: BookingRoom;
  checkIn: string;
  checkOut: string;
  rooms?: number;
  guests?: BookingGuests;
  paymentMethod?: string;
  paymentStatus?: string;
}

export const BookingConfirmPage = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/bookings/${bookingId}`)
      .then(({ data }) => setBooking(data.data.booking))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [bookingId]);

  if (loading) return <PageSpinner />;
  if (!booking) return null;

  const nights = Math.ceil((new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / 86400000);

  return (
    <div className="container-page py-16 max-w-2xl mx-auto page-enter">
      {/* Success header */}
      <div className="text-center mb-10">
        <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-10 h-10 text-green-500" />
        </div>
        <h1 className="font-display text-3xl font-bold text-gray-900 mb-2">Booking Confirmed!</h1>
        <p className="text-gray-500">You're all set. A confirmation has been sent to {booking.guestEmail}</p>
      </div>

      {/* Booking card */}
      <div className="card overflow-hidden mb-6">
        <div className="bg-mesh p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-white/70 text-sm mb-1">Confirmation Code</p>
              <p className="font-mono font-bold text-2xl tracking-widest">{booking.confirmationCode}</p>
            </div>
            <div className="text-right">
              <p className="text-white/70 text-sm mb-1">Total Paid</p>
              <p className="font-bold text-2xl">₹{booking.totalPrice?.toLocaleString("en-IN")}</p>
            </div>
          </div>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface-200 flex-shrink-0">
              <img src={booking.hotel?.images?.[0]} alt="" className="w-full h-full object-cover" onError={({ currentTarget }) => { currentTarget.style.display = "none"; }} />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{booking.hotel?.name}</h3>
              <p className="text-sm text-gray-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {booking.hotel?.city}, {booking.hotel?.location?.country}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 bg-surface-50 rounded-xl p-4 text-sm">
            <div>
              <p className="text-gray-400 mb-0.5">Check-in</p>
              <p className="font-semibold text-gray-800">{format(new Date(booking.checkIn), "dd MMM yyyy")}</p>
              <p className="text-xs text-gray-400">from 14:00</p>
            </div>
            <div className="text-center border-x border-gray-200">
              <p className="text-gray-400 mb-0.5">Duration</p>
              <p className="font-semibold text-gray-800">{nights} night{nights !== 1 ? "s" : ""}</p>
              <p className="text-xs text-gray-400">{booking.rooms} room{booking.rooms !== 1 ? "s" : ""}</p>
            </div>
            <div className="text-right">
              <p className="text-gray-400 mb-0.5">Check-out</p>
              <p className="font-semibold text-gray-800">{format(new Date(booking.checkOut), "dd MMM yyyy")}</p>
              <p className="text-xs text-gray-400">by 11:00</p>
            </div>
          </div>
          <div className="text-sm text-gray-600">
            <p><span className="text-gray-400">Room:</span> {booking.room?.name}</p>
            <p><span className="text-gray-400">Guests:</span> {booking.guests?.adults} adult{booking.guests?.adults !== 1 ? "s" : ""}</p>
            <p><span className="text-gray-400">Payment:</span> {booking.paymentMethod?.replace("_", " ")} — <span className="text-green-600 font-medium capitalize">{booking.paymentStatus}</span></p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Link to="/my-bookings" className="btn-primary flex-1 text-center py-3 flex items-center justify-center gap-2">
          View All Bookings <ArrowRight className="w-4 h-4" />
        </Link>
        <Link to="/hotels" className="btn-secondary flex-1 text-center py-3">
          Explore More Hotels
        </Link>
      </div>
    </div>
  );
};

export default BookingConfirmPage;
