import express from "express";
import morgan from "morgan";
import helmet from "helmet";
import cors from "cors";
import mainRoute from "./routes/index.js";
import errorMiddleware from "./middlewares/errorMiddleware.js";
import { connectDatabase } from "./config/database.js";

const app = express();

app.use(cors());

app.use(
  helmet({
    crossOriginResourcePolicy: false,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.send("Server Backend Keuangan Aktif dan Berjalan!");
});

app.use("/api", async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    console.error("Gagal terhubung ke MongoDB:", error.name, error.message);
    res.status(503).json({
      success: false,
      message: "Database sementara tidak dapat diakses.",
    });
  }
});

app.use("/api", mainRoute);
app.use(errorMiddleware);

export default app;
