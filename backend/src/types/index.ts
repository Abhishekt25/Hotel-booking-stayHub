import { Request } from "express";
import {
  User, Hotel, Room, Booking, Review, Wishlist,
  Role, HotelStatus, RoomType, BookingStatus,
  PaymentMethod, PaymentStatus,
} from "@prisma/client";

// Re-export Prisma types for convenience
export type {
  User, Hotel, Room, Booking, Review, Wishlist,
  Role, HotelStatus, RoomType, BookingStatus,
  PaymentMethod, PaymentStatus,
};

// ─── Extended types with relations ───────────────────────────────
export type HotelWithOwner = Hotel & {
  owner: Pick<User, "id" | "name" | "email" | "phone">;
};

export type HotelWithRelations = Hotel & {
  owner: Pick<User, "id" | "name" | "email" | "phone">;
  rooms: Room[];
  reviews: (Review & { user: Pick<User, "id" | "name" | "avatar"> })[];
  _count?: { reviews: number; bookings: number };
};

export type RoomWithAvailability = Room & {
  availableRooms?: number;
};

export type BookingWithRelations = Booking & {
  user: Pick<User, "id" | "name" | "email" | "phone">;
  hotel: Pick<Hotel, "id" | "name" | "city" | "country" | "images">;
  room: Pick<Room, "id" | "name" | "type" | "images">;
};

// ─── JWT payloads ─────────────────────────────────────────────────
export interface JwtAccessPayload {
  id: string;
  role: Role;
}

export interface JwtRefreshPayload {
  id: string;
}

// ─── Extended Express Request ─────────────────────────────────────
export interface AuthRequest extends Request {
  user?: User;
  uploadFolder?: string;
}

// ─── Response helpers ─────────────────────────────────────────────
export interface ApiSuccess<T = unknown> {
  success: true;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

// ─── Query filter types ───────────────────────────────────────────
export interface HotelFiltersQuery {
  city?: string;
  country?: string;
  checkIn?: string;
  checkOut?: string;
  adults?: string;
  rooms?: string;
  minPrice?: string;
  maxPrice?: string;
  minRating?: string;
  amenities?: string;
  starRating?: string;
  sort?: string;
  page?: string;
  limit?: string;
}
