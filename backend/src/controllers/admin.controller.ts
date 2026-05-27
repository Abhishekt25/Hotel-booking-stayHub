import { Response } from "express";
import prisma from "../config/prisma.js";
import { sendSuccess, sendError, sendPaginated } from "../utils/response.utils.js";
import { AuthRequest } from "../types/index.js";

export const getDashboardStats = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const now            = new Date();
    const startOfMonth   = new Date(now.getFullYear(), now.getMonth(), 1);
    const startLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endLastMonth   = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const [
      totalUsers, totalHotels, totalBookings, pendingHotels,
      monthRevAgg, lastMonthRevAgg, recentBookings, bookingsByStatus,
    ] = await prisma.$transaction([
      prisma.user.count({ where: { role: "customer" } }),
      prisma.hotel.count({ where: { status: "approved" } }),
      prisma.booking.count(),
      prisma.hotel.count({ where: { status: "pending" } }),
      prisma.booking.aggregate({
        where: { createdAt: { gte: startOfMonth }, paymentStatus: "paid" },
        _sum: { totalPrice: true },
      }),
      prisma.booking.aggregate({
        where: { createdAt: { gte: startLastMonth, lte: endLastMonth }, paymentStatus: "paid" },
        _sum: { totalPrice: true },
      }),
      prisma.booking.findMany({
        take: 5, orderBy: { createdAt: "desc" },
        select: {
          id: true, confirmationCode: true, totalPrice: true, status: true, createdAt: true,
          user:  { select: { name: true, email: true } },
          hotel: { select: { name: true } },
        },
      }),
      prisma.booking.groupBy({ by: ["status"], orderBy: { status: "asc" }, _count: { _all: true } }),
    ]);

    const thisMonth = monthRevAgg._sum.totalPrice   ?? 0;
    const lastMonth = lastMonthRevAgg._sum.totalPrice ?? 0;
    const revenueGrowth = lastMonth === 0
      ? 100
      : Math.round(((thisMonth - lastMonth) / lastMonth) * 100);

    // Monthly revenue for chart (last 6 months) — raw SQL for date truncation
    const chartRaw = await prisma.$queryRaw<
      { month: Date; revenue: number; bookings: bigint }[]
    >`
      SELECT
        DATE_TRUNC('month', "createdAt") AS month,
        SUM("totalPrice")::float         AS revenue,
        COUNT(*)                          AS bookings
      FROM "Booking"
      WHERE "createdAt" >= NOW() - INTERVAL '6 months'
        AND "paymentStatus" = 'paid'
      GROUP BY DATE_TRUNC('month', "createdAt")
      ORDER BY month ASC
    `;

    const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const chartData  = chartRaw.map(r => ({
      month:    monthNames[new Date(r.month).getMonth()],
      revenue:  Math.round(r.revenue),
      bookings: Number(r.bookings),
    }));

    const topHotels = await prisma.hotel.findMany({
      where:   { status: "approved" },
      orderBy: [{ avgRating: "desc" }, { reviewCount: "desc" }],
      take:    5,
      select:  { id: true, name: true, city: true, avgRating: true, reviewCount: true },
    });

    sendSuccess(res, 200, "Dashboard stats", {
      stats: {
        totalUsers, totalHotels, totalBookings, pendingHotels,
        monthRevenue: Math.round(thisMonth),
        revenueGrowth,
      },
      recentBookings,
      bookingsByStatus: bookingsByStatus.map(b => ({
        _id: b.status,
        count: ((b._count as { _all?: number } | undefined)?._all) ?? 0,
      })),
      chartData,
      topHotels,
    });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const getAllUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { role, search, page = "1", limit = "20" } = req.query as Record<string, string>;
    const where: Record<string, unknown> = {};
    if (role)   where.role = role;
    if (search) where.OR   = [
      { name:  { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ];

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where, orderBy: { createdAt: "desc" }, skip, take: parseInt(limit),
        select: { id:true, name:true, email:true, role:true, phone:true, avatar:true, isActive:true, createdAt:true },
      }),
      prisma.user.count({ where }),
    ]);
    sendPaginated(res, users, total, page, limit);
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const updateUserStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { isActive } = req.body as { isActive: boolean };
    if (req.params.id === req.user!.id) { sendError(res, 400, "Cannot deactivate yourself"); return; }
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data:  { isActive },
      select: { id:true, name:true, email:true, role:true, isActive:true },
    });
    sendSuccess(res, 200, `User ${isActive ? "activated" : "deactivated"}`, { user });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const getAllHotelsAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, search, page = "1", limit = "20" } = req.query as Record<string, string>;
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (search) where.name   = { contains: search, mode: "insensitive" };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [hotels, total] = await prisma.$transaction([
      prisma.hotel.findMany({
        where, orderBy: { createdAt: "desc" }, skip, take: parseInt(limit),
        include: { owner: { select: { id: true, name: true, email: true } } },
      }),
      prisma.hotel.count({ where }),
    ]);
    sendPaginated(res, hotels, total, page, limit);
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const approveRejectHotel = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = req.body as { status: "approved" | "rejected" };
    if (!["approved", "rejected"].includes(status)) { sendError(res, 400, "Invalid status"); return; }
    const hotel = await prisma.hotel.update({
      where: { id: req.params.id },
      data:  { status },
      include: { owner: { select: { id: true, name: true, email: true } } },
    });
    sendSuccess(res, 200, `Hotel ${status}`, { hotel });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const getAllBookingsAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, page = "1", limit = "20" } = req.query as Record<string, string>;
    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const bookingSelect = {
      id:true, confirmationCode:true, totalPrice:true, status:true,
      paymentStatus:true, checkIn:true, checkOut:true, nights:true, rooms:true, createdAt:true,
      user:  { select: { id:true, name:true, email:true } },
      hotel: { select: { id:true, name:true, city:true } },
      room:  { select: { id:true, name:true, type:true } },
    };

    const [bookings, total] = await prisma.$transaction([
      prisma.booking.findMany({ where, orderBy: { createdAt: "desc" }, skip, take: parseInt(limit), select: bookingSelect }),
      prisma.booking.count({ where }),
    ]);
    sendPaginated(res, bookings, total, page, limit);
  } catch (error) { sendError(res, 500, (error as Error).message); }
};
