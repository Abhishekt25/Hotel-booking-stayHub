import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Plus, Pencil, Trash2, X, Upload } from "lucide-react";
import { Modal, PageSpinner, EmptyState } from "../../components/ui/index";
import api from "../../lib/axios";
import toast from "react-hot-toast";

const ROOM_TYPES = ["single", "double", "twin", "suite", "deluxe", "penthouse", "family"];
const ROOM_AMENITIES = ["king_bed","queen_bed","twin_beds","balcony","ocean_view","city_view","jacuzzi","minibar","safe","tv","work_desk","coffee_maker","bathtub"];

const defaultRoom = {
  name: "", type: "double", description: "", price: "", totalRooms: 1,
  adults: 2, children: 0, size: "", amenities: [],
};

const OwnerRooms = () => {
  const { id: hotelId } = useParams();
  const [rooms, setRooms] = useState([]);
  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editRoom, setEditRoom] = useState(null);
  const [form, setForm] = useState(defaultRoom);
  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [saving, setSaving] = useState(false);

  const fetchRooms = async () => {
    try {
      const [r, h] = await Promise.all([
        api.get(`/rooms/hotel/${hotelId}`),
        api.get(`/hotels/${hotelId}`),
      ]);
      setRooms(r.data.data.rooms || []);
      setHotel(h.data.data.hotel);
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { fetchRooms(); }, [hotelId]);

  const openAdd = () => {
    setEditRoom(null);
    setForm(defaultRoom);
    setImages([]); setPreviews([]);
    setModalOpen(true);
  };

  const openEdit = (room) => {
    setEditRoom(room);
    setForm({
      name: room.name, type: room.type, description: room.description || "",
      price: room.price, totalRooms: room.totalRooms,
      adults: room.adults || 2, children: room.children || 0,
      size: room.size || "", amenities: room.amenities || [],
    });
    setImages([]); setPreviews([]);
    setModalOpen(true);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    setImages((p) => [...p, ...files]);
    files.forEach((f) => {
      const reader = new FileReader();
      reader.onload = (ev) => setPreviews((p) => [...p, ev.target.result]);
      reader.readAsDataURL(f);
    });
  };

  const toggleAmenity = (a) => {
    setForm((f) => ({
      ...f,
      amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === "amenities") fd.append(k, JSON.stringify(v));
        else fd.append(k, v);
      });
      images.forEach((img) => fd.append("images", img));
      const headers = { "Content-Type": "multipart/form-data" };

      if (editRoom) {
        await api.put(`/rooms/${editRoom.id}`, fd, { headers });
        toast.success("Room updated");
      } else {
        await api.post(`/rooms/hotel/${hotelId}`, fd, { headers });
        toast.success("Room added");
      }
      setModalOpen(false);
      fetchRooms();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save room");
    } finally { setSaving(false); }
  };

  const handleDelete = async (roomId) => {
    if (!window.confirm("Delete this room?")) return;
    try {
      await api.delete(`/rooms/${roomId}`);
      toast.success("Room deleted");
      fetchRooms();
    } catch { toast.error("Failed to delete room"); }
  };

  if (loading) return <PageSpinner />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Rooms</h1>
          <p className="text-gray-400 text-sm">{hotel?.name}</p>
        </div>
        <button onClick={openAdd} className="btn-primary text-sm flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Add Room
        </button>
      </div>

      {rooms.length === 0 ? (
        <EmptyState title="No rooms yet" description="Add rooms to start accepting bookings." action={<button onClick={openAdd} className="btn-primary text-sm">Add Room</button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {rooms.map((room) => (
            <div key={room.id} className="card p-5">
              {room.images?.[0] && (
                <div className="h-36 rounded-xl overflow-hidden bg-surface-200 mb-4">
                  <img src={room.images[0]} alt="" className="w-full h-full object-cover" onError={(e) => e.target.style.display="none"} />
                </div>
              )}
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-gray-900">{room.name}</h3>
                  <p className="text-xs text-gray-400 capitalize">{room.type}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">₹{room.price?.toLocaleString("en-IN")}</p>
                  <p className="text-xs text-gray-400">/night</p>
                </div>
              </div>
              <div className="text-xs text-gray-500 mb-4 flex gap-3">
                <span>👥 {room.adults} adults</span>
                <span>🛏 {room.totalRooms} rooms total</span>
                {room.size && <span>📐 {room.size} sq ft</span>}
              </div>
              <div className="flex gap-2">
                <button onClick={() => openEdit(room)} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1 flex-1 justify-center">
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button onClick={() => handleDelete(room.id)} className="btn-ghost text-xs p-1.5 text-red-400">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editRoom ? "Edit Room" : "Add Room"} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="input-label">Room Name *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" placeholder="e.g. Deluxe King Room" required />
            </div>
            <div>
              <label className="input-label">Type *</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="input capitalize">
                {ROOM_TYPES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Price per Night (₹) *</label>
              <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input" placeholder="5000" min="0" required />
            </div>
            <div>
              <label className="input-label">Total Rooms *</label>
              <input type="number" value={form.totalRooms} onChange={(e) => setForm({ ...form, totalRooms: e.target.value })} className="input" min="1" required />
            </div>
            <div>
              <label className="input-label">Size (sq ft)</label>
              <input type="number" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} className="input" placeholder="350" />
            </div>
            <div>
              <label className="input-label">Max Adults</label>
              <input type="number" value={form.adults} onChange={(e) => setForm({ ...form, adults: parseInt(e.target.value) })} className="input" min="1" />
            </div>
            <div>
              <label className="input-label">Max Children</label>
              <input type="number" value={form.children} onChange={(e) => setForm({ ...form, children: parseInt(e.target.value) })} className="input" min="0" />
            </div>
            <div className="col-span-2">
              <label className="input-label">Description</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input h-20 resize-none" />
            </div>
          </div>

          <div>
            <label className="input-label mb-2">Room Amenities</label>
            <div className="flex flex-wrap gap-1.5">
              {ROOM_AMENITIES.map((a) => (
                <button key={a} type="button" onClick={() => toggleAmenity(a)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${form.amenities.includes(a) ? "bg-brand-500 text-white border-brand-500" : "border-gray-200 text-gray-600"}`}>
                  {a.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          {previews.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {previews.map((src, i) => (
                <div key={i} className="relative">
                  <img src={src} alt="" className="w-16 h-16 object-cover rounded-lg" />
                  <button type="button" onClick={() => { setImages(p => p.filter((_,j)=>j!==i)); setPreviews(p=>p.filter((_,j)=>j!==i)); }}
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center"><X className="w-2.5 h-2.5" /></button>
                </div>
              ))}
            </div>
          )}
          <label className="flex items-center gap-2 p-3 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-brand-400 transition-colors">
            <Upload className="w-4 h-4 text-gray-300" />
            <span className="text-sm text-gray-400">Upload room photos</span>
            <input type="file" className="hidden" accept="image/*" multiple onChange={handleImageChange} />
          </label>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? "Saving…" : editRoom ? "Update Room" : "Add Room"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default OwnerRooms;
