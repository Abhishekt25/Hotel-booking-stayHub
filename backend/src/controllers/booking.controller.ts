import { Response } from "express";
import prisma from "../config/prisma.js";
import { sendSuccess, sendError, sendPaginated } from "../utils/response.utils.js";
import { AuthRequest } from "../types/index.js";
import { PaymentMethod } from "@prisma/client";

const TAX_RATE         = 0.12;
const SERVICE_FEE_RATE = 0.05;

const genCode = (): string =>
  "SH" + Date.now().toString(36).toUpperCase() +
  Math.random().toString(36).substring(2, 5).toUpperCase();

const isRoomAvailable = async (
  roomId: string, checkIn: Date, checkOut: Date, roomsNeeded: number, totalRooms: number
): Promise<boolean> => {
  const booked = await prisma.booking.count({
    where: {
      roomId,
      status: { notIn: ["cancelled"] },
      AND: [
        { checkIn:  { lt: checkOut } },
        { checkOut: { gt: checkIn  } },
      ],
    },
  });
  return totalRooms - booked >= roomsNeeded;
};

const bookingSelect = {
  id: true, confirmationCode: true, status: true, checkIn: true, checkOut: true,
  adults: true, children: true, rooms: true,
  totalPrice: true, pricePerNight: true, nights: true, taxes: true, serviceFee: true, discount: true,
  paymentMethod: true, paymentStatus: true, transactionId: true, razorpayPaymentId: true, paidAt: true,
  guestName: true, guestEmail: true, guestPhone: true, specialRequests: true,
  cancellationReason: true, cancelledAt: true, createdAt: true,
  user:  { select: { id: true, name: true, email: true, phone: true } },
  hotel: { select: { id: true, name: true, city: true, country: true, images: true } },
  room:  { select: { id: true, name: true, type: true, images: true } },
};

export const createBooking = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      hotelId, roomId, checkIn, checkOut,
      adults, children = 0, rooms = 1,
      guestDetails, payment, specialRequests,
    } = req.body as {
      hotelId: string; roomId: string; checkIn: string; checkOut: string;
      adults: number; children?: number; rooms?: number;
      guestDetails: { name: string; email: string; phone: string };
      payment: { method: PaymentMethod; razorpayPaymentId?: string; razorpayOrderId?: string };
      specialRequests?: string;
    };

    const checkInDate  = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    if (checkInDate >= checkOutDate) { sendError(res, 400, "Check-out must be after check-in"); return; }
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    if (checkInDate < todayStart)   { sendError(res, 400, "Check-in date cannot be in the past"); return; }

    const [hotel, room] = await Promise.all([
      prisma.hotel.findUnique({ where: { id: hotelId } }),
      prisma.room.findUnique({  where: { id: roomId  } }),
    ]);

    if (!hotel || hotel.status !== "approved") { sendError(res, 404, "Hotel not found"); return; }
    if (!room  || room.hotelId !== hotelId)    { sendError(res, 404, "Room not found");  return; }

    const available = await isRoomAvailable(roomId, checkInDate, checkOutDate, rooms, room.totalRooms);
    if (!available) { sendError(res, 400, "Room not available for selected dates"); return; }

    const nights     = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / 86400000);
    const base       = room.price * nights * rooms;
    const taxes      = Math.round(base * TAX_RATE       * 100) / 100;
    const serviceFee = Math.round(base * SERVICE_FEE_RATE * 100) / 100;
    const totalPrice = Math.round((base + taxes + serviceFee) * 100) / 100;

    const booking = await prisma.booking.create({
      data: {
        userId:    req.user!.id,
        hotelId,
        roomId,
        checkIn:  checkInDate,
        checkOut: checkOutDate,
        adults,
        children,
        rooms,
        totalPrice,
        pricePerNight:    room.price,
        nights,
        taxes,
        serviceFee,
        discount: 0,
        status:          "confirmed",
        paymentMethod:    payment.method,
        paymentStatus:    "paid",
        transactionId:    payment.razorpayPaymentId || `TXN${Date.now()}${Math.random().toString(36).substring(2,7).toUpperCase()}`,
        razorpayOrderId:   payment.razorpayOrderId,
        razorpayPaymentId: payment.razorpayPaymentId,
        paidAt:           new Date(),
        guestName:   guestDetails.name,
        guestEmail:  guestDetails.email,
        guestPhone:  guestDetails.phone,
        specialRequests,
        confirmationCode: genCode(),
      },
      select: bookingSelect,
    });

    sendSuccess(res, 201, "Booking confirmed!", { booking });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const getUserBookings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, page = "1", limit = "10" } = req.query as Record<string, string>;
    const where = { userId: req.user!.id, ...(status && { status: status as never }) };
    const skip  = (parseInt(page) - 1) * parseInt(limit);

    const [bookings, total] = await prisma.$transaction([
      prisma.booking.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: parseInt(limit), select: bookingSelect }),
      prisma.booking.count({ where }),
    ]);
    sendPaginated(res, bookings, total, page, limit);
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const getBookingById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const booking = await prisma.booking.findUnique({ where: { id: req.params.id }, select: bookingSelect });
    if (!booking) { sendError(res, 404, "Booking not found"); return; }

    if ((booking.user as { id: string }).id !== req.user!.id && req.user!.role === "customer") {
      sendError(res, 403, "Not authorized"); return;
    }
    sendSuccess(res, 200, "Booking fetched", { booking });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const cancelBooking = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
    if (!booking) { sendError(res, 404, "Booking not found"); return; }
    if (booking.userId !== req.user!.id && req.user!.role === "customer") {
      sendError(res, 403, "Not authorized"); return;
    }
    if (["cancelled", "completed"].includes(booking.status)) {
      sendError(res, 400, `Booking is already ${booking.status}`); return;
    }
    const hoursLeft = (booking.checkIn.getTime() - Date.now()) / 3600000;
    if (hoursLeft < 24) { sendError(res, 400, "Cannot cancel within 24 hours of check-in"); return; }

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data: {
        status:            "cancelled",
        cancellationReason:(req.body as { reason?: string }).reason || "Cancelled by user",
        cancelledAt:        new Date(),
        paymentStatus:      "refunded",
      },
      select: bookingSelect,
    });
    sendSuccess(res, 200, "Booking cancelled. Refund in 3–5 business days.", { booking: updated });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const getOwnerBookings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, page = "1", limit = "10" } = req.query as Record<string, string>;
    const ownerHotelIds = await prisma.hotel.findMany({
      where: { ownerId: req.user!.id },
      select: { id: true },
    }).then(h => h.map(x => x.id));

    const where = {
      hotelId: { in: ownerHotelIds },
      ...(status && { status: status as never }),
    };
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [bookings, total] = await prisma.$transaction([
      prisma.booking.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: parseInt(limit), select: bookingSelect }),
      prisma.booking.count({ where }),
    ]);
    sendPaginated(res, bookings, total, page, limit);
  } catch (error) { sendError(res, 500, (error as Error).message); }
};
