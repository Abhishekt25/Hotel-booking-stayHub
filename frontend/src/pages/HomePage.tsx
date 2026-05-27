import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star, Shield, Headphones, Tag, ArrowRight, MapPin } from "lucide-react";
import SearchBar from "../components/SearchBar";
import { HotelCard, SkeletonCard } from "../components/ui/index";
import api from "../lib/axios";
import { Hotel } from "../types";

const DESTINATIONS = [
  { city: "Goa", image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=400", hotels: "120+ Hotels" },
  { city: "Jaipur", image: "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?w=400", hotels: "85+ Hotels" },
  { city: "Mumbai", image: "https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=400", hotels: "200+ Hotels" },
  { city: "Manali", image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=400", hotels: "60+ Hotels" },
  { city: "Delhi", image: "https://images.unsplash.com/photo-1587474260584-136574528ed5?w=400", hotels: "250+ Hotels" },
  { city: "Kerala", image: "https://images.unsplash.com/photo-1602002418082-a4443e081dd1?w=400", hotels: "95+ Hotels" },
];

const TRUST_ITEMS = [
  { icon: Shield, title: "Verified Properties", desc: "Every hotel is reviewed and verified before listing." },
  { icon: Tag, title: "Best Price Guarantee", desc: "Find a lower price? We'll match it, no questions asked." },
  { icon: Headphones, title: "24/7 Support", desc: "Our travel experts are available round-the-clock." },
];

const HomePage = () => {
  const [featured, setFeatured] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const { data } = await api.get("/hotels?sort=-avgRating&limit=6");
        setFeatured(data.data || []);
      } catch {}
      finally { setLoading(false); }
    };
    fetchFeatured();
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative bg-mesh min-h-[580px] flex items-center overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-brand-500/10 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-navy-500/20 blur-3xl" />
        </div>

        <div className="container-page relative z-10 py-20">
          <div className="max-w-3xl mx-auto text-center mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-white/80 text-sm mb-6 border border-white/20">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              Rated #1 Hotel Booking Platform in India
            </div>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-white leading-tight mb-5">
              Discover Your{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-300 to-brand-500">
                Perfect Stay
              </span>
            </h1>
            <p className="text-gray-300 text-lg md:text-xl leading-relaxed">
              From luxury beachfront resorts to intimate heritage retreats — find and book extraordinary hotels across India.
            </p>
          </div>

          {/* Search bar */}
          <div className="max-w-4xl mx-auto">
            <SearchBar />
          </div>

          {/* Quick links */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            <span className="text-gray-400 text-sm">Popular:</span>
            {["Goa", "Jaipur", "Mumbai", "Manali"].map((city) => (
              <Link
                key={city}
                to={`/hotels?city=${city}`}
                className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white text-sm transition-all border border-white/10 hover:border-white/20"
              >
                {city}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="bg-brand-500 py-5">
        <div className="container-page">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-white text-center">
            {[
              { value: "10,000+", label: "Hotels" },
              { value: "2M+", label: "Happy Guests" },
              { value: "500+", label: "Cities" },
              { value: "4.8★", label: "Average Rating" },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-2xl font-bold font-display">{s.value}</p>
                <p className="text-brand-100 text-sm">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Destinations */}
      <section className="container-page py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="text-brand-500 font-semibold text-sm mb-1">Explore India</p>
            <h2 className="font-display text-3xl font-bold text-gray-900">Popular Destinations</h2>
          </div>
          <Link to="/hotels" className="hidden sm:flex items-center gap-1.5 text-brand-500 font-medium text-sm hover:gap-2.5 transition-all">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {DESTINATIONS.map((d) => (
            <Link
              key={d.city}
              to={`/hotels?city=${d.city}`}
              className="group relative rounded-2xl overflow-hidden aspect-[3/4] block"
            >
              <img
                src={d.image}
                alt={d.city}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 p-3">
                <p className="text-white font-display font-semibold text-lg leading-tight">{d.city}</p>
                <p className="text-white/70 text-xs">{d.hotels}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Hotels */}
      <section className="bg-surface-50 py-16">
        <div className="container-page">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-brand-500 font-semibold text-sm mb-1">Handpicked for you</p>
              <h2 className="font-display text-3xl font-bold text-gray-900">Top Rated Hotels</h2>
            </div>
            <Link to="/hotels?sort=-avgRating" className="hidden sm:flex items-center gap-1.5 text-brand-500 font-medium text-sm hover:gap-2.5 transition-all">
              See all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading
              ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
              : featured.map((hotel) => <HotelCard key={hotel.id} hotel={hotel} />)
            }
          </div>
        </div>
      </section>

      {/* Trust signals */}
      <section className="container-page py-16">
        <div className="text-center mb-10">
          <h2 className="font-display text-3xl font-bold text-gray-900 mb-3">Why Choose StayHub?</h2>
          <p className="text-gray-500 max-w-xl mx-auto">We make hotel booking simple, transparent, and trustworthy.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {TRUST_ITEMS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="text-center group">
              <div className="w-16 h-16 rounded-2xl bg-brand-50 group-hover:bg-brand-100 flex items-center justify-center mx-auto mb-5 transition-colors">
                <Icon className="w-8 h-8 text-brand-500" />
              </div>
              <h3 className="font-display text-xl font-semibold text-gray-900 mb-2">{title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="container-page pb-16">
        <div className="bg-mesh rounded-3xl p-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-brand-500/20 blur-3xl" />
          </div>
          <div className="relative z-10">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
              List Your Property on StayHub
            </h2>
            <p className="text-gray-300 mb-8 max-w-xl mx-auto">
              Join thousands of property owners earning more with StayHub. Free to list, no upfront costs.
            </p>
            <Link to="/register" className="inline-flex items-center gap-2 bg-brand-500 hover:bg-brand-600 text-white font-semibold px-8 py-3.5 rounded-xl transition-colors shadow-glow">
              Become a Host <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
