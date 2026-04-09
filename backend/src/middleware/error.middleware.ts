import { Request, Response, NextFunction } from "express";

export const notFound = (req: Request, res: Response, next: NextFunction): void => {
  res.status(404);
  next(new Error(`Not Found — ${req.originalUrl}`));
};

export const errorHandler = (
  err: Error & { code?: string; meta?: Record<string, unknown> },
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let status  = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || "Internal Server Error";

  // Prisma unique constraint violation
  if (err.code === "P2002") {
    status  = 400;
    const field = (err.meta?.target as string[])?.join(", ") || "field";
    message = `${field} already exists`;
  }

  // Prisma record not found
  if (err.code === "P2025") {
    status  = 404;
    message = err.meta?.cause as string || "Record not found";
  }

  // Prisma foreign key constraint
  if (err.code === "P2003") {
    status  = 400;
    message = "Related record not found";
  }

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};
