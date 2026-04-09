import { Response } from "express";
import prisma from "../config/prisma.js";
import { sendSuccess, sendError } from "../utils/response.utils.js";
import { AuthRequest } from "../types/index.js";
import { RoomType } from "@prisma/client";

// Check how many rooms are booked for a given date range
const bookedCount = async (roomId: string, checkIn: Date, checkOut: Date): Promise<number> =>
  prisma.booking.count({
    where: {
      roomId,
      status: { notIn: ["cancelled"] },
      AND: [
        { checkIn:  { lt: checkOut } },
        { checkOut: { gt: checkIn  } },
      ],
    },
  });

const parseArr = (val: unknown): string[] => {
  if (Array.isArray(val)) return val as string[];
  if (typeof val === "string") { try { return JSON.parse(val); } catch { return [val]; } }
  return [];
};

export const createRoom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hotel = await prisma.hotel.findUnique({ where: { id: req.params.hotelId } });
    if (!hotel) { sendError(res, 404, "Hotel not found"); return; }
    if (hotel.ownerId !== req.user!.id && req.user!.role !== "admin") {
      sendError(res, 403, "Not authorized"); return;
    }

    const files  = req.files as Express.Multer.File[] | undefined;
    const images = files ? files.map(f => `/uploads/rooms/${f.filename}`) : [];

    const room = await prisma.room.create({
      data: {
        hotelId:    hotel.id,
        name:       req.body.name,
        type:       req.body.type as RoomType,
        description:req.body.description,
        price:      parseFloat(req.body.price),
        adults:     parseInt(req.body.adults || "2"),
        children:   parseInt(req.body.children || "0"),
        size:       req.body.size ? parseFloat(req.body.size) : null,
        totalRooms: parseInt(req.body.totalRooms),
        images,
        amenities: parseArr(req.body.amenities),
        isActive:  true,
      },
    });
    sendSuccess(res, 201, "Room created", { room });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const getRoomsByHotel = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { checkIn, checkOut } = req.query as { checkIn?: string; checkOut?: string };
    const rooms = await prisma.room.findMany({
      where:   { hotelId: req.params.hotelId, isActive: true },
      orderBy: { price: "asc" },
    });

    const result = await Promise.all(
      rooms.map(async room => {
        if (!checkIn || !checkOut) {
          return { ...room, availableRooms: room.totalRooms };
        }
        const booked    = await bookedCount(room.id, new Date(checkIn), new Date(checkOut));
        const available = Math.max(0, room.totalRooms - booked);
        return { ...room, availableRooms: available };
      })
    );

    sendSuccess(res, 200, "Rooms fetched", { rooms: result });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const updateRoom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const room = await prisma.room.findUnique({
      where:   { id: req.params.id },
      include: { hotel: true },
    });
    if (!room) { sendError(res, 404, "Room not found"); return; }
    if (room.hotel.ownerId !== req.user!.id && req.user!.role !== "admin") {
      sendError(res, 403, "Not authorized"); return;
    }

    const files     = req.files as Express.Multer.File[] | undefined;
    const newImages = files ? files.map(f => `/uploads/rooms/${f.filename}`) : [];
    const existing  = parseArr(req.body.existingImages);

    const updated = await prisma.room.update({
      where: { id: req.params.id },
      data: {
        name:       req.body.name       || room.name,
        type:       (req.body.type as RoomType) || room.type,
        description:req.body.description ?? room.description,
        price:      req.body.price       ? parseFloat(req.body.price)      : room.price,
        adults:     req.body.adults      ? parseInt(req.body.adults)        : room.adults,
        children:   req.body.children    ? parseInt(req.body.children)      : room.children,
        size:       req.body.size        ? parseFloat(req.body.size)        : room.size,
        totalRooms: req.body.totalRooms  ? parseInt(req.body.totalRooms)   : room.totalRooms,
        images:    [...existing, ...newImages],
        amenities: req.body.amenities ? parseArr(req.body.amenities) : room.amenities,
      },
    });
    sendSuccess(res, 200, "Room updated", { room: updated });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const deleteRoom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const room = await prisma.room.findUnique({
      where:   { id: req.params.id },
      include: { hotel: true },
    });
    if (!room) { sendError(res, 404, "Room not found"); return; }
    if (room.hotel.ownerId !== req.user!.id && req.user!.role !== "admin") {
      sendError(res, 403, "Not authorized"); return;
    }
    await prisma.room.delete({ where: { id: req.params.id } });
    sendSuccess(res, 200, "Room deleted");
  } catch (error) { sendError(res, 500, (error as Error).message); }
};
