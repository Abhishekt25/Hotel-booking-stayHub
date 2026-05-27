import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Upload, X } from "lucide-react";
import { Spinner, PageSpinner } from "../../components/ui";
import api from "../../lib/axios";
import toast from "react-hot-toast";

/* ================= TYPES ================= */

type HotelFormType = {
  name: string;
  description: string;
  city: string;
  state: string;
  country: string;
  address: string;
  starRating: number;
  amenities: string[];
  tags: string;
  checkInTime: string;
  checkOutTime: string;
  cancellation: string;
  petsAllowed: boolean;
  smokingAllowed: boolean;
};

/* ================= DEFAULT ================= */

const defaultForm: HotelFormType = {
  name: "",
  description: "",
  city: "",
  state: "",
  country: "",
  address: "",
  starRating: 3,
  amenities: [],
  tags: "",
  checkInTime: "14:00",
  checkOutTime: "11:00",
  cancellation: "",
  petsAllowed: false,
  smokingAllowed: false,
};

/* ================= COMPONENT ================= */

const HotelForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState<HotelFormType>(defaultForm);
  const [images, setImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  /* ================= FETCH DATA ================= */

  useEffect(() => {
    if (isEdit) {
      api.get(`/hotels/${id}`)
        .then(({ data }) => {
          const h = data.data.hotel;

          setForm({
            name: h.name,
            description: h.description,
            city: h.city || "",
            state: h.state || "",
            country: h.country || "",
            address: h.address || "",
            starRating: h.starRating,
            amenities: h.amenities || [],
            tags: h.tags?.join(", ") || "",
            checkInTime: h.checkInTime || "14:00",
            checkOutTime: h.checkOutTime || "11:00",
            cancellation: h.cancellation || "",
            petsAllowed: h.petsAllowed || false,
            smokingAllowed: h.smokingAllowed || false,
          });

          setExistingImages(h.images || []);
        })
        .catch(() => navigate("/owner/hotels"))
        .finally(() => setLoading(false));
    }
  }, [id]);

  /* ================= IMAGE HANDLING ================= */

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setImages((prev) => [...prev, ...files]);

    files.forEach((file) => {
      const reader = new FileReader();

      reader.onload = (ev) => {
        if (ev.target?.result) {
          setPreviews((p) => [...p, ev.target!.result as string]);
        }
      };

      reader.readAsDataURL(file);
    });
  };

  const removeNewImage = (idx: number) => {
    setImages((p) => p.filter((_, i) => i !== idx));
    setPreviews((p) => p.filter((_, i) => i !== idx));
  };

  const removeExistingImage = (url: string) => {
    setExistingImages((p) => p.filter((i) => i !== url));
  };

  /* ================= AMENITIES ================= */

  const toggleAmenity = (val: string) => {
    setForm((f) => ({
      ...f,
      amenities: f.amenities.includes(val)
        ? f.amenities.filter((a) => a !== val)
        : [...f.amenities, val],
    }));
  };

  /* ================= SUBMIT ================= */

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const fd = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (key === "amenities") {
          fd.append(key, JSON.stringify(value));
        } else if (key === "tags") {
          fd.append(
            key,
            JSON.stringify(
              (value as string)
                .split(",")
                .map((t: string) => t.trim())
                .filter(Boolean)
            )
          );
        } else {
          fd.append(key, String(value));
        }
      });

      if (isEdit) {
        fd.append("existingImages", JSON.stringify(existingImages));
      }

      images.forEach((img) => fd.append("images", img));

      if (isEdit) {
        await api.put(`/hotels/${id}`, fd);
        toast.success("Hotel updated!");
      } else {
        await api.post("/hotels", fd);
        toast.success("Hotel created!");
      }

      navigate("/owner/hotels");

    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Error saving hotel");
    } finally {
      setSaving(false);
    }
  };

  /* ================= UI ================= */

  if (loading) return <PageSpinner />;

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-6">
        {isEdit ? "Edit Hotel" : "Add Hotel"}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">

        <input
          className="input"
          placeholder="Hotel Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />

        <input
          className="input"
          placeholder="City"
          value={form.city}
          onChange={(e) => setForm({ ...form, city: e.target.value })}
        />

        <input
          type="time"
          value={form.checkInTime}
          onChange={(e) => setForm({ ...form, checkInTime: e.target.value })}
        />

        <input
          type="time"
          value={form.checkOutTime}
          onChange={(e) => setForm({ ...form, checkOutTime: e.target.value })}
        />

        <label>
          Pets Allowed
          <input
            type="checkbox"
            checked={form.petsAllowed}
            onChange={(e) =>
              setForm({ ...form, petsAllowed: e.target.checked })
            }
          />
        </label>

        <label>
          Smoking Allowed
          <input
            type="checkbox"
            checked={form.smokingAllowed}
            onChange={(e) =>
              setForm({ ...form, smokingAllowed: e.target.checked })
            }
          />
        </label>

        <input type="file" multiple onChange={handleImageChange} />

        <button type="submit" className="btn-primary">
          {saving ? <Spinner /> : "Submit"}
        </button>

      </form>
    </div>
  );
};

export default HotelForm;