import { Response } from "express";
import prisma from "../config/prisma.js";
import { sendSuccess, sendError, sendPaginated } from "../utils/response.utils.js";
import { AuthRequest, HotelFiltersQuery } from "../types/index.js";
import { Prisma } from "@prisma/client";

// ── helpers ────────────────────────────────────────────────────────
const parseArr = (val: unknown): string[] => {
  if (Array.isArray(val)) return val as string[];
  if (typeof val === "string") {
    try { return JSON.parse(val); } catch { return [val]; }
  }
  return [];
};

const parseBool = (val: unknown): boolean | undefined => {
  if (val === true  || val === "true")  return true;
  if (val === false || val === "false") return false;
  return undefined;
};

// ── recalculate avgRating ──────────────────────────────────────────
export const recalcRating = async (hotelId: string) => {
  const agg = await prisma.review.aggregate({
    where: { hotelId },
    _avg: { rating: true },
    _count: true,
  });
  await prisma.hotel.update({
    where: { id: hotelId },
    data: {
      avgRating:   agg._avg.rating ?? 0,
      reviewCount: agg._count,
    },
  });
};

// ── CREATE ─────────────────────────────────────────────────────────
export const createHotel = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const files    = req.files as Express.Multer.File[] | undefined;
    const images   = files ? files.map(f => `/uploads/hotels/${f.filename}`) : [];
    const amenities = parseArr(req.body.amenities);
    const tags      = parseArr(req.body.tags);

    const hotel = await prisma.hotel.create({
      data: {
        name:          req.body.name,
        description:   req.body.description,
        ownerId:       req.user!.id,
        city:          req.body.city,
        state:         req.body.state,
        country:       req.body.country,
        address:       req.body.address,
        starRating:    parseInt(req.body.starRating),
        images,
        amenities,
        tags,
        checkInTime:    req.body.checkInTime   || "14:00",
        checkOutTime:   req.body.checkOutTime  || "11:00",
        cancellation:   req.body.cancellation  || "Free cancellation up to 24 hours before check-in.",
        petsAllowed:    parseBool(req.body.petsAllowed)    ?? false,
        smokingAllowed: parseBool(req.body.smokingAllowed) ?? false,
      },
      include: { owner: { select: { id: true, name: true, email: true } } },
    });

    sendSuccess(res, 201, "Hotel created. Pending admin approval.", { hotel });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

// ── LIST (search + filter) ─────────────────────────────────────────
export const getHotels = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      city, country, minPrice, maxPrice,
      minRating, amenities, starRating,
      sort = "-avgRating", page = "1", limit = "12",
    } = req.query as HotelFiltersQuery;

    const where: Prisma.HotelWhereInput = { status: "approved", isActive: true };

    if (city)    where.city    = { contains: city,    mode: "insensitive" };
    if (country) where.country = { contains: country, mode: "insensitive" };
    if (minRating) where.avgRating = { gte: parseFloat(minRating) };
    if (starRating) where.starRating = { in: starRating.split(",").map(Number) };
    if (amenities) where.amenities  = { hasSome: amenities.split(",") };

    // Price filter via rooms subquery
    if (minPrice || maxPrice) {
      const priceFilter: Prisma.FloatFilter = {};
      if (minPrice) priceFilter.gte = parseFloat(minPrice);
      if (maxPrice) priceFilter.lte = parseFloat(maxPrice);
      where.rooms = { some: { price: priceFilter, isActive: true } };
    }

    const sortMap: Record<string, Prisma.HotelOrderByWithRelationInput> = {
      "-avgRating": { avgRating: "desc" },
      "avgRating":  { avgRating: "asc" },
      "-createdAt": { createdAt: "desc" },
      "createdAt":  { createdAt: "asc" },
    };
    const orderBy = sortMap[sort] ?? { avgRating: "desc" };

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const take  = parseInt(limit);

    const [hotels, total] = await prisma.$transaction([
      prisma.hotel.findMany({
        where, orderBy, skip, take,
        include: {
          owner: { select: { id: true, name: true, email: true } },
          rooms: { where: { isActive: true }, orderBy: { price: "asc" }, take: 1 },
        },
      }),
      prisma.hotel.count({ where }),
    ]);

    const result = hotels.map(h => ({
      ...h,
      startingFrom: h.rooms[0]?.price ?? null,
      rooms: undefined, // strip rooms from list response
    }));

    sendPaginated(res, result, total, page, limit);
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

