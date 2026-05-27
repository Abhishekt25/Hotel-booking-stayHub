// ─── Enums matching Prisma schema ─────────────────────────────────
export type UserRole      = "customer" | "owner" | "admin";
export type HotelStatus   = "pending"  | "approved" | "rejected";
export type BookingStatus = "pending"  | "confirmed" | "cancelled" | "completed" | "no_show";
export type PaymentMethod = "credit_card" | "debit_card" | "upi" | "netbanking" | "wallet";
export type PaymentStatus = "pending" | "paid" | "refunded" | "failed";
export type RoomType      = "single"  | "double" | "twin" | "suite" | "deluxe" | "penthouse" | "family";
export type SortOption    = "-avgRating" | "avgRating" | "-createdAt" | "createdAt";

// ─── User ─────────────────────────────────────────────────────────
export interface User {
  id:        string;
  name:      string;
  email:     string;
  role:      UserRole;
  phone?:    string;
  avatar?:   string;
  wishlist?: string[];
  isActive:  boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Hotel (flattened location — no nested object) ─────────────────
export interface Hotel {
  id:          string;
  name:        string;
  description: string;
  ownerId:     string;
  owner:       { id: string; name: string; email: string; phone?: string };

  // Location — flat fields (PostgreSQL, not nested object)
  city:        string;
  state?:      string;
  country:     string;
  address?:    string;
  lat?:        number;
  lng?:        number;

  images:      string[];
  amenities:   string[];
  tags:        string[];
  starRating:  number;
  avgRating:   number;
  reviewCount: number;
  status:      HotelStatus;
  isActive:    boolean;

  // Policies — flat fields
  checkInTime:    string;
  checkOutTime:   string;
  cancellation:   string;
  petsAllowed:    boolean;
  smokingAllowed: boolean;

  // Virtual / computed
  startingFrom?: number;
  rooms?:        Room[];
  reviews?:      Review[];

  createdAt: string;
  updatedAt: string;
}

// ─── Room ─────────────────────────────────────────────────────────
export interface Room {
  id:          string;
  hotelId:     string;
  name:        string;
  type:        RoomType;
  description?: string;
  price:       number;
  adults:      number;      // was maxOccupancy.adults
  children:    number;      // was maxOccupancy.children
  size?:       number;
  images:      string[];
  amenities:   string[];
  totalRooms:  number;
  isActive:    boolean;
  availableRooms?: number;
  createdAt:   string;
  updatedAt:   string;
}

// ─── Review ───────────────────────────────────────────────────────
export interface Review {
  id:      string;
  userId:  string;
  hotelId: string;
  rating:  number;
  comment: string;
  user:    { id: string; name: string; avatar?: string };
  createdAt: string;
  updatedAt: string;
}

// ─── Booking ──────────────────────────────────────────────────────
export interface Booking {
  id:      string;
  userId:  string;
  hotelId: string;
  roomId:  string;

  checkIn:  string;
  checkOut: string;
  adults:   number;
  children: number;
  rooms:    number;

  totalPrice:    number;
  pricePerNight: number;
  nights:        number;
  taxes:         number;
  serviceFee:    number;
  discount:      number;

  status:          BookingStatus;
  paymentMethod:   PaymentMethod;
  paymentStatus:   PaymentStatus;
  transactionId?:  string;
  razorpayPaymentId?: string;
  paidAt?:         string;

  // Flat guest fields (was guestDetails object)
  guestName:   string;
  guestEmail:  string;
  guestPhone:  string;

  specialRequests?:    string;
  cancellationReason?: string;
  cancelledAt?:        string;
  confirmationCode:    string;

  // Populated relations
  user?:  { id: string; name: string; email: string; phone?: string };
  hotel?: { id: string; name: string; city: string; country: string; images: string[] };
  room?:  { id: string; name: string; type: RoomType; images: string[] };

  createdAt: string;
  updatedAt: string;
}

// ─── API response shapes ──────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success:  boolean;
  message:  string;
  data:     T;
}

export interface PaginatedApiResponse<T> {
  success:    boolean;
  data:       T[];
  pagination: Pagination;
}

export interface Pagination {
  total: number;
  page:  number;
  limit: number;
  pages: number;
}

// ─── Form / filter types ──────────────────────────────────────────
export interface SearchValues {
  city:     string;
  checkIn:  string;
  checkOut: string;
  adults:   number;
  children: number;
  rooms:    number;
}

export interface HotelFilters {
  minPrice:   string;
  maxPrice:   string;
  minRating:  string;
  amenities:  string[];
  starRating: string[];
  sort:       SortOption;
}

export interface RegisterFormData {
  name:     string;
  email:    string;
  password: string;
  role?:    UserRole;
  phone?:   string;
}

// ─── Auth store ───────────────────────────────────────────────────
export interface AuthState {
  user:           User | null;
  accessToken:    string | null;
  isLoading:      boolean;
  isInitialized:  boolean;
  setUser:        (user: User | null) => void;
  setToken:       (token: string | null) => void;
  initialize:     () => Promise<void>;
  login:          (email: string, password: string) => Promise<{ success: boolean; user?: User; message?: string }>;
  register:       (formData: RegisterFormData) => Promise<{ success: boolean; user?: User; message?: string }>;
  logout:         () => Promise<void>;
  updateUser:     (updates: Partial<User>) => void;
  isAuthenticated:() => boolean;
  isAdmin:        () => boolean;
  isOwner:        () => boolean;
  isCustomer:     () => boolean;
}

// ─── Dashboard ───────────────────────────────────────────────────
export interface DashboardStats {
  totalUsers:    number;
  totalHotels:   number;
  totalBookings: number;
  pendingHotels: number;
  monthRevenue:  number;
  revenueGrowth: number;
}

export interface ChartDataPoint {
  month:    string;
  revenue:  number;
  bookings: number;
}

export interface BookingByStatus {
  _id:   BookingStatus;
  count: number;
}

export interface AdminDashboardData {
  stats:            DashboardStats;
  recentBookings:   Booking[];
  bookingsByStatus: BookingByStatus[];
  chartData:        ChartDataPoint[];
  topHotels:        Pick<Hotel, "id" | "name" | "city" | "avgRating" | "reviewCount">[];
}
