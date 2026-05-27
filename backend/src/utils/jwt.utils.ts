import jwt, { type Secret, type SignOptions } from "jsonwebtoken";
import { Response } from "express";
import { JwtAccessPayload, JwtRefreshPayload } from "../types/index.js";

const secret = (key: string): string => {
  const val = process.env[key];
  if (!val) throw new Error(`${key} not set in environment`);
  return val;
};

export const generateAccessToken = (payload: JwtAccessPayload): string =>
  jwt.sign(
    payload as object,
    secret("JWT_ACCESS_SECRET") as Secret,
    { expiresIn: (process.env.JWT_ACCESS_EXPIRES as string) || "15m" } as SignOptions,
  ) as string;

export const generateRefreshToken = (payload: JwtRefreshPayload): string =>
  jwt.sign(
    payload as object,
    secret("JWT_REFRESH_SECRET") as Secret,
    { expiresIn: (process.env.JWT_REFRESH_EXPIRES as string) || "7d" } as SignOptions,
  ) as string;

export const verifyAccessToken  = (token: string): JwtAccessPayload =>
  jwt.verify(token, secret("JWT_ACCESS_SECRET") as Secret) as JwtAccessPayload;

export const verifyRefreshToken = (token: string): JwtRefreshPayload =>
  jwt.verify(token, secret("JWT_REFRESH_SECRET") as Secret) as JwtRefreshPayload;

export const setRefreshTokenCookie = (res: Response, token: string): void => {
  res.cookie("refreshToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

export const clearRefreshTokenCookie = (res: Response): void => {
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
};
