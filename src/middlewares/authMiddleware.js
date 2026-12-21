import jwt from "jsonwebtoken";
import config from "../config/index.js";
import AppError from "../utils/AppError.js";

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError("Akses ditolak, token tidak ditemukan", 401);
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, config.jwtSecret);

    req.user = { id: decoded.id };
    return next();
  } catch (error) {
    return next(error);
  }
};