import { z, ZodSchema } from "zod";
import { Response, NextFunction } from "express";
import { AuthRequest } from "../types/index.js";

export const registerSchema = z.object({
  name:     z.string().min(2).max(50),
  email:    z.string().email(),
  password: z.string().min(6),
  role:     z.enum(["customer", "owner"]).optional(),
  phone:    z.string().optional(),
});

export const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

export const hotelSchema = z.object({
  name:          z.string().min(2).max(100),
  description:   z.string().min(10).max(2000),
  city:          z.string().min(1),
  state:         z.string().optional(),
  country:       z.string().min(1),
  address:       z.string().optional(),
  starRating:    z.number().min(1).max(5),
  amenities:     z.array(z.string()).optional(),
  tags:          z.array(z.string()).optional(),
  checkInTime:   z.string().optional(),
  checkOutTime:  z.string().optional(),
  cancellation:  z.string().optional(),
  petsAllowed:   z.boolean().optional(),
  smokingAllowed:z.boolean().optional(),
});

export const roomSchema = z.object({
  name:        z.string().min(2),
  type:        z.enum(["single","double","twin","suite","deluxe","penthouse","family"]),
  description: z.string().optional(),
  price:       z.number().min(0),
  adults:      z.number().min(1).optional(),
  children:    z.number().min(0).optional(),
  size:        z.number().optional(),
  amenities:   z.array(z.string()).optional(),
  totalRooms:  z.number().min(1),
});

export const bookingSchema = z.object({
  hotelId:  z.string(),
  roomId:   z.string(),
  checkIn:  z.string(),
  checkOut: z.string(),
  adults:   z.number().min(1),
  children: z.number().min(0).optional(),
  rooms:    z.number().min(1).optional(),
  guestDetails: z.object({
    name:  z.string(),
    email: z.string().email(),
    phone: z.string(),
  }),
  payment: z.object({
    method: z.enum(["credit_card","debit_card","upi","netbanking","wallet"]),
    razorpayPaymentId: z.string().optional(),
    razorpayOrderId:   z.string().optional(),
  }),
  specialRequests: z.string().max(500).optional(),
});

export const reviewSchema = z.object({
  rating:  z.number().min(1).max(5),
  comment: z.string().min(5).max(500),
});

export const validate =
  (schema: ZodSchema) =>
  async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      req.body = await schema.parseAsync(req.body);
      next();
    } catch (err) {
      if (err instanceof z.ZodError) {
        const errors = err.errors.map(e => ({ field: e.path.join("."), message: e.message }));
        res.status(400).json({ success: false, message: "Validation failed", errors });
        return;
      }
      next(err);
    }
  };
