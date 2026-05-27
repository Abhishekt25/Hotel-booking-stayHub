/// <reference types="vite/client" />
import { useState, useEffect } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { format, differenceInDays, addDays, parseISO } from "date-fns";
import {
  CreditCard, Smartphone, Building, Lock,
  Calendar, Users, ChevronRight,
} from "lucide-react";
import { Spinner, PageSpinner } from "../components/ui/index";
import useAuthStore from "../store/authStore";
import api from "../lib/axios";
import toast from "react-hot-toast";
import { Hotel, Room, PaymentMethod } from "../types";

// ─── Razorpay types ───────────────────────────────────────────────
declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}
interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler?: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
}
interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}
interface RazorpayInstance { open(): void; }

// ─── Constants ───────────────────────────────────────────────────
const TAX_RATE         = 0.12;
const SERVICE_FEE_RATE = 0.05;
const fmt = (d: Date) => format(d, "yyyy-MM-dd");

// Ensure Razorpay SDK is loaded once
const loadRazorpay = (): Promise<boolean> =>
  new Promise(resolve => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload  = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: React.FC<{ className?: string }> }[] = [
  { value: "credit_card",  label: "Credit Card",  icon: CreditCard },
  { value: "debit_card",   label: "Debit Card",   icon: CreditCard },
  { value: "upi",          label: "UPI",           icon: Smartphone },
  { value: "netbanking",   label: "Net Banking",  icon: Building },
];

