import { Response } from "express";

export const sendSuccess = <T>(
  res: Response,
  statusCode = 200,
  message = "Success",
  data: T | Record<string, unknown> = {}
): Response => res.status(statusCode).json({ success: true, message, data });

export const sendError = (
  res: Response,
  statusCode = 500,
  message = "Internal server error",
  errors: Array<{ field: string; message: string }> | null = null
): Response => {
  const body: Record<string, unknown> = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
};

export const sendPaginated = <T>(
  res: Response,
  data: T[],
  total: number,
  page: number | string,
  limit: number | string
): Response =>
  res.status(200).json({
    success: true,
    data,
    pagination: {
      total,
      page:  parseInt(String(page)),
      limit: parseInt(String(limit)),
      pages: Math.ceil(total / parseInt(String(limit))),
    },
  });
