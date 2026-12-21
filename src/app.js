import express from "express";
import mongoose from "mongoose";
import morgan from "morgan";
import helmet from "helmet";
import cors from "cors";
import config from "./config/index.js";
import mainRoute from "./routes/index.js";
import errorMiddleware from "./middlewares/errorMiddleware.js";
import AppError from "./utils/AppError.js";

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return;
  await mongoose.connect(config.mongoDbUrl);
  console.log("Koneksi ke MongoDB Berhasil!");
};

const createApp = () => {
  const app = express();

  app.use(
    cors({
      origin: (origin, callback) => {
        // Izinkan request tanpa origin (Postman / server-to-server) atau yang terdaftar di whitelist
        if (!origin || config.allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError("Akses ditolak oleh kebijakan CORS", 403));
      },
      credentials: true,
    })
  );

  app.use(
    helmet({
      crossOriginResourcePolicy: false,
    })
  );

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(morgan("dev"));

  // Pastikan MongoDB terhubung sebelum request diproses (penting untuk Vercel cold start)
  app.use(async (req, res, next) => {
    try {
      await connectDB();
      next();
    } catch (err) {
      next(err);
    }
  });

  app.get("/", (req, res) => {
    res.status(200).json({
      success: true,
      message: "Server Backend FineFin Aktif dan Berjalan!",
    });
  });

  app.use("/api", mainRoute);

  app.use((req, res, next) => {
    next(new AppError(`Endpoint ${req.originalUrl} tidak ditemukan`, 404));
  });

  app.use(errorMiddleware);

  return app;
};

export default createApp;