import { Router, Request, Response } from "express";
import { protect, authorize, optionalAuth } from "../middleware/auth.middleware.js";
import { upload, setUploadFolder } from "../middleware/upload.middleware.js";
import { validate, registerSchema, loginSchema } from "../middleware/validate.middleware.js";

// Controllers
import * as auth    from "../controllers/auth.controller.js";
import * as hotels  from "../controllers/hotel.controller.js";
import * as rooms   from "../controllers/room.controller.js";
import * as bookings from "../controllers/booking.controller.js";
import * as admin   from "../controllers/admin.controller.js";
import * as payment from "../controllers/payment.controller.js";

// ─── Auth ─────────────────────────────────────────────────────────
export const authRouter = Router();
authRouter.post("/register",        validate(registerSchema), auth.register);
authRouter.post("/login",           validate(loginSchema),    auth.login);
authRouter.post("/refresh",         auth.refreshToken);
authRouter.post("/logout",          protect, auth.logout);
authRouter.get ("/me",              protect, auth.getMe);
authRouter.put ("/profile",         protect, setUploadFolder("avatars"), upload.single("avatar"), auth.updateProfile);
authRouter.put ("/change-password", protect, auth.changePassword);

// ─── Hotels ───────────────────────────────────────────────────────
export const hotelRouter = Router();
hotelRouter.get("/",          getHotels_handler);
hotelRouter.get("/my-hotels", protect, authorize("owner","admin"), hotels.getOwnerHotels);
hotelRouter.get("/:id",       optionalAuth, hotels.getHotelById);
hotelRouter.post("/",         protect, authorize("owner","admin"), setUploadFolder("hotels"), upload.array("images", 10), hotels.createHotel);
hotelRouter.put("/:id",       protect, authorize("owner","admin"), setUploadFolder("hotels"), upload.array("images", 10), hotels.updateHotel);
hotelRouter.delete("/:id",    protect, authorize("owner","admin"), hotels.deleteHotel);
hotelRouter.post("/:id/reviews",  protect, authorize("customer"), hotels.addReview);
hotelRouter.post("/:id/wishlist", protect, authorize("customer"), hotels.toggleWishlist);

function getHotels_handler(req: Request, res: Response) { return hotels.getHotels(req as never, res); }

// ─── Rooms ────────────────────────────────────────────────────────
export const roomRouter = Router();
roomRouter.get  ("/hotel/:hotelId",  rooms.getRoomsByHotel);
roomRouter.post ("/hotel/:hotelId",  protect, authorize("owner","admin"), setUploadFolder("rooms"), upload.array("images", 6), rooms.createRoom);
roomRouter.put  ("/:id",             protect, authorize("owner","admin"), setUploadFolder("rooms"), upload.array("images", 6), rooms.updateRoom);
roomRouter.delete("/:id",            protect, authorize("owner","admin"), rooms.deleteRoom);

// ─── Bookings ─────────────────────────────────────────────────────
export const bookingRouter = Router();
bookingRouter.post("/",               protect, authorize("customer"), bookings.createBooking);
bookingRouter.get ("/my-bookings",    protect, bookings.getUserBookings);
bookingRouter.get ("/owner-bookings", protect, authorize("owner","admin"), bookings.getOwnerBookings);
bookingRouter.get ("/:id",            protect, bookings.getBookingById);
bookingRouter.patch("/:id/cancel",    protect, bookings.cancelBooking);

// ─── Users ────────────────────────────────────────────────────────
export const userRouter = Router();
userRouter.get("/wishlist", protect, hotels.getWishlist);

// ─── Admin ────────────────────────────────────────────────────────
export const adminRouter = Router();
adminRouter.use(protect, authorize("admin"));
adminRouter.get ("/dashboard",            admin.getDashboardStats);
adminRouter.get ("/users",                admin.getAllUsers);
adminRouter.patch("/users/:id/status",    admin.updateUserStatus);
adminRouter.get ("/hotels",               admin.getAllHotelsAdmin);
adminRouter.patch("/hotels/:id/status",   admin.approveRejectHotel);
adminRouter.get ("/bookings",             admin.getAllBookingsAdmin);

// ─── Payments ─────────────────────────────────────────────────────
export const paymentRouter = Router();
paymentRouter.post("/razorpay/order",  protect, authorize("customer"), payment.createRazorpayOrder);
paymentRouter.post("/razorpay/verify", protect, authorize("customer"), payment.verifyRazorpayPayment);
