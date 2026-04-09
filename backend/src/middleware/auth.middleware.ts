import { Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt.utils.js";
import prisma from "../config/prisma.js";
import { sendError } from "../utils/response.utils.js";
import { AuthRequest, Role } from "../types/index.js";

export const protect = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const auth = req.headers.authorization;
    if (!auth?.startsWith("Bearer ")) {
      sendError(res, 401, "Access denied. No token provided."); return;
    }
    const decoded = verifyAccessToken(auth.split(" ")[1]);
    const user = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!user)         { sendError(res, 401, "User not found.");          return; }
    if (!user.isActive){ sendError(res, 403, "Account deactivated.");     return; }

    req.user = user;
    next();
  } catch (error) {
    const e = error as Error;
    if (e.name === "TokenExpiredError")  { sendError(res, 401, "Token expired."); return; }
    if (e.name === "JsonWebTokenError")  { sendError(res, 401, "Invalid token.");  return; }
    sendError(res, 500, "Authentication error.");
  }
};

export const authorize = (...roles: Role[]) =>
  (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user)                      { sendError(res, 401, "Not authenticated."); return; }
    if (!roles.includes(req.user.role)) {
      sendError(res, 403, `Access denied. Required: ${roles.join(" or ")}.`); return;
    }
    next();
  };

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const auth = req.headers.authorization;
    if (auth?.startsWith("Bearer ")) {
      const decoded = verifyAccessToken(auth.split(" ")[1]);
      const user = await prisma.user.findUnique({ where: { id: decoded.id } });
      if (user?.isActive) req.user = user;
    }
  } catch { /* silent */ }
  next();
};
