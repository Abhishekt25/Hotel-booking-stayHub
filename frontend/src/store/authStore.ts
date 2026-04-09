import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "../lib/axios";
import toast from "react-hot-toast";
import { AuthState, User, RegisterFormData } from "../types";

const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isLoading: false,
      isInitialized: false,

      setUser: (user) => set({ user }),

      setToken: (token) => {
        set({ accessToken: token });
        if (token) localStorage.setItem("accessToken", token);
        else localStorage.removeItem("accessToken");
      },

      initialize: async () => {
        const token = localStorage.getItem("accessToken");
        if (!token) { set({ isInitialized: true }); return; }
        try {
          const { data } = await api.get<{ data: { user: User } }>("/auth/me");
          set({ user: data.data.user, accessToken: token, isInitialized: true });
        } catch {
          try {
            const { data } = await api.post<{ data: { accessToken: string } }>("/auth/refresh");
            const newToken = data.data.accessToken;
            localStorage.setItem("accessToken", newToken);
            const { data: meData } = await api.get<{ data: { user: User } }>("/auth/me");
            set({ user: meData.data.user, accessToken: newToken, isInitialized: true });
          } catch {
            localStorage.removeItem("accessToken");
            set({ user: null, accessToken: null, isInitialized: true });
          }
        }
      },

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post<{ data: { user: User; accessToken: string } }>(
            "/auth/login",
            { email, password }
          );
          const { user, accessToken } = data.data;
          set({ user, accessToken });
          localStorage.setItem("accessToken", accessToken);
          toast.success(`Welcome back, ${user.name.split(" ")[0]}! 👋`);
          return { success: true, user };
        } catch (error: unknown) {
          const msg =
            (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
            "Login failed";
          toast.error(msg);
          return { success: false, message: msg };
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (formData: RegisterFormData) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post<{ data: { user: User; accessToken: string } }>(
            "/auth/register",
            formData
          );
          const { user, accessToken } = data.data;
          set({ user, accessToken });
          localStorage.setItem("accessToken", accessToken);
          toast.success(`Account created! Welcome to StayHub, ${user.name.split(" ")[0]}! 🎉`);
          return { success: true, user };
        } catch (error: unknown) {
          const msg =
            (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
            "Registration failed";
          toast.error(msg);
          return { success: false, message: msg };
        } finally {
          set({ isLoading: false });
        }
      },

      logout: async () => {
        try { await api.post("/auth/logout"); } catch { /* silent */ }
        localStorage.removeItem("accessToken");
        set({ user: null, accessToken: null });
        toast.success("Logged out successfully");
      },

      updateUser: (updates) =>
        set((state) => ({ user: state.user ? { ...state.user, ...updates } : null })),

      isAuthenticated: () => !!get().user,
      isAdmin: () => get().user?.role === "admin",
      isOwner: () => get().user?.role === "owner",
      isCustomer: () => get().user?.role === "customer",
    }),
    {
      name: "stayhub-auth",
      partialize: (state) => ({ user: state.user, accessToken: state.accessToken }),
    }
  )
);

export default useAuthStore;
