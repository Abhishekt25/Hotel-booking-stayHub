import { useState, useEffect, useCallback } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  MapPin, Wifi, Car, Waves, Dumbbell, Coffee, Utensils,
  Heart, Share2, ChevronLeft, ChevronRight, Check, X,
  Users, Calendar, Minus, Plus,
} from "lucide-react";
import { RatingStars, PageSpinner, StatusBadge } from "../components/ui/index";
import useAuthStore from "../store/authStore";
import api from "../lib/axios";
import toast from "react-hot-toast";
import { format, addDays, differenceInDays, parseISO } from "date-fns";
import { Hotel, Room } from "../types";

const AMENITY_MAP: Record<string, { icon: React.FC<{ className?: string }>; label: string }> = {
  wifi:       { icon: Wifi,     label: "Free WiFi" },
  parking:    { icon: Car,      label: "Free Parking" },
  pool:       { icon: Waves,    label: "Swimming Pool" },
  gym:        { icon: Dumbbell, label: "Fitness Center" },
  spa:        { icon: Coffee,   label: "Spa & Wellness" },
  restaurant: { icon: Utensils, label: "Restaurant" },
};

const fmt = (d: Date) => format(d, "yyyy-MM-dd");

const HotelDetailPage: React.FC = () => {
  const { id }      = useParams<{ id: string }>();
  const { user }    = useAuthStore();
  const navigate    = useNavigate();

  // ── Search state — all editable in sidebar ──────────────────────
  const [checkIn,  setCheckIn]  = useState(fmt(addDays(new Date(), 1)));
  const [checkOut, setCheckOut] = useState(fmt(addDays(new Date(), 2)));
  const [adults,   setAdults]   = useState(2);
  const [children, setChildren] = useState(0);

  // ── Data state ──────────────────────────────────────────────────
  const [hotel,   setHotel]   = useState<Hotel | null>(null);
  const [rooms,   setRooms]   = useState<(Room & { availableRooms?: number })[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [wishlisted,   setWishlisted]   = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  // ── Gallery state ────────────────────────────────────────────────
  const [galleryIdx,  setGalleryIdx]  = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);

  // ── Fetch hotel once ─────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/hotels/${id}`);
        setHotel(data.data.hotel);
        setWishlisted(Boolean(user?.wishlist?.includes(id as string)));
      } catch {
        navigate("/hotels");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, user]);

  // ── Fetch rooms whenever dates change ────────────────────────────
  const fetchRooms = useCallback(async () => {
    if (!id) return;
    setRoomsLoading(true);
    try {
      const { data } = await api.get(`/rooms/hotel/${id}?checkIn=${checkIn}&checkOut=${checkOut}`);
      setRooms(data.data.rooms || []);
    } catch {
      setRooms([]);
    } finally {
      setRoomsLoading(false);
    }
  }, [id, checkIn, checkOut]);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  // ── Date helpers ─────────────────────────────────────────────────
  const onCheckInChange = (val: string) => {
    setCheckIn(val);
    if (val >= checkOut) setCheckOut(fmt(addDays(parseISO(val), 1)));
  };
  const onCheckOutChange = (val: string) => {
    if (val > checkIn) setCheckOut(val);
  };
  const nights = Math.max(1, differenceInDays(parseISO(checkOut), parseISO(checkIn)));

  // ── Book ─────────────────────────────────────────────────────────
  const handleBook = (roomId: string) => {
    if (!user) { navigate("/login"); return; }
    if (user.role !== "customer") { toast.error("Only customers can make bookings"); return; }
    const params = new URLSearchParams({
      checkIn, checkOut,
      adults: String(adults),
      children: String(children),
    });
    navigate(`/book/${id}/${roomId}?${params}`);
  };

  const handleWishlist = async () => {
    if (!user) { navigate("/login"); return; }
    setWishlistLoading(true);
    try {
      await api.post(`/hotels/${id}/wishlist`);
      setWishlisted(w => !w);
      toast.success(wishlisted ? "Removed from wishlist" : "Added to wishlist");
    } catch { toast.error("Failed to update wishlist"); }
    finally { setWishlistLoading(false); }
  };

  if (loading) return <PageSpinner />;
  if (!hotel)  return null;

  const images = hotel.images?.length
    ? hotel.images
    : ["https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800"];

  return (
    <div className="container-page py-8 page-enter">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-5">
        <Link to="/" className="hover:text-brand-500">Home</Link><span>/</span>
        <Link to="/hotels" className="hover:text-brand-500">Hotels</Link><span>/</span>
        <span className="text-gray-700">{hotel.name}</span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="badge badge-info">{hotel.starRating}-Star Hotel</span>
            <StatusBadge status={hotel.status} />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-gray-900 mb-2">{hotel.name}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-brand-400" />
              <span>{hotel.address}, {hotel.city}, {hotel.country}</span>
            </div>
            {hotel.reviewCount > 0 && (
              <div className="flex items-center gap-2">
                <RatingStars rating={hotel.avgRating} size="sm" />
                <span className="font-semibold text-gray-700">{hotel.avgRating?.toFixed(1)}</span>
                <span>({hotel.reviewCount} reviews)</span>
              </div>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handleWishlist} disabled={wishlistLoading}
            className={`p-2.5 rounded-xl border transition-all ${wishlisted ? "border-red-300 bg-red-50 text-red-500" : "border-gray-200 text-gray-400 hover:border-red-300"}`}>
            <Heart className={`w-5 h-5 ${wishlisted ? "fill-red-500" : ""}`} />
          </button>
          <button className="p-2.5 rounded-xl border border-gray-200 text-gray-400 hover:border-gray-300 transition-all">
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Gallery */}
      <div className="grid grid-cols-4 grid-rows-2 gap-2 h-72 sm:h-96 rounded-2xl overflow-hidden mb-8 cursor-pointer"
        onClick={() => setGalleryOpen(true)}>
        {images.slice(0, 5).map((img, i) => (
          <div key={i} className={`relative overflow-hidden bg-surface-200 ${i === 0 ? "col-span-2 row-span-2" : ""}`}>
            <img src={img} alt={`${hotel.name} ${i + 1}`}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              onError={e => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800"; }} />
            {i === 4 && images.length > 5 && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <span className="text-white font-semibold text-lg">+{images.length - 5} more</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {galleryOpen && (
        <div className="fixed inset-0 z-50 bg-black flex items-center justify-center" onClick={() => setGalleryOpen(false)}>
          <button className="absolute top-4 right-4 text-white p-2 hover:bg-white/10 rounded-lg" onClick={() => setGalleryOpen(false)}>
            <X className="w-6 h-6" />
          </button>
          <button className="absolute left-4 text-white p-2 hover:bg-white/10 rounded-lg"
            onClick={e => { e.stopPropagation(); setGalleryIdx(i => (i - 1 + images.length) % images.length); }}>
            <ChevronLeft className="w-7 h-7" />
          </button>
          <img src={images[galleryIdx]} alt="" className="max-h-[85vh] max-w-[90vw] object-contain" onClick={e => e.stopPropagation()} />
          <button className="absolute right-4 text-white p-2 hover:bg-white/10 rounded-lg"
            onClick={e => { e.stopPropagation(); setGalleryIdx(i => (i + 1) % images.length); }}>
            <ChevronRight className="w-7 h-7" />
          </button>
          <span className="absolute bottom-4 text-white/70 text-sm">{galleryIdx + 1} / {images.length}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ── Left: hotel info ─── */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="font-display text-xl font-semibold text-gray-900 mb-3">About this property</h2>
            <p className="text-gray-600 leading-relaxed">{hotel.description}</p>
          </div>

          {hotel.amenities?.length > 0 && (
            <div className="card p-6">
              <h2 className="font-display text-xl font-semibold text-gray-900 mb-4">Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {hotel.amenities.map(a => {
                  const item = AMENITY_MAP[a];
                  const Icon = item?.icon;
                  return (
                    <div key={a} className="flex items-center gap-2.5 p-3 rounded-xl bg-surface-50">
                      {Icon ? <Icon className="w-4 h-4 text-brand-500" /> : <Check className="w-4 h-4 text-green-500" />}
                      <span className="text-sm text-gray-600 capitalize">{item?.label || a.replace(/_/g, " ")}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="card p-6">
            <h2 className="font-display text-xl font-semibold text-gray-900 mb-4">Hotel Policies</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                { label: "Check-in",  value: hotel.checkInTime },
                { label: "Check-out", value: hotel.checkOutTime },
                { label: "Pets",    value: hotel.petsAllowed    ? "Allowed" : "Not allowed" },
                { label: "Smoking", value: hotel.smokingAllowed ? "Allowed" : "Not allowed" },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between py-2.5 border-b border-gray-100 last:border-0">
                  <span className="text-gray-500 font-medium">{label}</span>
                  <span className="text-gray-800">{value}</span>
                </div>
              ))}
              {hotel.cancellation && (
                <div className="col-span-full pt-1">
                  <p className="text-gray-500 font-medium mb-1">Cancellation</p>
                  <p className="text-gray-700">{hotel.cancellation}</p>
                </div>
              )}
            </div>
          </div>

          {hotel.reviews && hotel.reviews.length > 0 && (
            <div className="card p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-xl font-semibold text-gray-900">Guest Reviews</h2>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold font-display text-amber-500">{hotel.avgRating?.toFixed(1)}</span>
                  <div>
                    <RatingStars rating={hotel.avgRating} size="sm" />
                    <p className="text-xs text-gray-400">{hotel.reviewCount} reviews</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                {(hotel.reviews ?? []).slice(0, 5).map(r => (
                  <div key={r.id} className="flex gap-3 pb-4 border-b border-gray-100 last:border-0">
                    <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-brand-700 text-sm font-bold">
                        {(r.user as { name?: string })?.name?.charAt(0) || "G"}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-800 text-sm">{(r.user as { name?: string })?.name || "Guest"}</span>
                        <RatingStars rating={r.rating} size="sm" />
                      </div>
                      <p className="text-gray-600 text-sm leading-relaxed">{r.comment}</p>
                      <p className="text-xs text-gray-400 mt-1">{new Date(r.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right: sticky booking sidebar ─── */}
        <div>
          <div className="card p-5 sticky top-24 space-y-4">
            <h2 className="font-display text-lg font-semibold text-gray-900">Check Availability</h2>

            {/* Date pickers */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-brand-400" /> Check-in
                </label>
                <input type="date" value={checkIn}
                  min={fmt(new Date())}
                  onChange={e => onCheckInChange(e.target.value)}
                  className="input text-sm py-2 px-3 w-full" />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-brand-400" /> Check-out
                </label>
                <input type="date" value={checkOut}
                  min={fmt(addDays(parseISO(checkIn), 1))}
                  onChange={e => onCheckOutChange(e.target.value)}
                  className="input text-sm py-2 px-3 w-full" />
              </div>
            </div>

            {/* Duration */}
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="px-2 py-0.5 bg-brand-50 text-brand-600 rounded-full font-semibold">
                {nights} night{nights !== 1 ? "s" : ""}
              </span>
              <span>{format(parseISO(checkIn), "dd MMM")} → {format(parseISO(checkOut), "dd MMM yyyy")}</span>
            </div>

            {/* Guest counters */}
            <div className="border border-gray-100 rounded-xl overflow-hidden divide-y divide-gray-100">
              {([
                { label: "Adults",   sub: "Age 13+",  val: adults,   set: (d: number) => setAdults(a => Math.max(1, a + d)),   min: 1 },
                { label: "Children", sub: "Age 0–12", val: children, set: (d: number) => setChildren(c => Math.max(0, c + d)), min: 0 },
              ] as const).map(({ label, sub, val, set, min }) => (
                <div key={label} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{label}</p>
                    <p className="text-xs text-gray-400">{sub}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => set(-1)} disabled={val <= min}
                      className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:border-brand-400 hover:text-brand-500 disabled:opacity-30 transition-all">
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center font-bold text-gray-900 text-sm">{val}</span>
                    <button type="button" onClick={() => set(1)}
                      className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:border-brand-400 hover:text-brand-500 transition-all">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Rooms list */}
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-brand-400" />
                Available Rooms
                {roomsLoading && <span className="w-3 h-3 rounded-full border-2 border-brand-400 border-t-transparent animate-spin inline-block" />}
              </h3>

              {!roomsLoading && rooms.length === 0 && (
                <p className="text-gray-400 text-sm text-center py-6 bg-surface-50 rounded-xl">No rooms available for these dates</p>
              )}

              <div className="space-y-3">
                {rooms.map(room => (
                  <div key={room.id} className="border border-gray-100 rounded-xl p-3 hover:border-brand-200 hover:bg-brand-50/20 transition-all">
                    {room.images?.[0] && (
                      <img src={room.images[0]} alt={room.name}
                        className="w-full h-24 object-cover rounded-lg mb-3"
                        onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    )}
                    <div className="flex items-start justify-between mb-1.5">
                      <div>
                        <h4 className="font-semibold text-gray-800 text-sm">{room.name}</h4>
                        <p className="text-xs text-gray-400 capitalize">{room.type} room</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-900">₹{room.price?.toLocaleString("en-IN")}</p>
                        <p className="text-xs text-gray-400">/night</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs text-gray-500 mb-2">
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {room.adults} adults</span>
                      {room.size && <span>{room.size} sq ft</span>}
                      {room.availableRooms !== undefined && (
                        <span className={`font-medium ${room.availableRooms > 0 ? "text-green-600" : "text-red-500"}`}>
                          {room.availableRooms > 0 ? `${room.availableRooms} available` : "Sold out"}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mb-3">
                      ₹{room.price?.toLocaleString("en-IN")} × {nights} night{nights !== 1 ? "s" : ""} =&nbsp;
                      <strong className="text-gray-700">₹{(room.price * nights).toLocaleString("en-IN")}</strong>
                    </p>
                    <button
                      onClick={() => handleBook(room.id)}
                      disabled={room.availableRooms === 0}
                      className="w-full btn-primary text-sm py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {room.availableRooms === 0 ? "Sold Out" : "Book Now"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HotelDetailPage;
