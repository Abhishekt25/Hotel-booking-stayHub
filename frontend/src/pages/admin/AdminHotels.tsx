import { useEffect, useState, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Building2, Check, X, Eye, Search } from "lucide-react";
import { StatusBadge, EmptyState, Pagination, Modal } from "../../components/ui/index";
import { format } from "date-fns";
import api from "../../lib/axios";
import toast from "react-hot-toast";

interface HotelOwner {
  id: string;
  name: string;
  email?: string;
}

interface Hotel {
  id: string;
  name: string;
  city: string;
  country: string;
  status: "pending" | "approved" | "rejected";
  images?: string[];
  starRating?: number;
  createdAt: string;
  owner?: HotelOwner;
}

interface PaginationState {
  page: number;
  pages: number;
  total?: number;
}

interface ApprovalModalData extends Hotel {
  action: "approved" | "rejected";
}

const AdminHotels = () => {
  const [sp] = useSearchParams();
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, pages: 1 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(sp.get("status") || "");
  const [approvalModal, setApprovalModal] = useState<ApprovalModalData | null>(null);
  const [processing, setProcessing] = useState(false);

  const fetchHotels = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "12");
      if (search) params.set("search", search);
      if (statusFilter) params.set("status", statusFilter);
      const { data } = await api.get(`/admin/hotels?${params.toString()}`);
      setHotels(data.data || []);
      setPagination(data.pagination || { page, pages: 1 });
    } catch (error) {
      console.error(error);
    } finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(() => fetchHotels(1), 400);
    return () => clearTimeout(t);
  }, [fetchHotels]);

  const handleApproval = async (status: "approved" | "rejected") => {
    if (!approvalModal) return;
    setProcessing(true);
    try {
      await api.patch(`/admin/hotels/${approvalModal.id}/status`, { status });
      toast.success(`Hotel ${status} successfully`);
      setApprovalModal(null);
      fetchHotels(pagination.page);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Action failed");
    } finally { setProcessing(false); }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Hotels</h1>
          <p className="text-gray-400 text-sm">{pagination.total || 0} total properties</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hotel name…"
            className="input pl-10 py-2"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {["", "pending", "approved", "rejected"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                statusFilter === s ? "bg-brand-500 text-white border-brand-500" : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              {s ? s.charAt(0).toUpperCase() + s.slice(1) : "All"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <div key={i} className="skeleton h-60 rounded-2xl" />)}
        </div>
      ) : hotels.length === 0 ? (
        <EmptyState icon={Building2} title="No hotels found" description="Try adjusting your search or filter." />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {hotels.map((h) => (
              <div key={h.id} className="card overflow-hidden">
                <div className="relative h-44 bg-surface-200 overflow-hidden">
                  <img
                    src={h.images?.[0] || "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400"}
                    alt={h.name}
                    className="w-full h-full object-cover"
                    onError={({ currentTarget }) => { currentTarget.src = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400"; }}
                  />
                  <div className="absolute top-3 left-3"><StatusBadge status={h.status} /></div>
                  <div className="absolute top-3 right-3">
                    <span className="badge bg-white/90 text-amber-600 text-xs font-medium">{"★".repeat(h.starRating ?? 0)}</span>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-display font-semibold text-gray-900 truncate mb-0.5">{h.name}</h3>
                  <p className="text-sm text-gray-400 mb-1">{h.city}, {h.country}</p>
                  <p className="text-xs text-gray-400 mb-3">
                    Owner: <span className="text-gray-600 font-medium">{h.owner?.name}</span> · Listed {format(new Date(h.createdAt), "dd MMM yyyy")}
                  </p>
                  <div className="flex gap-2">
                    <Link to={`/hotels/${h.id}`} target="_blank" className="btn-ghost p-2 text-gray-400 hover:text-gray-600" title="View public page">
                      <Eye className="w-4 h-4" />
                    </Link>
                    {h.status === "pending" && (
                      <>
                        <button
                          onClick={() => setApprovalModal({ ...h, action: "approved" })}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl text-xs font-medium transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => setApprovalModal({ ...h, action: "rejected" })}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-medium transition-colors"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}
                    {h.status === "approved" && (
                      <button
                        onClick={() => setApprovalModal({ ...h, action: "rejected" })}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-medium transition-colors"
                      >
                        <X className="w-3.5 h-3.5" /> Revoke
                      </button>
                    )}
                    {h.status === "rejected" && (
                      <button
                        onClick={() => setApprovalModal({ ...h, action: "approved" })}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl text-xs font-medium transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={fetchHotels} />
        </>
      )}

      <Modal isOpen={!!approvalModal} onClose={() => setApprovalModal(null)} title="Confirm Hotel Action" size="sm">
        <p className="text-gray-600 mb-2">
          {approvalModal?.action === "approved"
            ? `Approve "${approvalModal?.name}"? It will be publicly listed on the platform.`
            : `Reject "${approvalModal?.name}"? It will be removed from public listings.`
          }
        </p>
        <p className="text-xs text-gray-400 mb-6">Owner: {approvalModal?.owner?.name} ({approvalModal?.owner?.email})</p>
        <div className="flex gap-3">
          <button onClick={() => setApprovalModal(null)} className="btn-secondary flex-1">Cancel</button>
          <button
            onClick={() => approvalModal && handleApproval(approvalModal.action)}
            disabled={processing}
            className={`flex-1 font-medium px-4 py-2.5 rounded-xl transition-all ${
              approvalModal?.action === "approved" ? "btn-primary" : "btn-danger"
            }`}
          >
            {processing ? "Processing…" : approvalModal?.action === "approved" ? "Approve" : "Reject"}
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminHotels;
