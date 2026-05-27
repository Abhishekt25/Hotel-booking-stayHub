import { useEffect, useState, useCallback } from "react";
import { Users, Search, ShieldCheck, ShieldOff } from "lucide-react";
import { StatusBadge, EmptyState, Pagination, Modal } from "../../components/ui/index";
import { format } from "date-fns";
import api from "../../lib/axios";
import toast from "react-hot-toast";

interface User {
  id: string;
  name: string;
  email: string;
  role: "customer" | "owner" | "admin";
  phone?: string;
  avatar?: string;
  createdAt: string;
  isActive: boolean;
}

interface PaginationState {
  page: number;
  pages: number;
  total?: number;
}

interface ConfirmModalData {
  user: User;
}

const AdminUsers = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, pages: 1 });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [confirmModal, setConfirmModal] = useState<ConfirmModalData | null>(null);
  const [processing, setProcessing] = useState(false);

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "15");
      if (search) params.set("search", search);
      if (roleFilter) params.set("role", roleFilter);
      const { data } = await api.get(`/admin/users?${params.toString()}`);
      setUsers(data.data || []);
      setPagination(data.pagination || { page, pages: 1 });
    } catch (error) {
      console.error(error);
    } finally { setLoading(false); }
  }, [search, roleFilter]);

  useEffect(() => {
    const timer = setTimeout(() => fetchUsers(1), 400);
    return () => clearTimeout(timer);
  }, [fetchUsers]);

  const handleToggleStatus = async () => {
    if (!confirmModal) return;
    const { user } = confirmModal;
    setProcessing(true);
    try {
      await api.patch(`/admin/users/${user.id}/status`, { isActive: !user.isActive });
      toast.success(`User ${user.isActive ? "deactivated" : "activated"}`);
      setConfirmModal(null);
      fetchUsers(pagination.page);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to update user");
    } finally { setProcessing(false); }
  };

  const roleBadge = (role: User["role"]) => {
    const map: Record<User["role"], string> = {
      admin: "badge-danger",
      owner: "badge-info",
      customer: "badge-success",
    };
    return <span className={`badge ${map[role] || "badge-neutral"} capitalize`}>{role}</span>;
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Users</h1>
          <p className="text-gray-400 text-sm">{pagination.total || 0} registered users</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email…"
            className="input pl-10 py-2"
          />
        </div>
        <div className="flex gap-2">
          {["", "customer", "owner", "admin"].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                roleFilter === r ? "bg-brand-500 text-white border-brand-500" : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              {r ? r.charAt(0).toUpperCase() + r.slice(1) : "All roles"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1,2,3,4,5].map(i => <div key={i} className="skeleton h-16 rounded-xl" />)}
        </div>
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" description="Try a different search or filter." />
      ) : (
        <>
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-surface-50">
                    {["User", "Role", "Phone", "Joined", "Status", "Actions"].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-surface-50 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                            {u.avatar ? (
                              <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-brand-700 text-xs font-bold">{u.name?.charAt(0)}</span>
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{u.name}</p>
                            <p className="text-xs text-gray-400">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">{roleBadge(u.role)}</td>
                      <td className="px-4 py-3.5 text-gray-500 whitespace-nowrap">{u.phone || "—"}</td>
                      <td className="px-4 py-3.5 text-gray-500 whitespace-nowrap">
                        {format(new Date(u.createdAt), "dd MMM yyyy")}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`badge ${u.isActive ? "badge-success" : "badge-danger"}`}>
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {u.role !== "admin" && (
                          <button
                            onClick={() => setConfirmModal({ user: u })}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              u.isActive
                                ? "text-red-500 hover:bg-red-50"
                                : "text-green-600 hover:bg-green-50"
                            }`}
                          >
                            {u.isActive ? (
                              <><ShieldOff className="w-3.5 h-3.5" /> Deactivate</>
                            ) : (
                              <><ShieldCheck className="w-3.5 h-3.5" /> Activate</>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={fetchUsers} />
        </>
      )}

      <Modal isOpen={!!confirmModal} onClose={() => setConfirmModal(null)} title="Confirm Action" size="sm">
        <p className="text-gray-600 mb-6">
          {confirmModal?.user?.isActive ? "Deactivate" : "Activate"} user{" "}
          <strong>{confirmModal?.user?.name}</strong>? They {confirmModal?.user?.isActive ? "will lose" : "will regain"} access to their account.
        </p>
        <div className="flex gap-3">
          <button onClick={() => setConfirmModal(null)} className="btn-secondary flex-1">Cancel</button>
          <button
            onClick={handleToggleStatus}
            disabled={processing}
            className={`flex-1 font-medium px-4 py-2.5 rounded-xl transition-all ${
              confirmModal?.user?.isActive ? "btn-danger" : "btn-primary"
            }`}
          >
            {processing ? "Processing…" : confirmModal?.user?.isActive ? "Deactivate" : "Activate"}
          </button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminUsers;
