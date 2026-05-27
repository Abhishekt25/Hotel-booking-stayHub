import { useState, useEffect, useCallback, ChangeEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { SlidersHorizontal, X, ChevronDown, Building2 } from "lucide-react";
import SearchBar from "../components/SearchBar";
import { HotelCard, SkeletonCard, Pagination, EmptyState } from "../components/ui/index";
import api from "../lib/axios";
import { Hotel } from "../types";

const AMENITY_OPTIONS = [
  { value: "wifi", label: "WiFi" },
  { value: "pool", label: "Swimming Pool" },
  { value: "gym", label: "Gym" },
  { value: "spa", label: "Spa" },
  { value: "restaurant", label: "Restaurant" },
  { value: "parking", label: "Free Parking" },
  { value: "bar", label: "Bar" },
  { value: "beach_access", label: "Beach Access" },
  { value: "pet_friendly", label: "Pet Friendly" },
  { value: "airport_shuttle", label: "Airport Shuttle" },
];

const STAR_OPTIONS = [5, 4, 3, 2, 1];

interface HotelFilters {
  minPrice: string;
  maxPrice: string;
  minRating: string;
  amenities: string[];
  starRating: string[];
  sort: string;
}

const HotelsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [filters, setFilters] = useState<HotelFilters>({
    minPrice: searchParams.get("minPrice") || "",
    maxPrice: searchParams.get("maxPrice") || "",
    minRating: searchParams.get("minRating") || "",
    amenities: searchParams.get("amenities")?.split(",").filter(Boolean) || [],
    starRating: searchParams.get("starRating")?.split(",").filter(Boolean) || [],
    sort: searchParams.get("sort") || "-avgRating",
  });

  const fetchHotels = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      const city = searchParams.get("city");
      const checkIn = searchParams.get("checkIn");
      const checkOut = searchParams.get("checkOut");
      const adults = searchParams.get("adults");
      const rooms = searchParams.get("rooms");

      if (city) params.set("city", city);
      if (checkIn) params.set("checkIn", checkIn);
      if (checkOut) params.set("checkOut", checkOut);
      if (adults) params.set("adults", adults);
      if (rooms) params.set("rooms", rooms);
      if (filters.minPrice) params.set("minPrice", filters.minPrice);
      if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
      if (filters.minRating) params.set("minRating", filters.minRating);
      if (filters.amenities.length) params.set("amenities", filters.amenities.join(","));
      if (filters.starRating.length) params.set("starRating", filters.starRating.join(","));
      params.set("sort", filters.sort);
      params.set("page", String(page));
      params.set("limit", "12");

      const { data } = await api.get(`/hotels?${params}`);
      setHotels(data.data || []);
      setPagination(data.pagination || {});
    } catch {}
    finally { setLoading(false); }
  }, [searchParams, filters]);

  useEffect(() => { fetchHotels(1); }, [searchParams, filters.sort]);

  const applyFilters = () => {
    fetchHotels(1);
    setFiltersOpen(false);
  };

  const resetFilters = () => {
    setFilters({ minPrice: "", maxPrice: "", minRating: "", amenities: [], starRating: [], sort: "-avgRating" });
  };

  const toggleAmenity = (val: string) => {
    setFilters((f) => ({
      ...f,
      amenities: f.amenities.includes(val) ? f.amenities.filter((a) => a !== val) : [...f.amenities, val],
    }));
  };

  const toggleStar = (val: number) => {
    const s = String(val);
    setFilters((f) => ({
      ...f,
      starRating: f.starRating.includes(s) ? f.starRating.filter((a) => a !== s) : [...f.starRating, s],
    }));
  };

  const city = searchParams.get("city");
  const activeFilterCount = [
    filters.minPrice, filters.maxPrice, filters.minRating,
    ...filters.amenities, ...filters.starRating,
  ].filter(Boolean).length;

  const FilterPanel = () => (
    <div className="space-y-6">
      {/* Price range */}
      <div>
        <h4 className="font-semibold text-gray-800 mb-3 text-sm">Price per Night (₹)</h4>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.minPrice}
            onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value }))}
            className="input py-2 text-sm"
          />
          <input
            type="number"
            placeholder="Max"
            value={filters.maxPrice}
            onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
            className="input py-2 text-sm"
          />
        </div>
      </div>

      {/* Star rating */}
      <div>
        <h4 className="font-semibold text-gray-800 mb-3 text-sm">Star Rating</h4>
        <div className="flex flex-wrap gap-2">
          {STAR_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => toggleStar(s)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                filters.starRating.includes(String(s))
                  ? "border-brand-500 bg-brand-50 text-brand-600"
                  : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              {"★".repeat(s)}
            </button>
          ))}
        </div>
      </div>

      {/* Guest rating */}
      <div>
        <h4 className="font-semibold text-gray-800 mb-3 text-sm">Guest Rating</h4>
        <div className="space-y-1.5">
          {[{ label: "Any rating", val: "" }, { label: "4.5+", val: "4.5" }, { label: "4.0+", val: "4" }, { label: "3.5+", val: "3.5" }].map((r) => (
            <label key={r.val} className="flex items-center gap-2 cursor-pointer group">
              <input
                type="radio"
                name="rating"
                value={r.val}
                checked={filters.minRating === r.val}
                onChange={() => setFilters((f) => ({ ...f, minRating: r.val }))}
                className="accent-brand-500"
              />
              <span className="text-sm text-gray-600 group-hover:text-gray-800">{r.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Amenities */}
      <div>
        <h4 className="font-semibold text-gray-800 mb-3 text-sm">Amenities</h4>
        <div className="space-y-2">
          {AMENITY_OPTIONS.map(({ value, label }) => (
            <label key={value} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={filters.amenities.includes(value)}
                onChange={() => toggleAmenity(value)}
                className="w-4 h-4 rounded border-gray-300 accent-brand-500"
              />
              <span className="text-sm text-gray-600 group-hover:text-gray-800">{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button onClick={resetFilters} className="btn-secondary flex-1 text-sm py-2">Reset</button>
        <button onClick={applyFilters} className="btn-primary flex-1 text-sm py-2">Apply</button>
      </div>
    </div>
  );

  return (
    <div className="container-page py-8 min-h-screen">
      {/* Search bar */}
      <div className="mb-6">
        <SearchBar
          compact
          initialValues={{
            city: searchParams.get("city") || "",
            checkIn: searchParams.get("checkIn") || "",
            checkOut: searchParams.get("checkOut") || "",
            adults: parseInt(searchParams.get("adults") || "2", 10) || 2,
          }}
        />
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">
            {city ? `Hotels in ${city}` : "All Hotels"}
          </h1>
          {!loading && (
            <p className="text-gray-500 text-sm mt-0.5">
              {pagination.total} propert{pagination.total !== 1 ? "ies" : "y"} found
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          {/* Sort */}
          <div className="flex items-center gap-2">
            <select
              value={filters.sort}
              onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}
              className="input py-2 pr-8 text-sm w-auto"
            >
              <option value="-avgRating">Top Rated</option>
              <option value="-createdAt">Newest</option>
              <option value="createdAt">Oldest</option>
            </select>
          </div>

          {/* Filter button (mobile) */}
          <button
            onClick={() => setFiltersOpen(true)}
            className="lg:hidden btn-secondary text-sm py-2 flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-brand-500 text-white text-xs flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="flex gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 flex-shrink-0">
          <div className="card p-5 sticky top-24">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display font-semibold text-gray-900">Filters</h3>
              {activeFilterCount > 0 && (
                <button onClick={resetFilters} className="text-xs text-brand-500 hover:text-brand-600 font-medium flex items-center gap-1">
                  <X className="w-3 h-3" /> Clear all
                </button>
              )}
            </div>
            <FilterPanel />
          </div>
        </aside>

        {/* Mobile filter drawer */}
        {filtersOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div className="fixed inset-0 bg-black/50" onClick={() => setFiltersOpen(false)} />
            <div className="ml-auto w-80 bg-white h-full overflow-y-auto p-6 animate-slide-up relative">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-lg font-semibold">Filters</h3>
                <button onClick={() => setFiltersOpen(false)} className="p-2 hover:bg-surface-100 rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <FilterPanel />
            </div>
          </div>
        )}

        {/* Grid */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 9 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : hotels.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No hotels found"
              description="Try adjusting your search filters or explore a different destination."
              action={<button onClick={resetFilters} className="btn-primary text-sm">Clear Filters</button>}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {hotels.map((hotel) => <HotelCard key={hotel.id} hotel={hotel} />)}
              </div>
              <Pagination
                page={pagination.page}
                pages={pagination.pages}
                onPageChange={(p) => fetchHotels(p)}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default HotelsPage;