const BookingPage: React.FC = () => {
  const { hotelId, roomId } = useParams<{ hotelId: string; roomId: string }>();
  const [sp] = useSearchParams();
  const navigate   = useNavigate();
  const { user }   = useAuthStore();

  // ── Dates from URL — guaranteed to be future dates from HotelDetailPage ──
  const rawCheckIn  = sp.get("checkIn");
  const rawCheckOut = sp.get("checkOut");

  // Safety: if somehow dates are missing or in past, default to tomorrow
  const safeCheckIn = (() => {
    const tomorrow = fmt(addDays(new Date(), 1));
    if (!rawCheckIn) return tomorrow;
    return rawCheckIn >= fmt(new Date()) ? rawCheckIn : tomorrow;
  })();
  const safeCheckOut = (() => {
    if (!rawCheckOut) return fmt(addDays(parseISO(safeCheckIn), 1));
    return rawCheckOut > safeCheckIn ? rawCheckOut : fmt(addDays(parseISO(safeCheckIn), 1));
  })();

  const adults  = parseInt(sp.get("adults") || "2");
  const nights  = Math.max(1, differenceInDays(parseISO(safeCheckOut), parseISO(safeCheckIn)));

  const [hotel,     setHotel]    = useState<Hotel | null>(null);
  const [room,      setRoom]     = useState<Room | null>(null);
  const [loading,   setLoading]  = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("credit_card");
  const [rooms,         setRooms]         = useState(1);
  const [guestDetails,  setGuestDetails]  = useState({
    name:  user?.name  || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });
  const [specialRequests, setSpecialRequests] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/hotels/${hotelId}`);
        setHotel(data.data.hotel);
        const found = (data.data.rooms as Room[])?.find(r => r.id === roomId);
        if (!found) { toast.error("Room not found"); navigate(-1); return; }
        setRoom(found);
      } catch {
        navigate("/hotels");
      } finally {
        setLoading(false);
      }
    })();
  }, [hotelId, roomId]);

  if (loading) return <PageSpinner />;
  if (!hotel || !room) return null;

  // ── Price calc ───────────────────────────────────────────────────
  const basePrice   = room.price * nights * rooms;
  const taxes       = Math.round(basePrice * TAX_RATE       * 100) / 100;
  const serviceFee  = Math.round(basePrice * SERVICE_FEE_RATE * 100) / 100;
  const total       = basePrice + taxes + serviceFee;
  const totalPaise  = Math.round(total * 100); // Razorpay uses smallest currency unit

  // ── Create booking in DB ─────────────────────────────────────────
  const createBookingInDB = async (transactionId: string, rzpPaymentId?: string) => {
    const { data } = await api.post("/bookings", {
      hotelId,
      roomId,
      checkIn:  safeCheckIn,
      checkOut: safeCheckOut,
      guests:   { adults, children: 0 },
      rooms,
      guestDetails,
      payment:  {
        method:        paymentMethod,
        transactionId: rzpPaymentId || transactionId,
      },
      specialRequests,
    });
    return data.data.booking;
  };

  // ── Razorpay flow ─────────────────────────────────────────────────
  const handleRazorpay = async () => {
    const loaded = await loadRazorpay();
    if (!loaded) { toast.error("Razorpay SDK failed to load"); return; }

    const rzpKey = import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined;
    if (!rzpKey) {
      toast.error("Razorpay key not configured — using demo mode");
      await handleDemoPayment();
      return;
    }

    setSubmitting(true);
    try {
      // Create Razorpay order on backend
      const { data: orderData } = await api.post("/payments/razorpay/order", {
        amount: totalPaise,
        currency: "INR",
        receipt: `booking_${Date.now()}`,
      });

      const options: RazorpayOptions = {
        key:      rzpKey,
        amount:   totalPaise,
        currency: "INR",
        name:     "StayHub",
        description: `${hotel.name} — ${room.name}`,
        order_id: orderData.data.id,
        prefill:  {
          name:    guestDetails.name,
          email:   guestDetails.email,
          contact: guestDetails.phone,
        },
        theme: { color: "#f97316" },
        handler: async (response: RazorpayResponse) => {
          try {
            // Verify on backend
            await api.post("/payments/razorpay/verify", {
              razorpay_order_id:    response.razorpay_order_id,
              razorpay_payment_id:  response.razorpay_payment_id,
              razorpay_signature:   response.razorpay_signature,
            });
            const booking = await createBookingInDB(response.razorpay_order_id, response.razorpay_payment_id);
            toast.success("Payment successful! Booking confirmed 🎉");
            navigate(`/booking-confirm/${booking.id}`);
          } catch {
            toast.error("Payment verification failed. Contact support.");
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            toast.error("Payment cancelled");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setSubmitting(false);
      toast.error((err as { response?: { data?: { message?: string } } }).response?.data?.message || "Failed to initiate payment");
    }
  };

  // ── Demo/fallback payment (no Razorpay key) ───────────────────────
  const handleDemoPayment = async () => {
    setSubmitting(true);
    try {
      const booking = await createBookingInDB(`DEMO-${Date.now()}`);
      toast.success("Demo booking confirmed! 🎉");
      navigate(`/booking-confirm/${booking.id}`);
    } catch (err) {
      toast.error((err as { response?: { data?: { message?: string } } }).response?.data?.message || "Booking failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestDetails.name || !guestDetails.email || !guestDetails.phone) {
      toast.error("Please fill in all guest details"); return;
    }
    const rzpKey = import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined;
    if (rzpKey) {
      await handleRazorpay();
    } else {
      await handleDemoPayment();
    }
  };

  // ── Price summary sidebar ─────────────────────────────────────────
  const PriceSummary = () => (
    <div className="card p-5 sticky top-24">
      <h3 className="font-display font-semibold text-gray-900 mb-4">Price Summary</h3>
      <div className="flex gap-3 pb-4 border-b border-gray-100 mb-4">
        <div className="w-14 h-14 rounded-xl overflow-hidden bg-surface-200 flex-shrink-0">
          {hotel.images?.[0] && (
            <img src={hotel.images[0]} alt="" className="w-full h-full object-cover"
              onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
          )}
        </div>
        <div>
          <p className="font-semibold text-gray-800 text-sm">{hotel.name}</p>
          <p className="text-xs text-gray-400">{room.name}</p>
          <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-400">
            <Calendar className="w-3 h-3" />
            <span>{format(parseISO(safeCheckIn), "dd MMM")} → {format(parseISO(safeCheckOut), "dd MMM")}</span>
          </div>
        </div>
      </div>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>₹{room.price?.toLocaleString("en-IN")} × {nights} night{nights !== 1 ? "s" : ""} × {rooms} room{rooms !== 1 ? "s" : ""}</span>
          <span>₹{basePrice.toLocaleString("en-IN")}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Taxes (12%)</span>
          <span>₹{taxes.toLocaleString("en-IN")}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Service fee (5%)</span>
          <span>₹{serviceFee.toLocaleString("en-IN")}</span>
        </div>
        <div className="border-t border-gray-200 pt-2 flex justify-between font-bold text-gray-900 text-base">
          <span>Total</span>
          <span>₹{total.toLocaleString("en-IN")}</span>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs text-green-600 bg-green-50 rounded-xl p-3">
        <Lock className="w-3.5 h-3.5 flex-shrink-0" />
        <span>Your payment is encrypted and secure.</span>
      </div>
    </div>
  );

  return (
    <div className="container-page py-8 page-enter">
      <h1 className="font-display text-3xl font-bold text-gray-900 mb-2">Complete Your Booking</h1>
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-8">
        {["Guest Details", "Payment", "Confirmation"].map((s, i) => (
          <span key={s} className="flex items-center gap-2">
            <span className={i === 0 ? "text-brand-500 font-medium" : ""}>{i + 1}. {s}</span>
            {i < 2 && <ChevronRight className="w-3.5 h-3.5" />}
          </span>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Guest details */}
            <div className="card p-6">
              <h2 className="font-display text-xl font-semibold text-gray-900 mb-5">Guest Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="input-label">Full Name *</label>
                  <input value={guestDetails.name} onChange={e => setGuestDetails({ ...guestDetails, name: e.target.value })}
                    className="input" placeholder="As on ID proof" required />
                </div>
                <div>
                  <label className="input-label">Email Address *</label>
                  <input type="email" value={guestDetails.email} onChange={e => setGuestDetails({ ...guestDetails, email: e.target.value })}
                    className="input" placeholder="Confirmation sent here" required />
                </div>
                <div>
                  <label className="input-label">Phone Number *</label>
                  <input type="tel" value={guestDetails.phone} onChange={e => setGuestDetails({ ...guestDetails, phone: e.target.value })}
                    className="input" placeholder="+91 98765 43210" required />
                </div>
                <div>
                  <label className="input-label">Number of Rooms</label>
                  <select value={rooms} onChange={e => setRooms(parseInt(e.target.value))} className="input">
                    {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} room{n !== 1 ? "s" : ""}</option>)}
                  </select>
                </div>
                <div className="col-span-full">
                  <label className="input-label">
                    Special Requests <span className="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <textarea value={specialRequests} onChange={e => setSpecialRequests(e.target.value)}
                    className="input h-24 resize-none" maxLength={500}
                    placeholder="Early check-in, dietary requirements, room preferences…" />
                  <p className="text-xs text-gray-400 mt-1 text-right">{specialRequests.length}/500</p>
                </div>
              </div>
            </div>

            {/* Payment method */}
            <div className="card p-6">
              <h2 className="font-display text-xl font-semibold text-gray-900 mb-5">Payment Method</h2>

              {/* Razorpay notice or demo badge */}
              {import.meta.env.VITE_RAZORPAY_KEY_ID ? (
                <div className="mb-4 flex items-center gap-2 px-4 py-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700">
                  <Lock className="w-4 h-4 flex-shrink-0" />
                  Razorpay secure payment — test mode active
                </div>
              ) : (
                <div className="mb-4 flex items-center gap-2 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
                  Demo mode — add <code className="font-mono text-xs bg-amber-100 px-1 py-0.5 rounded">VITE_RAZORPAY_KEY_ID</code> to enable Razorpay
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {PAYMENT_METHODS.map(({ value, label, icon: Icon }) => (
                  <label key={value}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                      paymentMethod === value ? "border-brand-500 bg-brand-50" : "border-gray-200 hover:border-gray-300"
                    }`}>
                    <input type="radio" name="payment" value={value} checked={paymentMethod === value}
                      onChange={() => setPaymentMethod(value)} className="hidden" />
                    <Icon className={`w-5 h-5 ${paymentMethod === value ? "text-brand-500" : "text-gray-400"}`} />
                    <span className={`text-xs font-medium text-center ${paymentMethod === value ? "text-brand-700" : "text-gray-600"}`}>{label}</span>
                  </label>
                ))}
              </div>

              {/* Test card hint when Razorpay enabled */}
              {import.meta.env.VITE_RAZORPAY_KEY_ID && (
                <div className="mt-4 p-4 bg-surface-50 rounded-xl text-xs text-gray-500 space-y-1">
                  <p className="font-semibold text-gray-700 mb-2">Razorpay Test Cards</p>
                  <p>Card: <span className="font-mono">4111 1111 1111 1111</span></p>
                  <p>Expiry: any future date &nbsp;|&nbsp; CVV: any 3 digits</p>
                  <p>UPI: <span className="font-mono">success@razorpay</span></p>
                </div>
              )}
            </div>

            {/* Booking dates summary */}
            <div className="card p-5">
              <h2 className="font-display text-base font-semibold text-gray-900 mb-3">Booking Summary</h2>
              <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-brand-400" />
                  <span>
                    {format(parseISO(safeCheckIn), "dd MMM yyyy")} → {format(parseISO(safeCheckOut), "dd MMM yyyy")}
                    <span className="text-gray-400 ml-1">({nights} night{nights !== 1 ? "s" : ""})</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-brand-400" />
                  <span>{adults} adult{adults !== 1 ? "s" : ""} · {rooms} room{rooms !== 1 ? "s" : ""}</span>
                </div>
              </div>
            </div>

            <button type="submit" disabled={submitting}
              className="btn-primary w-full py-4 text-base font-semibold flex items-center justify-center gap-2">
              {submitting ? (
                <><Spinner size="sm" /> Processing…</>
              ) : (
                <><Lock className="w-4 h-4" /> Confirm & Pay ₹{total.toLocaleString("en-IN")}</>
              )}
            </button>
          </div>

          <div><PriceSummary /></div>
        </div>
      </form>
    </div>
  );
};

export default BookingPage;
