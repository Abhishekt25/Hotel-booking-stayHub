import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

import prisma from "./config/prisma.js";
import {
  authRouter, hotelRouter, roomRouter,
  bookingRouter, userRouter, adminRouter, paymentRouter,
} from "./routes/index.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const app  = express();
const isDev = process.env.NODE_ENV !== "production";

// ── Security ──────────────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({
  origin:      process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
  methods:     ["GET", "POST", "PUT", "DELETE", "PATCH"],
}));

// ── Rate limiting (disabled in dev) ───────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      isDev ? 10_000 : 100,
  skip:     () => isDev,
  message:  { success: false, message: "Too many requests, try again later." },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      isDev ? 10_000 : 10,
  skip:     () => isDev,
  message:  { success: false, message: "Too many login attempts." },
});

app.use("/api/", limiter);

// ── Body & cookies ────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

if (isDev) app.use(morgan("dev"));

// ── Static uploads ────────────────────────────────────────────────
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// ── Health check ──────────────────────────────────────────────────
app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ success: true, message: "StayHub API running 🏨", db: "PostgreSQL ✅", timestamp: new Date() });
  } catch {
    res.status(503).json({ success: false, message: "Database unreachable", db: "PostgreSQL ❌" });
  }
});

// ── Routes ────────────────────────────────────────────────────────
app.use("/api/auth",     authLimiter, authRouter);
app.use("/api/users",    userRouter);
app.use("/api/hotels",   hotelRouter);
app.use("/api/rooms",    roomRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/admin",    adminRouter);
app.use("/api/payments", paymentRouter);

// ── Error handling ────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || "5000", 10);

const start = async () => {
  try {
    await prisma.$connect();
    console.log("✅ PostgreSQL connected via Prisma");
    app.listen(PORT, () => {
      console.log(`🚀 StayHub server running on port ${PORT} [${process.env.NODE_ENV || "development"}]`);
    });
  } catch (error) {
    console.error("❌ Failed to connect to database:", error);
    process.exit(1);
  }
};

start();

// ── Graceful shutdown ─────────────────────────────────────────────
process.on("SIGINT",  async () => { await prisma.$disconnect(); process.exit(0); });
process.on("SIGTERM", async () => { await prisma.$disconnect(); process.exit(0); });

export default app;
