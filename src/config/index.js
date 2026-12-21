import dotenv from "dotenv";

dotenv.config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim() === "") {
  console.error("FATAL ERROR: JWT_SECRET belum diatur di file .env! Server dihentikan.");
  process.exit(1);
}

if (!process.env.MONGODB_URL || process.env.MONGODB_URL.trim() === "") {
  console.error("FATAL ERROR: MONGODB_URL belum diatur di file .env! Server dihentikan.");
  process.exit(1);
}

const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(",").map((origin) => origin.trim())
  : ["http://localhost:5173"];

const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: process.env.PORT || 5000,
  bcryptSalt: Number(process.env.SALT) || 10,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiredIn: process.env.JWT_EXPIRED_IN || "1d",
  mongoDbUrl: process.env.MONGODB_URL,
  allowedOrigins,
};

export default config;