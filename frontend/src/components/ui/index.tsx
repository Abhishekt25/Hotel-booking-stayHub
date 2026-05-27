import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Star, Wifi, Car, Waves, Dumbbell } from "lucide-react";
import { Hotel, Booking, BookingStatus } from "../../types";

// ─── HotelCard ────────────────────────────────────────────────────
const amenityIcons: Record<string, React.FC<{ className?: string }>> = {
  wifi: Wifi, parking: Car, pool: Waves, gym: Dumbbell,
};

interface HotelCardProps { hotel: Hotel; className?: string; }

export const HotelCard: React.FC<HotelCardProps> = ({ hotel, className = "" }) => {
  const image = hotel.images?.[0] || "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600";
  return (
    <Link to={`/hotels/${hotel.id}`} className={`card card-hover group block ${className}`}>
      <div className="relative h-52 overflow-hidden bg-surface-200">
        <img src={image} alt={hotel.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy"
          onError={(e) => { (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600"; }} />
        <div className="absolute top-3 left-3">
          <span className="badge bg-white/95 text-amber-600 shadow-sm font-semibold">{"★".repeat(hotel.starRating || 0)} {hotel.starRating}-Star</span>
        </div>
        {hotel.tags?.includes("luxury") && (
          <div className="absolute top-3 right-3"><span className="badge bg-brand-500 text-white">Luxury</span></div>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-display font-semibold text-gray-900 text-lg leading-snug mb-1 group-hover:text-brand-600 transition-colors line-clamp-1">{hotel.name}</h3>
        <div className="flex items-center gap-1.5 text-sm text-gray-500 mb-3">
          <MapPin className="w-3.5 h-3.5 text-brand-400 flex-shrink-0" />
          <span className="truncate">{hotel.city}, {hotel.country}</span>
        </div>
        {hotel.amenities?.length > 0 && (
          <div className="flex gap-2 mb-3">
            {hotel.amenities.slice(0, 4).map((a) => {
              const Icon = amenityIcons[a];
              return Icon ? (
                <div key={a} title={a} className="w-7 h-7 rounded-lg bg-surface-100 flex items-center justify-center">
                  <Icon className="w-3.5 h-3.5 text-gray-500" />
                </div>
              ) : null;
            })}
          </div>
        )}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 px-2 py-0.5 bg-amber-50 rounded-lg">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span className="text-sm font-semibold text-amber-700">{hotel.avgRating?.toFixed(1) || "New"}</span>
            </div>
            {hotel.reviewCount > 0 && <span className="text-xs text-gray-400">({hotel.reviewCount} reviews)</span>}
          </div>
          <div className="text-right">
            {hotel.startingFrom && (
              <>
                <span className="text-xs text-gray-400 block">from</span>
                <span className="font-bold text-gray-900 text-lg">₹{hotel.startingFrom?.toLocaleString("en-IN")}</span>
                <span className="text-xs text-gray-400">/night</span>
              </>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

// ─── RatingStars ──────────────────────────────────────────────────
interface RatingStarsProps { rating: number; max?: number; size?: "sm" | "md" | "lg"; }
export const RatingStars: React.FC<RatingStarsProps> = ({ rating, max = 5, size = "md" }) => {
  const sizeClass = size === "sm" ? "w-3.5 h-3.5" : size === "lg" ? "w-6 h-6" : "w-5 h-5";
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <svg key={i} className={`${sizeClass} ${i < Math.round(rating) ? "text-amber-400" : "text-gray-200"} fill-current`} viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
};

// ─── Spinner ──────────────────────────────────────────────────────
interface SpinnerProps { size?: "sm" | "md" | "lg"; className?: string; }
export const Spinner: React.FC<SpinnerProps> = ({ size = "md", className = "" }) => {
  const s = size === "sm" ? "w-4 h-4 border-2" : size === "lg" ? "w-10 h-10 border-4" : "w-6 h-6 border-[3px]";
  return <div className={`${s} rounded-full border-gray-200 border-t-brand-500 animate-spin ${className}`} />;
};

export const PageSpinner: React.FC = () => (
  <div className="flex items-center justify-center min-h-64"><Spinner size="lg" /></div>
);

// ─── Pagination ───────────────────────────────────────────────────
interface PaginationProps { page: number; pages: number; onPageChange: (page: number) => void; }
export const Pagination: React.FC<PaginationProps> = ({ page, pages, onPageChange }) => {
  if (pages <= 1) return null;
  const getRange = (): (number | "...")[] => {
    const delta = 2;
    const range: number[] = [];
    for (let i = Math.max(2, page - delta); i <= Math.min(pages - 1, page + delta); i++) range.push(i);
    const withEllipsis: (number | "...")[] = [];
    if (page - delta > 2) withEllipsis.push("...");
    withEllipsis.push(...range);
    if (page + delta < pages - 1) withEllipsis.push("...");
    return [1, ...withEllipsis, ...(pages > 1 ? [pages] : [])];
  };
  return (
    <div className="flex items-center justify-center gap-1.5 mt-8">
      <button onClick={() => onPageChange(page - 1)} disabled={page === 1} className="btn-secondary py-2 px-3 text-sm disabled:opacity-40">←</button>
      {getRange().map((p, i) =>
        p === "..." ? (
          <span key={`e-${i}`} className="px-2 text-gray-400">…</span>
        ) : (
          <button key={p} onClick={() => onPageChange(p as number)}
            className={`w-9 h-9 rounded-xl text-sm font-medium transition-all ${p === page ? "bg-brand-500 text-white shadow-sm" : "btn-secondary py-0 px-0"}`}>
            {p}
          </button>
        )
      )}
      <button onClick={() => onPageChange(page + 1)} disabled={page === pages} className="btn-secondary py-2 px-3 text-sm disabled:opacity-40">→</button>
    </div>
  );
};

// ─── EmptyState ───────────────────────────────────────────────────
interface EmptyStateProps {
  icon?: React.FC<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}
export const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div className="w-16 h-16 rounded-2xl bg-surface-100 flex items-center justify-center mb-4">
      {Icon && <Icon className="w-8 h-8 text-gray-300" />}
    </div>
    <h3 className="font-display text-xl text-gray-700 mb-2">{title}</h3>
    <p className="text-gray-400 text-sm max-w-xs mb-6">{description}</p>
    {action}
  </div>
);

// ─── SkeletonCard ─────────────────────────────────────────────────
export const SkeletonCard: React.FC = () => (
  <div className="card overflow-hidden">
    <div className="skeleton h-52 w-full rounded-none" />
    <div className="p-4 space-y-3">
      <div className="skeleton h-5 w-3/4 rounded" />
      <div className="skeleton h-4 w-1/2 rounded" />
      <div className="flex gap-2">{[1,2,3].map(i => <div key={i} className="skeleton w-7 h-7 rounded-lg" />)}</div>
      <div className="flex justify-between pt-2">
        <div className="skeleton h-6 w-16 rounded" />
        <div className="skeleton h-6 w-20 rounded" />
      </div>
    </div>
  </div>
);

// ─── StatusBadge ─────────────────────────────────────────────────
interface StatusBadgeProps { status: string; }
export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const map: Record<string, string> = {
    confirmed: "badge-success", pending: "badge-warning", cancelled: "badge-danger",
    completed: "badge-info", no_show: "badge-neutral", approved: "badge-success",
    rejected: "badge-danger",
  };
  return <span className={`badge ${map[status] ?? "badge-neutral"} capitalize`}>{status?.replace("_", " ")}</span>;
};

// ─── Modal ────────────────────────────────────────────────────────
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}
export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = "md" }) => {
  if (!isOpen) return null;
  const sizeMap = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-2xl shadow-2xl w-full ${sizeMap[size]} max-h-[90vh] overflow-y-auto animate-slide-up`}>
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="font-display text-xl font-semibold text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-surface-100 text-gray-400 hover:text-gray-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};
