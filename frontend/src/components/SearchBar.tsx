import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Calendar, Users, Search } from "lucide-react";
import { format, addDays } from "date-fns";
import { SearchValues } from "../types";

interface SearchBarProps {
  initialValues?: Partial<SearchValues>;
  compact?: boolean;
}

const SearchBar: React.FC<SearchBarProps> = ({ initialValues = {}, compact = false }) => {
  const navigate = useNavigate();
  const tomorrow = addDays(new Date(), 1);
  const dayAfter = addDays(new Date(), 2);

  const [values, setValues] = useState<SearchValues>({
    city:     initialValues.city     ?? "",
    checkIn:  initialValues.checkIn  ?? format(tomorrow, "yyyy-MM-dd"),
    checkOut: initialValues.checkOut ?? format(dayAfter, "yyyy-MM-dd"),
    adults:   initialValues.adults   ?? 2,
    children: initialValues.children ?? 0,
    rooms:    initialValues.rooms    ?? 1,
  });
  const [guestOpen, setGuestOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      city:     values.city,
      checkIn:  values.checkIn,
      checkOut: values.checkOut,
      adults:   String(values.adults),
      children: String(values.children),
      rooms:    String(values.rooms),
    });
    navigate(`/hotels?${params}`);
  };

  const adj = (field: keyof Pick<SearchValues, "adults" | "children" | "rooms">, delta: number) => {
    setValues((v) => ({
      ...v,
      [field]: Math.max(field === "adults" ? 1 : 0, v[field] + delta),
    }));
  };

  const guestFields: Array<{ label: string; sub: string; field: keyof Pick<SearchValues, "adults" | "children" | "rooms"> }> = [
    { label: "Adults",   sub: "13+ years",  field: "adults" },
    { label: "Children", sub: "0–12 years", field: "children" },
    { label: "Rooms",    sub: "",           field: "rooms" },
  ];

  if (compact) {
    return (
      <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2 bg-white rounded-2xl p-2 shadow-card border border-gray-100">
        <div className="flex items-center gap-2 flex-1 min-w-32 px-3">
          <MapPin className="w-4 h-4 text-brand-400 flex-shrink-0" />
          <input value={values.city} onChange={(e) => setValues({ ...values, city: e.target.value })} placeholder="Destination" className="text-sm bg-transparent outline-none w-full text-gray-700 placeholder-gray-400" />
        </div>
        <div className="w-px h-8 bg-gray-200 hidden sm:block" />
        <div className="flex items-center gap-2 px-3">
          <Calendar className="w-4 h-4 text-brand-400 flex-shrink-0" />
          <input type="date" value={values.checkIn} min={format(new Date(), "yyyy-MM-dd")} onChange={(e) => setValues({ ...values, checkIn: e.target.value })} className="text-sm bg-transparent outline-none text-gray-700 w-32" />
        </div>
        <div className="w-px h-8 bg-gray-200 hidden sm:block" />
        <div className="flex items-center gap-2 px-3">
          <Calendar className="w-4 h-4 text-brand-400 flex-shrink-0" />
          <input type="date" value={values.checkOut} min={values.checkIn} onChange={(e) => setValues({ ...values, checkOut: e.target.value })} className="text-sm bg-transparent outline-none text-gray-700 w-32" />
        </div>
        <button type="submit" className="btn-primary text-sm py-2 px-4 flex items-center gap-1.5">
          <Search className="w-4 h-4" /> Search
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSearch} className="bg-white rounded-2xl p-2 shadow-2xl border border-gray-100 flex flex-wrap lg:flex-nowrap items-stretch gap-1">
      <div className="flex items-center gap-3 flex-1 min-w-48 px-4 py-3 rounded-xl hover:bg-surface-50 transition-colors">
        <MapPin className="w-5 h-5 text-brand-400 flex-shrink-0" />
        <div>
          <label className="text-xs text-gray-400 font-medium block">Destination</label>
          <input value={values.city} onChange={(e) => setValues({ ...values, city: e.target.value })} placeholder="City, hotel, area..." className="text-sm bg-transparent outline-none text-gray-800 placeholder-gray-400 font-medium w-full" />
        </div>
      </div>

      <div className="w-px bg-gray-100 self-stretch hidden lg:block" />

      <div className="flex items-center gap-3 flex-1 min-w-36 px-4 py-3 rounded-xl hover:bg-surface-50 transition-colors">
        <Calendar className="w-5 h-5 text-brand-400 flex-shrink-0" />
        <div>
          <label className="text-xs text-gray-400 font-medium block">Check-in</label>
          <input type="date" value={values.checkIn} min={format(new Date(), "yyyy-MM-dd")} onChange={(e) => setValues({ ...values, checkIn: e.target.value })} className="text-sm bg-transparent outline-none text-gray-800 font-medium" />
        </div>
      </div>

      <div className="w-px bg-gray-100 self-stretch hidden lg:block" />

      <div className="flex items-center gap-3 flex-1 min-w-36 px-4 py-3 rounded-xl hover:bg-surface-50 transition-colors">
        <Calendar className="w-5 h-5 text-brand-400 flex-shrink-0" />
        <div>
          <label className="text-xs text-gray-400 font-medium block">Check-out</label>
          <input type="date" value={values.checkOut} min={values.checkIn ?? format(new Date(), "yyyy-MM-dd")} onChange={(e) => setValues({ ...values, checkOut: e.target.value })} className="text-sm bg-transparent outline-none text-gray-800 font-medium" />
        </div>
      </div>

      <div className="w-px bg-gray-100 self-stretch hidden lg:block" />

      <div className="relative flex items-center gap-3 flex-1 min-w-40 px-4 py-3 rounded-xl hover:bg-surface-50 transition-colors cursor-pointer" onClick={() => setGuestOpen(!guestOpen)}>
        <Users className="w-5 h-5 text-brand-400 flex-shrink-0" />
        <div>
          <label className="text-xs text-gray-400 font-medium block">Guests & Rooms</label>
          <span className="text-sm text-gray-800 font-medium">
            {values.adults + values.children} guest{values.adults + values.children !== 1 ? "s" : ""}, {values.rooms} room{values.rooms !== 1 ? "s" : ""}
          </span>
        </div>
        {guestOpen && (
          <div className="absolute top-full left-0 mt-2 bg-white rounded-2xl shadow-card-hover border border-gray-100 p-4 w-64 z-30 animate-slide-down" onClick={(e) => e.stopPropagation()}>
            {guestFields.map(({ label, sub, field }) => (
              <div key={field} className="flex items-center justify-between py-3 border-b last:border-0 border-gray-100">
                <div>
                  <p className="text-sm font-medium text-gray-700">{label}</p>
                  {sub && <p className="text-xs text-gray-400">{sub}</p>}
                </div>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => adj(field, -1)} className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:border-brand-400 hover:text-brand-500 transition-colors text-lg leading-none">−</button>
                  <span className="w-4 text-center text-sm font-semibold text-gray-800">{values[field]}</span>
                  <button type="button" onClick={() => adj(field, 1)} className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-600 hover:border-brand-400 hover:text-brand-500 transition-colors text-lg leading-none">+</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button type="submit" className="btn-primary flex items-center gap-2 px-6 py-3 rounded-xl text-base font-semibold">
        <Search className="w-5 h-5" />
        <span className="hidden sm:inline">Search</span>
      </button>
    </form>
  );
};

export default SearchBar;
