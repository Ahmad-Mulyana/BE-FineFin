import config from "../config/index.js";

const errorMiddleware = (err, req, res, next) => {
  if (config.nodeEnv !== "production") {
    console.error(err);
  }

  let statusCode = err.statusCode || 500;
  let message = err.message || "Terjadi kesalahan pada server";

  // Error validasi skema Mongoose
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(", ");
  }

  // Error format ID MongoDB tidak valid
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Format ID tidak valid untuk field ${err.path}`;
  }

  // Error duplikat data (Unique Index)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || "data";
    message = `${field} sudah terdaftar, silakan gunakan yang lain`;
  }

  // Error autentikasi JWT
  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Token tidak valid, silakan login kembali";
  }

  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Sesi login telah berakhir, silakan login kembali";
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};

export default errorMiddleware;