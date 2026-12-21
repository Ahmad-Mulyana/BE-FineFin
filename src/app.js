import express from "express";
import morgan from "morgan";
import helmet from "helmet";
import cors from "cors";
import config from "./config/index.js";
import mainRoute from "./routes/index.js";
import errorMiddleware from "./middlewares/errorMiddleware.js";
import AppError from "./utils/AppError.js";
import { connectDatabase } from "./config/database.js";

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

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server Backend FineFin Aktif dan Berjalan!",
  });
});

// Pastikan MongoDB terhubung sebelum masuk ke route /api
app.use("/api", async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    console.error("Gagal terhubung ke MongoDB:", error.name, error.message);
    next(new AppError("Database sementara tidak dapat diakses.", 503));
  }
});

app.use("/api", mainRoute);

app.use((req, res, next) => {
  next(new AppError(`Endpoint ${req.originalUrl} tidak ditemukan`, 404));
});

app.use(errorMiddleware);

export default app;