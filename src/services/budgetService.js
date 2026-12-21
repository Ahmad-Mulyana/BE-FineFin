import mongoose from "mongoose";
import budgetRepository from "../repositories/budgetRepository.js";
import transactionRepository from "../repositories/transactionRepository.js";
import FinancialProfile from "../models/financialProfile.js";
import AppError from "../utils/AppError.js";
import { getPaydayCycleRange } from "../utils/paydayCycle.js";

// Daftar kategori pengeluaran resmi pada FineFin
export const ALLOWED_EXPENSE_CATEGORIES = [
  "Makanan & Minuman",
  "Makanan",
  "Transportasi",
  "Tagihan",
  "Cicilan",
  "Belanja",
  "Hiburan",
  "Kesehatan",
  "Pendidikan",
  "Lainnya",
];

const validateAndNormalizeCategory = (kategori) => {
  if (typeof kategori !== "string" || kategori.trim() === "") {
    throw new AppError("Kategori pengeluaran wajib diisi!", 400);
  }

  const trimmed = kategori.trim();
  const matchedCategory = ALLOWED_EXPENSE_CATEGORIES.find(
    (item) => item.toLowerCase() === trimmed.toLowerCase()
  );

  if (!matchedCategory) {
    throw new AppError(
      `Kategori "${trimmed}" tidak valid. Pilih kategori pengeluaran yang tersedia pada FineFin!`,
      400
    );
  }

  return matchedCategory;
};

const validatePositiveNominal = (rawNominal) => {
  if (
    rawNominal === undefined ||
    rawNominal === null ||
    typeof rawNominal === "boolean" ||
    (typeof rawNominal === "string" && rawNominal.trim() === "")
  ) {
    throw new AppError("Batas nominal anggaran wajib diisi!", 400);
  }

  const parsedNominal = Number(rawNominal);
  if (!Number.isFinite(parsedNominal) || parsedNominal <= 0) {
    throw new AppError(
      "Batas nominal anggaran harus berupa angka positif lebih dari 0!",
      400
    );
  }

  return parsedNominal;
};

const parseValidDate = (value, fieldLabel) => {
  const date = value instanceof Date ? value : new Date(value);
  if (
    value === null ||
    value === undefined ||
    typeof value === "boolean" ||
    (typeof value === "string" && value.trim() === "") ||
    !Number.isFinite(date.getTime())
  ) {
    throw new AppError(`${fieldLabel} tidak valid!`, 400);
  }
  return date;
};

const resolveBudgetStatus = (persentase) => {
  if (persentase > 100) return "Melebihi Batas";
  if (persentase >= 80) return "Peringatan";
  return "Aman";
};

const enrichBudgetWithUsage = async (userId, budgetDoc) => {
  const budgetObj =
    typeof budgetDoc.toObject === "function" ? budgetDoc.toObject() : budgetDoc;

  const totalTerpakai = await transactionRepository.getExpenseTotalByCategory(
    userId,
    budgetObj.kategori,
    budgetObj.periodeAwal,
    budgetObj.periodeAkhir
  );

  const sisaAnggaran = budgetObj.batasNominal - totalTerpakai;
  const persentase =
    budgetObj.batasNominal > 0
      ? Number(((totalTerpakai / budgetObj.batasNominal) * 100).toFixed(2))
      : 0;

  return {
    ...budgetObj,
    totalTerpakai,
    sisaAnggaran,
    persentase,
    status: resolveBudgetStatus(persentase),
  };
};

const createBudget = async (userId, data) => {
  if (!userId) {
    throw new AppError("User ID tidak ditemukan!", 401);
  }

  const validKategori = validateAndNormalizeCategory(data?.kategori);
  // Terima batasNominal (utama) atau nominal (cadangan jika dikirim FE)
  const validNominal = validatePositiveNominal(
    data?.batasNominal !== undefined ? data.batasNominal : data?.nominal
  );

  let periodeAwal;
  let periodeAkhir;

  if (data?.periodeAwal !== undefined || data?.periodeAkhir !== undefined) {
    if (data?.periodeAwal === undefined || data?.periodeAkhir === undefined) {
      throw new AppError(
        "Periode awal dan periode akhir harus diisi bersamaan!",
        400
      );
    }
    periodeAwal = parseValidDate(data.periodeAwal, "Periode awal anggaran");
    periodeAkhir = parseValidDate(data.periodeAkhir, "Periode akhir anggaran");

    if (periodeAkhir.getTime() <= periodeAwal.getTime()) {
      throw new AppError(
        "Periode akhir harus lebih besar dari periode awal!",
        400
      );
    }
  } else {
    // Jika modal FE hanya mengirim kategori & nominal, pakai siklus gajian aktif user
    const profile = await FinancialProfile.findOne({ userId });
    const cycle = getPaydayCycleRange(profile?.tanggalGajian || 1);
    periodeAwal = cycle.startDate;
    periodeAkhir = cycle.endDate;
  }

  const existingBudget =
    await budgetRepository.getBudgetByUserCategoryAndPeriod(
      userId,
      validKategori,
      periodeAwal,
      periodeAkhir
    );

  if (existingBudget) {
    throw new AppError(
      `Anggaran untuk kategori "${validKategori}" pada periode ini sudah ada!`,
      409
    );
  }

  try {
    const createdBudget = await budgetRepository.saveBudget({
      userId,
      kategori: validKategori,
      batasNominal: validNominal,
      periodeAwal,
      periodeAkhir,
    });

    return await enrichBudgetWithUsage(userId, createdBudget);
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError(
        `Anggaran untuk kategori "${validKategori}" pada periode ini sudah ada!`,
        409
      );
    }
    throw error;
  }
};

