// src/routes/index.tsx
// Single source of truth for all app routes

import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import DashboardLayout from "../layouts/DashboardLayout";
import ProtectedRoute from "../components/common/ProtectedRoute";
import LoadingScreen from "../components/common/LoadingScreen";

// ─── Lazy-loaded pages ─────────────────────────────────────────────
const HomePage          = lazy(() => import("../pages/HomePage"));
const HotelsPage        = lazy(() => import("../pages/HotelsPage"));
const HotelDetailPage   = lazy(() => import("../pages/HotelDetailPage"));

// Auth — role-specific login pages
const CustomerLogin     = lazy(() => import("../pages/auth/CustomerLogin"));
const AdminLogin        = lazy(() => import("../pages/auth/AdminLogin"));
const OwnerLogin        = lazy(() => import("../pages/auth/OwnerLogin"));
const RegisterPage      = lazy(() => import("../pages/auth/RegisterPage"));

// Customer
const BookingPage       = lazy(() => import("../pages/BookingPage"));
const BookingConfirmPage= lazy(() => import("../pages/BookingConfirmPage"));
const MyBookingsPage    = lazy(() => import("../pages/MyBookingsPage"));
const BookingDetailPage = lazy(() => import("../pages/BookingDetailPage"));
const WishlistPage      = lazy(() => import("../pages/WishlistPage"));
const ProfilePage       = lazy(() => import("../pages/ProfilePage"));

// Owner
const OwnerDashboard    = lazy(() => import("../pages/owner/OwnerDashboard"));
const OwnerHotels       = lazy(() => import("../pages/owner/OwnerHotels"));
const HotelForm         = lazy(() => import("../pages/owner/HotelForm"));
const OwnerRooms        = lazy(() => import("../pages/owner/OwnerRooms"));
const OwnerBookings     = lazy(() => import("../pages/owner/OwnerBookings"));

// Admin
const AdminDashboard    = lazy(() => import("../pages/admin/AdminDashboard"));
const AdminUsers        = lazy(() => import("../pages/admin/AdminUsers"));
const AdminHotels       = lazy(() => import("../pages/admin/AdminHotels"));
const AdminBookings     = lazy(() => import("../pages/admin/AdminBookings"));

const Fallback = () => <LoadingScreen />;

const AppRoutes: React.FC = () => (
  <Suspense fallback={<Fallback />}>
    <Routes>
      {/* ── Public (main layout) ─────────────────────────────── */}
      <Route element={<MainLayout />}>
        <Route path="/"        element={<HomePage />} />
        <Route path="/hotels"  element={<HotelsPage />} />
        <Route path="/hotels/:id" element={<HotelDetailPage />} />

        {/* Role-specific login pages */}
        <Route path="/login"        element={<CustomerLogin />} />
        <Route path="/admin/login"  element={<AdminLogin />} />
        <Route path="/owner/login"  element={<OwnerLogin />} />
        <Route path="/register"     element={<RegisterPage />} />

        {/* Customer-only routes */}
        <Route element={<ProtectedRoute roles={["customer"]} />}>
          <Route path="/book/:hotelId/:roomId"     element={<BookingPage />} />
          <Route path="/booking-confirm/:bookingId" element={<BookingConfirmPage />} />
          <Route path="/my-bookings"               element={<MyBookingsPage />} />
          <Route path="/my-bookings/:id"           element={<BookingDetailPage />} />
          <Route path="/wishlist"                  element={<WishlistPage />} />
        </Route>

        {/* All authenticated users */}
        <Route element={<ProtectedRoute roles={["customer", "owner", "admin"]} />}>
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* ── Owner dashboard ───────────────────────────────────── */}
      <Route element={<ProtectedRoute roles={["owner"]} />}>
        <Route element={<DashboardLayout role="owner" />}>
          <Route path="/owner"                     element={<OwnerDashboard />} />
          <Route path="/owner/hotels"              element={<OwnerHotels />} />
          <Route path="/owner/hotels/new"          element={<HotelForm />} />
          <Route path="/owner/hotels/:id/edit"     element={<HotelForm />} />
          <Route path="/owner/hotels/:id/rooms"    element={<OwnerRooms />} />
          <Route path="/owner/bookings"            element={<OwnerBookings />} />
        </Route>
      </Route>

      {/* ── Admin dashboard ───────────────────────────────────── */}
      <Route element={<ProtectedRoute roles={["admin"]} />}>
        <Route element={<DashboardLayout role="admin" />}>
          <Route path="/admin"          element={<AdminDashboard />} />
          <Route path="/admin/users"    element={<AdminUsers />} />
          <Route path="/admin/hotels"   element={<AdminHotels />} />
          <Route path="/admin/bookings" element={<AdminBookings />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
);

export default AppRoutes;
