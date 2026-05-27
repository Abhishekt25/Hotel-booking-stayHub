import { Response } from "express";
import crypto from "crypto";
import { sendSuccess, sendError } from "../utils/response.utils.js";
import { AuthRequest } from "../types/index.js";

const getRazorpay = async () => {
  const keyId     = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error("RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set");
  const { default: Razorpay } = await import("razorpay");
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

export const createRazorpayOrder = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { amount, currency = "INR", receipt } = req.body as {
      amount: number; currency?: string; receipt?: string;
    };
    if (!amount || amount < 100) { sendError(res, 400, "Amount must be at least ₹1 (100 paise)"); return; }
    const rzp   = await getRazorpay();
    const order = await rzp.orders.create({ amount, currency, receipt: receipt || `rcpt_${Date.now()}` });
    sendSuccess(res, 200, "Order created", order);
  } catch (error) { sendError(res, 500, (error as Error).message); }
};

export const verifyRazorpayPayment = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body as {
      razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string;
    };
    const secret   = process.env.RAZORPAY_KEY_SECRET!;
    const expected = crypto.createHmac("sha256", secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) {
      sendError(res, 400, "Invalid payment signature"); return;
    }
    sendSuccess(res, 200, "Payment verified", { razorpay_payment_id, razorpay_order_id, verified: true });
  } catch (error) { sendError(res, 500, (error as Error).message); }
};
