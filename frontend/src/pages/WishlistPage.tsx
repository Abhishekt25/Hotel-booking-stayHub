// WishlistPage.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { HotelCard, PageSpinner, EmptyState } from "../components/ui/index";
import api from "../lib/axios";
import type { Hotel } from "../types";

export const WishlistPage = () => {
  const [wishlist, setWishlist] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/users/wishlist")
      .then(({ data }) => setWishlist(data.data.wishlist || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="container-page py-10"><PageSpinner /></div>;

  return (
    <div className="container-page py-10 page-enter">
      <h1 className="font-display text-3xl font-bold text-gray-900 mb-2">My Wishlist</h1>
      <p className="text-gray-500 mb-8">{wishlist.length} saved propert{wishlist.length !== 1 ? "ies" : "y"}</p>
      {wishlist.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save hotels you love by clicking the heart icon on any property."
          action={<Link to="/hotels" className="btn-primary text-sm">Explore Hotels</Link>}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {wishlist.map((hotel) => <HotelCard key={hotel.id} hotel={hotel} />)}
        </div>
      )}
    </div>
  );
};

export default WishlistPage;
