import mongoose from "mongoose";
import FinancialGoal from "../models/FinancialGoal.js";
import GoalContribution from "../models/GoalContribution.js";

// Field yang boleh diisi saat membuat target baru
const ALLOWED_GOAL_CREATE_FIELDS = [
  "namaTujuan",
  "nominalTarget",
  "tabunganTerkumpul",
  "tanggalTarget",
];

// Field yang boleh diubah lewat update target (userId & tabunganTerkumpul dikunci)
const ALLOWED_GOAL_UPDATE_FIELDS = [
  "namaTujuan",
  "nominalTarget",
  "tanggalTarget",
];

const pickFields = (data, allowedFields) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {};
  }

  const sanitized = {};
  for (const field of allowedFields) {
    if (Object.hasOwn(data, field) && data[field] !== undefined) {
      sanitized[field] = data[field];
    }
  }
  return sanitized;
};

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
// CREATE GOAL (+ CATATAN SETOR AWAL JIKA > 0)
// ===============================
const saveGoal = async (goalData) => {
  const sanitizedData = pickFields(goalData, ALLOWED_GOAL_CREATE_FIELDS);
  if (Object.hasOwn(sanitizedData, "tanggalTarget")) {
    const validDate = toValidDate(sanitizedData.tanggalTarget);
    if (!validDate) {
      throw createValidationError("Tanggal target tidak valid");
    }
    sanitizedData.tanggalTarget = validDate;
  }

  const session = await mongoose.startSession();
  let createdGoal = null;

  try {
    await session.withTransaction(async () => {
      const newGoal = new FinancialGoal({
        ...sanitizedData,
        userId: goalData?.userId,
      });

      createdGoal = await newGoal.save({ session });

      // Jika ada tabungan awal > 0, otomatis catat sebagai riwayat Setor pertama
      if (createdGoal.tabunganTerkumpul > 0) {
        const initialContribution = new GoalContribution({
          userId: createdGoal.userId,
          goalId: createdGoal._id,
          tipe: "Setor",
          nominal: createdGoal.tabunganTerkumpul,
          catatan: "Tabungan awal",
          tanggal: createdGoal.createdAt || new Date(),
        });

        await initialContribution.save({ session });
      }
    });

    return createdGoal;
  } finally {
    await session.endSession();
  }
};

// ===============================
// GET ALL GOALS BY USER
// ===============================
const getGoalsByUserId = async (userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return [];
  }

  return await FinancialGoal.find({ userId }).sort({
    tanggalTarget: 1,
    createdAt: -1,
  });
};

