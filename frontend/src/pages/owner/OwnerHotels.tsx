import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, BedDouble, Eye, Building2 } from "lucide-react";
import { StatusBadge, EmptyState, Modal, PageSpinner } from "../../components/ui/index";
import api from "../../lib/axios";
import toast from "react-hot-toast";

interface HotelLocation {
  city?: string;
  country?: string;
}

interface Hotel {
  id: string;
  name: string;
  status: string;
  images?: string[];
  location?: HotelLocation;
  starRating?: number;
  avgRating?: number;
  reviewCount?: number;
}

const OwnerHotels = () => {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState<Hotel | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetch = () => {
    api.get("/hotels/my-hotels")
      .then(({ data }) => setHotels(data.data.hotels || []))
      .catch(() => toast.error("Failed to load hotels"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const handleDelete = async () => {
    if (!deleteModal) return;
    setDeleting(true);
    try {
      await api.delete(`/hotels/${deleteModal.id}`);
      toast.success("Hotel deleted");
      setDeleteModal(null);
      fetch();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Delete failed");
    } finally { setDeleting(false); }
  };

  if (loading) return <PageSpinner />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">My Hotels</h1>
          <p className="text-gray-400 text-sm">{hotels.length} propert{hotels.length !== 1 ? "ies" : "y"}</p>
        </div>
        <Link to="/owner/hotels/new" className="btn-primary text-sm flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Add Hotel
        </Link>
      </div>

      {hotels.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No hotels yet"
          description="Add your first hotel to start receiving bookings."
          action={<Link to="/owner/hotels/new" className="btn-primary text-sm">Add Hotel</Link>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {hotels.map((h) => (
            <div key={h.id} className="card overflow-hidden">
              <div className="relative h-44 bg-surface-200 overflow-hidden">
                <img src={h.images?.[0]} alt={h.name} className="w-full h-full object-cover" onError={({ currentTarget }) => { currentTarget.style.display = "none"; }} />
                <div className="absolute top-3 right-3"><StatusBadge status={h.status} /></div>
              </div>
              <div className="p-4">
                <h3 className="font-display font-semibold text-gray-900 mb-0.5 truncate">{h.name}</h3>
                <p className="text-sm text-gray-400 mb-3">{h.location?.city}, {h.location?.country}</p>
                <div className="flex items-center gap-2 text-xs text-gray-500 mb-4">
                  <span>{"★".repeat(h.starRating ?? 0)}</span>
                  <span>·</span>
                  <span>{h.avgRating?.toFixed(1) || "No"} rating</span>
                  <span>·</span>
                  <span>{h.reviewCount || 0} reviews</span>
                </div>
                <div className="flex gap-2">
                  <Link to={`/hotels/${h.id}`} className="btn-ghost text-xs p-1.5" title="View"><Eye className="w-4 h-4" /></Link>
                  <Link to={`/owner/hotels/${h.id}/edit`} className="btn-ghost text-xs p-1.5 text-blue-500" title="Edit"><Pencil className="w-4 h-4" /></Link>
                  <Link to={`/owner/hotels/${h.id}/rooms`} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1 flex-1 justify-center">
                    <BedDouble className="w-3.5 h-3.5" /> Manage Rooms
                  </Link>
                  <button onClick={() => setDeleteModal(h)} className="btn-ghost text-xs p-1.5 text-red-400 hover:text-red-500" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={!!deleteModal} onClose={() => setDeleteModal(null)} title="Delete Hotel" size="sm">
        <p className="text-gray-600 mb-6">Delete <strong>{deleteModal?.name}</strong>? All rooms will also be deleted. This cannot be undone.</p>
        <div className="flex gap-3">
          <button onClick={() => setDeleteModal(null)} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleDelete} disabled={deleting} className="btn-danger flex-1">{deleting ? "Deleting…" : "Delete"}</button>
        </div>
      </Modal>
    </div>
  );
};

export default OwnerHotels;
