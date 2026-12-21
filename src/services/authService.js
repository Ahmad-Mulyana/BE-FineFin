import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import config from "../config/index.js";
import authRepository from "../repositories/authRepository.js";
import AppError from "../utils/AppError.js";

const validateEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const register = async (data) => {
  const { username, email, password } = data;

  if (!username || !email || !password) {
    throw new AppError("Username, email, dan kata sandi wajib diisi", 400);
  }

  if (!validateEmail(email)) {
    throw new AppError("Format email tidak valid", 400);
  }

  if (password.length < 6) {
    throw new AppError("Kata sandi minimal 6 karakter", 400);
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError("Email sudah terdaftar", 409);
  }

  const hashedPassword = await bcrypt.hash(password, config.bcryptSalt);
  const result = await authRepository.registrasi(username, email, hashedPassword);

  return {
    success: true,
    message: "Registrasi berhasil!",
    userId: result._id,
  };
};

const login = async (data) => {
  const { email, password } = data;

  if (!email || !password) {
    throw new AppError("Email dan kata sandi wajib diisi", 400);
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError("Email atau kata sandi salah!", 401);
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError("Email atau kata sandi salah!", 401);
  }

  const token = jwt.sign(
    { id: user._id, email: user.email },
    config.jwtSecret,
    { expiresIn: config.jwtExpiredIn }
  );

  return {
    success: true,
    message: "Login berhasil!",
    token,
    isOnboarded: user.isOnboarded,
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
    },
  };
};

export default { register, login };