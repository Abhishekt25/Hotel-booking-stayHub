import { useState, FormEvent, ChangeEvent } from "react";
import { User, Mail, Phone, Lock, Save } from "lucide-react";
import useAuthStore from "../store/authStore";
import api from "../lib/axios";
import toast from "react-hot-toast";

type ProfileForm = {
  name: string;
  phone: string;
};

type PasswordForm = {
  currentPassword: string;
  newPassword: string;
  confirm: string;
};

const ProfilePage = () => {
  const { user, updateUser } = useAuthStore();
  const [form, setForm] = useState<ProfileForm>({ name: user?.name || "", phone: user?.phone || "" });
  const [pwForm, setPwForm] = useState<PasswordForm>({ currentPassword: "", newPassword: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const handleProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/auth/profile", form);
      updateUser(data.data.user);
      toast.success("Profile updated");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Update failed");
    } finally { setSaving(false); }
  };

  const handlePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) { toast.error("Passwords don't match"); return; }
    if (pwForm.newPassword.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    setSavingPw(true);
    try {
      await api.put("/auth/change-password", { currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast.success("Password changed successfully");
      setPwForm({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to change password");
    } finally { setSavingPw(false); }
  };

  return (
    <div className="container-page py-10 max-w-2xl mx-auto page-enter">
      <h1 className="font-display text-3xl font-bold text-gray-900 mb-8">Account Settings</h1>

      {/* Avatar */}
      <div className="card p-6 mb-5 flex items-center gap-5">
        <div className="w-20 h-20 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
          {user?.avatar ? (
            <img src={user.avatar} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="font-display text-3xl font-bold text-brand-600">{user?.name?.charAt(0)}</span>
          )}
        </div>
        <div>
          <h2 className="font-display font-semibold text-xl text-gray-900">{user?.name}</h2>
          <p className="text-gray-500 text-sm">{user?.email}</p>
          <span className="badge badge-info mt-1.5 capitalize">{user?.role}</span>
        </div>
      </div>

      {/* Profile form */}
      <div className="card p-6 mb-5">
        <h3 className="font-display font-semibold text-gray-900 mb-5">Personal Information</h3>
        <form onSubmit={handleProfile} className="space-y-4">
          <div>
            <label className="input-label">Full Name</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input pl-10" />
            </div>
          </div>
          <div>
            <label className="input-label">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input value={user?.email} disabled className="input pl-10 bg-surface-100 cursor-not-allowed" />
            </div>
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
          </div>
          <div>
            <label className="input-label">Phone Number</label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input pl-10" placeholder="+91 98765 43210" />
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save Changes"}
          </button>
        </form>
      </div>

      {/* Password form */}
      <div className="card p-6">
        <h3 className="font-display font-semibold text-gray-900 mb-5">Change Password</h3>
        <form onSubmit={handlePassword} className="space-y-4">
          {(
            [
              { label: "Current Password", key: "currentPassword" as const },
              { label: "New Password", key: "newPassword" as const },
              { label: "Confirm New Password", key: "confirm" as const },
            ] as const
          ).map(({ label, key }) => (
            <div key={key}>
              <label className="input-label">{label}</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  value={pwForm[key]}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setPwForm({ ...pwForm, [key]: e.target.value })}
                  className="input pl-10"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>
          ))}
          <button type="submit" disabled={savingPw} className="btn-primary flex items-center gap-2">
            <Lock className="w-4 h-4" /> {savingPw ? "Updating…" : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
