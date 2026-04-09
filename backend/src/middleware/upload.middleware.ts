// upload.middleware.ts
import multer, { FileFilterCallback } from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { Request, Response, NextFunction } from "express";
import { AuthRequest } from "../types/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const storage = multer.diskStorage({
  destination: (req: AuthRequest, _file, cb) => {
    const folder = req.uploadFolder || "general";
    const dir    = path.join(__dirname, "../../uploads", folder);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext    = path.extname(file.originalname).toLowerCase();
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${file.fieldname}-${unique}${ext}`);
  },
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback): void => {
  /jpeg|jpg|png|webp/.test(path.extname(file.originalname).toLowerCase()) &&
  /jpeg|jpg|png|webp/.test(file.mimetype)
    ? cb(null, true)
    : cb(new Error("Only jpeg, jpg, png, webp images are allowed"));
};

export const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

export const setUploadFolder =
  (folder: string) =>
  (req: AuthRequest, _res: Response, next: NextFunction): void => {
    req.uploadFolder = folder;
    next();
  };