// ===============================
// GET SINGLE GOAL BY ID & USER
// ===============================
const getGoalByIdAndUser = async (goalId, userId) => {
  if (
    !mongoose.Types.ObjectId.isValid(goalId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return null;
  }

  return await FinancialGoal.findOne({ _id: goalId, userId });
};

// ===============================
// UPDATE GOAL (WHITELIST TANPA tabunganTerkumpul & userId)
// ===============================
const updateGoalByIdAndUser = async (goalId, userId, updateData) => {
  if (
    !mongoose.Types.ObjectId.isValid(goalId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return null;
  }

  const sanitizedData = pickFields(updateData, ALLOWED_GOAL_UPDATE_FIELDS);

  if (Object.keys(sanitizedData).length === 0) {
    throw createValidationError(
      "Tidak ada field valid yang dapat diperbarui (userId dan tabunganTerkumpul tidak boleh diubah langsung)"
    );
  }

  if (Object.hasOwn(sanitizedData, "tanggalTarget")) {
    const validDate = toValidDate(sanitizedData.tanggalTarget);
    if (!validDate) {
      throw createValidationError("Tanggal target tidak valid");
    }
    sanitizedData.tanggalTarget = validDate;
  }

  return await FinancialGoal.findOneAndUpdate(
    { _id: goalId, userId },
    { $set: sanitizedData },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );
};

// ===============================
// RECORD CONTRIBUTION (SETOR / TARIK ATOMIK)
// ===============================
const recordContribution = async (goalId, userId, payload) => {
  if (
    !mongoose.Types.ObjectId.isValid(goalId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return null;
  }

  const tipe = payload?.tipe;
  const nominal = payload?.nominal;
  const rawCatatan = payload?.catatan;
  const rawTanggal = payload?.tanggal;

  if (tipe !== "Setor" && tipe !== "Tarik") {
    throw createValidationError("Tipe transaksi tabungan harus Setor atau Tarik");
  }

  if (typeof nominal !== "number" || !Number.isFinite(nominal) || nominal <= 0) {
    throw createValidationError("Nominal harus berupa angka positif lebih dari 0");
  }

  if (rawCatatan !== undefined && rawCatatan !== null && typeof rawCatatan !== "string") {
    throw createValidationError("Catatan harus berupa teks");
  }

  let tanggal = new Date();
  if (rawTanggal !== undefined && rawTanggal !== null) {
    const validDate = toValidDate(rawTanggal);
    if (!validDate) {
      throw createValidationError("Tanggal transaksi tabungan tidak valid");
    }
    tanggal = validDate;
  }

  const session = await mongoose.startSession();
  let result = null;

  try {
    await session.withTransaction(async () => {
      let updatedGoal = null;

      if (tipe === "Setor") {
        updatedGoal = await FinancialGoal.findOneAndUpdate(
          { _id: goalId, userId },
          { $inc: { tabunganTerkumpul: nominal } },
          {
            returnDocument: "after",
            runValidators: true,
            session,
          }
        );

        if (!updatedGoal) {
          result = null;
          return;
        }
      } else {
        // Cek kepemilikan terlebih dahulu agar bisa membedakan 404 (tidak ada) vs 400 (saldo kurang)
        const existingGoal = await FinancialGoal.findOne({
          _id: goalId,
          userId,
        }).session(session);

        if (!existingGoal) {
          result = null;
          return;
        }

        // Filter tabunganTerkumpul: { $gte: nominal } mencegah saldo negatif saat request bersamaan
        updatedGoal = await FinancialGoal.findOneAndUpdate(
          {
            _id: goalId,
            userId,
            tabunganTerkumpul: { $gte: nominal },
          },
          { $inc: { tabunganTerkumpul: -nominal } },
          {
            returnDocument: "after",
            runValidators: true,
            session,
          }
        );

        if (!updatedGoal) {
          throw createValidationError(
            "Saldo tabungan tidak mencukupi untuk penarikan ini"
          );
        }
      }

      const contribution = new GoalContribution({
        userId,
        goalId,
        tipe,
        nominal,
        catatan: typeof rawCatatan === "string" ? rawCatatan.trim() : "",
        tanggal,
      });

      const savedContribution = await contribution.save({ session });
      result = { goal: updatedGoal, contribution: savedContribution };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

// ===============================
// GET CONTRIBUTION HISTORY BY GOAL & USER
// ===============================
const getContributionsByGoalAndUser = async (goalId, userId) => {
  if (
    !mongoose.Types.ObjectId.isValid(goalId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return [];
  }

  return await GoalContribution.find({ goalId, userId }).sort({
    tanggal: -1,
    createdAt: -1,
  });
};

// ===============================
// DELETE GOAL + ALL CONTRIBUTIONS (ATOMIC CASCADE)
// ===============================
const deleteGoalByIdAndUser = async (goalId, userId) => {
  if (
    !mongoose.Types.ObjectId.isValid(goalId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return null;
  }

  const session = await mongoose.startSession();
  let deletedGoal = null;

  try {
    await session.withTransaction(async () => {
      deletedGoal = await FinancialGoal.findOneAndDelete(
        { _id: goalId, userId },
        { session }
      );

      if (!deletedGoal) {
        return;
      }

      await GoalContribution.deleteMany({ goalId, userId }, { session });
    });

    return deletedGoal;
  } finally {
    await session.endSession();
  }
};

export default {
  saveGoal,
  getGoalsByUserId,
  getGoalByIdAndUser,
  updateGoalByIdAndUser,
  recordContribution,
  getContributionsByGoalAndUser,
  deleteGoalByIdAndUser,
};