const getBudgets = async (userId, query = {}) => {
  if (!userId) {
    throw new AppError("User ID tidak ditemukan!", 401);
  }

  const periodeAwal =
    query.periodeAwal !== undefined
      ? parseValidDate(query.periodeAwal, "Filter periode awal")
      : undefined;
  const periodeAkhir =
    query.periodeAkhir !== undefined
      ? parseValidDate(query.periodeAkhir, "Filter periode akhir")
      : undefined;

  const budgets = await budgetRepository.getBudgetsByUserId(
    userId,
    periodeAwal,
    periodeAkhir
  );

  const enrichedBudgets = await Promise.all(
    budgets.map((budget) => enrichBudgetWithUsage(userId, budget))
  );

  const totalAnggaran = enrichedBudgets.reduce(
    (sum, item) => sum + item.batasNominal,
    0
  );
  const totalTerpakai = enrichedBudgets.reduce(
    (sum, item) => sum + item.totalTerpakai,
    0
  );
  const totalSisaAnggaran = totalAnggaran - totalTerpakai;
  const persentaseTotal =
    totalAnggaran > 0
      ? Number(((totalTerpakai / totalAnggaran) * 100).toFixed(2))
      : 0;

  return {
    budgets: enrichedBudgets,
    summary: {
      totalAnggaran,
      totalTerpakai,
      totalSisaAnggaran,
      persentaseTotal,
      statusTotal: resolveBudgetStatus(persentaseTotal),
    },
  };
};

const updateBudget = async (budgetId, userId, data) => {
  if (!mongoose.Types.ObjectId.isValid(budgetId)) {
    throw new AppError("ID anggaran tidak valid!", 400);
  }

  const updatePayload = {};

  if (data?.kategori !== undefined) {
    updatePayload.kategori = validateAndNormalizeCategory(data.kategori);
  }

  const rawNominal =
    data?.batasNominal !== undefined ? data.batasNominal : data?.nominal;
  if (rawNominal !== undefined) {
    updatePayload.batasNominal = validatePositiveNominal(rawNominal);
  }

  if (data?.periodeAwal !== undefined) {
    updatePayload.periodeAwal = parseValidDate(
      data.periodeAwal,
      "Periode awal anggaran"
    );
  }

  if (data?.periodeAkhir !== undefined) {
    updatePayload.periodeAkhir = parseValidDate(
      data.periodeAkhir,
      "Periode akhir anggaran"
    );
  }

  if (Object.keys(updatePayload).length === 0) {
    throw new AppError(
      "Tidak ada data valid yang dikirim untuk diperbarui!",
      400
    );
  }

  try {
    const updatedBudget = await budgetRepository.updateBudgetByIdAndUser(
      budgetId,
      userId,
      updatePayload
    );

    if (!updatedBudget) {
      throw new AppError(
        "Data anggaran tidak ditemukan atau akses ditolak!",
        404
      );
    }

    return await enrichBudgetWithUsage(userId, updatedBudget);
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError(
        "Anggaran dengan kategori dan periode yang sama sudah ada!",
        409
      );
    }
    throw error;
  }
};

const deleteBudget = async (budgetId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(budgetId)) {
    throw new AppError("ID anggaran tidak valid!", 400);
  }

  const deletedBudget = await budgetRepository.deleteBudgetByIdAndUser(
    budgetId,
    userId
  );

  if (!deletedBudget) {
    throw new AppError(
      "Data anggaran tidak ditemukan atau akses ditolak!",
      404
    );
  }

  return deletedBudget;
};

export default {
  createBudget,
  getBudgets,
  updateBudget,
  deleteBudget,
};