// ── DETAIL ─────────────────────────────────────────────────────────
export const getHotelById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hotel = await prisma.hotel.findUnique({
      where: { id: req.params.id },
      include: {
        owner:   { select: { id: true, name: true, email: true, phone: true } },
        reviews: {
          include: { user: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
        rooms: { where: { isActive: true }, orderBy: { price: "asc" } },
      },
    });

    if (!hotel) { sendError(res, 404, "Hotel not found"); return; }
    if (hotel.status !== "approved" && req.user?.role === "customer") {
      sendError(res, 404, "Hotel not found"); return;
    }

    sendSuccess(res, 200, "Hotel fetched", { hotel });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

// ── UPDATE ─────────────────────────────────────────────────────────
export const updateHotel = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hotel = await prisma.hotel.findUnique({ where: { id: req.params.id } });
    if (!hotel)                                                   { sendError(res, 404, "Hotel not found");    return; }
    if (hotel.ownerId !== req.user!.id && req.user!.role !== "admin") { sendError(res, 403, "Not authorized"); return; }

    const files     = req.files as Express.Multer.File[] | undefined;
    const newImages = files ? files.map(f => `/uploads/hotels/${f.filename}`) : [];
    const existing  = parseArr(req.body.existingImages);

    const updated = await prisma.hotel.update({
      where: { id: req.params.id },
      data: {
        name:          req.body.name          || hotel.name,
        description:   req.body.description   || hotel.description,
        city:          req.body.city          || hotel.city,
        state:         req.body.state         ?? hotel.state,
        country:       req.body.country       || hotel.country,
        address:       req.body.address       ?? hotel.address,
        starRating:    req.body.starRating    ? parseInt(req.body.starRating) : hotel.starRating,
        images:        [...existing, ...newImages],
        amenities:     req.body.amenities ? parseArr(req.body.amenities) : hotel.amenities,
        tags:          req.body.tags      ? parseArr(req.body.tags)      : hotel.tags,
        checkInTime:   req.body.checkInTime   || hotel.checkInTime,
        checkOutTime:  req.body.checkOutTime  || hotel.checkOutTime,
        cancellation:  req.body.cancellation  || hotel.cancellation,
        petsAllowed:   parseBool(req.body.petsAllowed)    ?? hotel.petsAllowed,
        smokingAllowed:parseBool(req.body.smokingAllowed) ?? hotel.smokingAllowed,
        status:        req.user!.role === "admin" ? req.body.status || hotel.status : "pending",
      },
    });
    sendSuccess(res, 200, "Hotel updated", { hotel: updated });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

// ── DELETE ─────────────────────────────────────────────────────────
export const deleteHotel = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hotel = await prisma.hotel.findUnique({ where: { id: req.params.id } });
    if (!hotel)                                                       { sendError(res, 404, "Hotel not found"); return; }
    if (hotel.ownerId !== req.user!.id && req.user!.role !== "admin") { sendError(res, 403, "Not authorized"); return; }

    await prisma.hotel.delete({ where: { id: req.params.id } });
    sendSuccess(res, 200, "Hotel deleted");
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

// ── ADD REVIEW ─────────────────────────────────────────────────────
export const addReview = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { rating, comment } = req.body as { rating: number; comment: string };
    const hotelId = req.params.id;

    const stayed = await prisma.booking.findFirst({
      where: { userId: req.user!.id, hotelId, status: "completed" },
    });
    if (!stayed) { sendError(res, 403, "You can only review hotels you have stayed in"); return; }

    const existing = await prisma.review.findUnique({
      where: { userId_hotelId: { userId: req.user!.id, hotelId } },
    });
    if (existing) { sendError(res, 400, "You have already reviewed this hotel"); return; }

    const review = await prisma.review.create({
      data: { userId: req.user!.id, hotelId, rating, comment },
      include: { user: { select: { id: true, name: true, avatar: true } } },
    });

    await recalcRating(hotelId);
    sendSuccess(res, 201, "Review added", { review });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

// ── OWNER HOTELS ───────────────────────────────────────────────────
export const getOwnerHotels = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hotels = await prisma.hotel.findMany({
      where:   { ownerId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { rooms: true, bookings: true } } },
    });
    sendSuccess(res, 200, "Owner hotels fetched", { hotels });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

// ── WISHLIST ───────────────────────────────────────────────────────
export const toggleWishlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId  = req.user!.id;
    const hotelId = req.params.id;

    const existing = await prisma.wishlist.findUnique({
      where: { userId_hotelId: { userId, hotelId } },
    });

    if (existing) {
      await prisma.wishlist.delete({ where: { id: existing.id } });
      sendSuccess(res, 200, "Removed from wishlist", { wishlisted: false });
    } else {
      await prisma.wishlist.create({ data: { userId, hotelId } });
      sendSuccess(res, 200, "Added to wishlist", { wishlisted: true });
    }
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const getWishlist = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const items = await prisma.wishlist.findMany({
      where:   { userId: req.user!.id },
      include: {
        hotel: {
          select: { id: true, name: true, city: true, country: true, images: true, avgRating: true, reviewCount: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    sendSuccess(res, 200, "Wishlist fetched", { wishlist: items.map(i => i.hotel) });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};
