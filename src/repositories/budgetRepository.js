import mongoose from "mongoose";
import Budget from "../models/Budget.js";

// Daftar field anggaran yang boleh diisi atau diubah pengguna
const ALLOWED_BUDGET_FIELDS = [
  "kategori",
  "batasNominal",
  "periodeAwal",
  "periodeAkhir",
];

// Menyaring object input agar field terlarang (seperti userId, _id, operator $) terbuang
const pickAllowedBudgetFields = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {};
  }

  const sanitized = {};
  for (const field of ALLOWED_BUDGET_FIELDS) {
    if (Object.hasOwn(data, field) && data[field] !== undefined) {
      sanitized[field] = data[field];
    }
  }
  return sanitized;
};

// Memastikan input tanggal benar-benar valid (menolak null, string kosong, boolean, dll.)
const toValidDate = (value) => {
  if (
    !(value instanceof Date) &&
    typeof value !== "string" &&
    typeof value !== "number"
  ) {
    return null;
  }
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
};

const createValidationError = (message) => {
  const error = new Error(`Validasi: ${message}`);
  error.statusCode = 400;
  return error;
};

// ===============================
// CREATE BUDGET
// ===============================
const saveBudget = async (budgetData) => {
  const sanitizedData = pickAllowedBudgetFields(budgetData);
  const newBudget = new Budget({
    ...sanitizedData,
    userId: budgetData?.userId,
  });
  return await newBudget.save();
};

// ===============================
// GET ALL BUDGETS BY USER
// ===============================
const getBudgetsByUserId = async (userId, periodeAwal, periodeAkhir) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return [];
  }

  const query = { userId };

  if (periodeAwal) {
    query.periodeAwal = periodeAwal;
  }
  if (periodeAkhir) {
    query.periodeAkhir = periodeAkhir;
  }

  return await Budget.find(query).sort({ periodeAwal: -1, kategori: 1 });
};

// ===============================
// GET SINGLE BUDGET BY ID & USER
// ===============================
const getBudgetByIdAndUser = async (budgetId, userId) => {
  if (
    !mongoose.Types.ObjectId.isValid(budgetId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return null;
  }

  return await Budget.findOne({ _id: budgetId, userId });
};

// ===============================
// CHECK DUPLICATE BUDGET (HELPER)
// ===============================
const getBudgetByUserCategoryAndPeriod = async (
  userId,
  kategori,
  periodeAwal,
  periodeAkhir
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return null;
  }

  return await Budget.findOne({
    userId,
    kategori: typeof kategori === "string" ? kategori.trim() : kategori,
    periodeAwal,
    periodeAkhir,
  });
};

// ===============================
// UPDATE BUDGET
// ===============================
const updateBudgetByIdAndUser = async (budgetId, userId, updateData) => {
  if (
    !mongoose.Types.ObjectId.isValid(budgetId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return null;
  }

  const sanitizedData = pickAllowedBudgetFields(updateData);

  if (Object.keys(sanitizedData).length === 0) {
    throw createValidationError(
      "Tidak ada field valid yang dapat diperbarui (userId tidak boleh diubah)"
    );
  }

  const hasPeriodeAwal = Object.hasOwn(sanitizedData, "periodeAwal");
  const hasPeriodeAkhir = Object.hasOwn(sanitizedData, "periodeAkhir");

  // Validasi silang periode dilakukan manual karena `this.periodeAwal` tidak tersedia di findOneAndUpdate
  if (hasPeriodeAwal || hasPeriodeAkhir) {
    const existingBudget = await Budget.findOne({ _id: budgetId, userId });
    if (!existingBudget) {
      return null;
    }

    const nextPeriodeAwal = hasPeriodeAwal
      ? toValidDate(sanitizedData.periodeAwal)
      : existingBudget.periodeAwal;
    const nextPeriodeAkhir = hasPeriodeAkhir
      ? toValidDate(sanitizedData.periodeAkhir)
      : existingBudget.periodeAkhir;

    if (!nextPeriodeAwal) {
      throw createValidationError("Periode awal anggaran tidak valid");
    }
    if (!nextPeriodeAkhir) {
      throw createValidationError("Periode akhir anggaran tidak valid");
    }
    if (nextPeriodeAkhir.getTime() <= nextPeriodeAwal.getTime()) {
      throw createValidationError(
        "Periode akhir harus lebih besar dari periode awal"
      );
    }

    if (hasPeriodeAwal) sanitizedData.periodeAwal = nextPeriodeAwal;
    if (hasPeriodeAkhir) sanitizedData.periodeAkhir = nextPeriodeAkhir;
  }

  return await Budget.findOneAndUpdate(
    { _id: budgetId, userId },
    { $set: sanitizedData },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );
};

// ===============================
// DELETE BUDGET
// ===============================
const deleteBudgetByIdAndUser = async (budgetId, userId) => {
  if (
    !mongoose.Types.ObjectId.isValid(budgetId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return null;
  }

  return await Budget.findOneAndDelete({ _id: budgetId, userId });
};

export default {
  saveBudget,
  getBudgetsByUserId,
  getBudgetByIdAndUser,
  getBudgetByUserCategoryAndPeriod,
  updateBudgetByIdAndUser,
  deleteBudgetByIdAndUser,
};