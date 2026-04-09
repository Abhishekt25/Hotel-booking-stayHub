import { Response } from "express";
import bcrypt from "bcryptjs";
import prisma from "../config/prisma.js";
import {
  generateAccessToken, generateRefreshToken,
  verifyRefreshToken, setRefreshTokenCookie, clearRefreshTokenCookie,
} from "../utils/jwt.utils.js";
import { sendSuccess, sendError } from "../utils/response.utils.js";
import { AuthRequest } from "../types/index.js";
import { Role } from "@prisma/client";

const stripPassword = (user: { password?: string; refreshToken?: string | null; [k: string]: unknown }) => {
  const { password: _p, refreshToken: _r, ...safe } = user;
  return safe;
};

export const register = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, email, password, role, phone } = req.body as {
      name: string; email: string; password: string; role?: string; phone?: string;
    };

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) { sendError(res, 400, "Email already registered"); return; }

    const hashed = await bcrypt.hash(password, 12);
    const user   = await prisma.user.create({
      data: { name, email, password: hashed, role: (role as Role) || "customer", phone },
    });

    const accessToken  = generateAccessToken({ id: user.id, role: user.role });
    const refreshToken = generateRefreshToken({ id: user.id });
    await prisma.user.update({ where: { id: user.id }, data: { refreshToken } });

    setRefreshTokenCookie(res, refreshToken);
    sendSuccess(res, 201, "Registration successful", { user: stripPassword(user), accessToken });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const login = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body as { email: string; password: string };

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) { sendError(res, 401, "Invalid email or password"); return; }

    const match = await bcrypt.compare(password, user.password);
    if (!match)       { sendError(res, 401, "Invalid email or password"); return; }
    if (!user.isActive){ sendError(res, 403, "Account deactivated. Contact support."); return; }

    const accessToken  = generateAccessToken({ id: user.id, role: user.role });
    const refreshToken = generateRefreshToken({ id: user.id });
    await prisma.user.update({ where: { id: user.id }, data: { refreshToken } });

    setRefreshTokenCookie(res, refreshToken);
    sendSuccess(res, 200, "Login successful", { user: stripPassword(user), accessToken });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const refreshToken = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const token = req.cookies?.refreshToken as string | undefined;
    if (!token) { sendError(res, 401, "Refresh token missing"); return; }

    const decoded = verifyRefreshToken(token);
    const user    = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user || user.refreshToken !== token) {
      sendError(res, 401, "Invalid refresh token"); return;
    }

    const newAccess  = generateAccessToken({ id: user.id, role: user.role });
    const newRefresh = generateRefreshToken({ id: user.id });
    await prisma.user.update({ where: { id: user.id }, data: { refreshToken: newRefresh } });

    setRefreshTokenCookie(res, newRefresh);
    sendSuccess(res, 200, "Token refreshed", { accessToken: newAccess });
  } catch { sendError(res, 401, "Invalid or expired refresh token"); }
};

export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.user) {
      await prisma.user.update({ where: { id: req.user.id }, data: { refreshToken: null } });
    }
    clearRefreshTokenCookie(res);
    sendSuccess(res, 200, "Logged out successfully");
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  sendSuccess(res, 200, "Profile fetched", { user: stripPassword(user!) });
};

export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, phone } = req.body as { name?: string; phone?: string };
    const data: Record<string, string> = {};
    if (name)     data.name   = name;
    if (phone)    data.phone  = phone;
    if (req.file) data.avatar = `/uploads/avatars/${req.file.filename}`;

    const user = await prisma.user.update({ where: { id: req.user!.id }, data });
    sendSuccess(res, 200, "Profile updated", { user: stripPassword(user) });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const changePassword = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string; newPassword: string;
    };
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) { sendError(res, 404, "User not found"); return; }

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) { sendError(res, 400, "Current password is incorrect"); return; }

    const hashed = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { password: hashed } });
    sendSuccess(res, 200, "Password changed successfully");
  } catch (error) { sendError(res, 500, (error as Error).message); }
};
