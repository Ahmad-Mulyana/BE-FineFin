import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";

// Daftar field transaksi yang boleh ditulis oleh pengguna
const ALLOWED_TRANSACTION_FIELDS = [
  "namaTransaksi",
  "nominal",
  "kategori",
  "tipeTransaksi",
  "metodePembayaran",
  "tanggal",
];

// Menyaring object input agar hanya field yang diizinkan yang lolos
const pickAllowedTransactionFields = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {};
  }

  const sanitized = {};
  for (const field of ALLOWED_TRANSACTION_FIELDS) {
    if (Object.hasOwn(data, field) && data[field] !== undefined) {
      sanitized[field] = data[field];
    }
  }
  return sanitized;
};

// ===============================
// SAVE TRANSACTION
// ===============================
const saveTransaction = async (transactionData) => {
  const sanitizedData = pickAllowedTransactionFields(transactionData);
  const newRecord = new Transaction({
    ...sanitizedData,
    userId: transactionData?.userId,
  });
  return await newRecord.save();
};

// ===============================
// GET TRANSACTION LIST
// ===============================
const getTransactionsByUserId = async (userId, startDate, endDate) => {
  const query = { userId };

  if (startDate && endDate) {
    query.tanggal = {
      $gte: startDate,
      $lt: endDate,
    };
  } else if (startDate) {
    query.tanggal = {
      $gte: startDate,
    };
  }

  return await Transaction.find(query).sort({ tanggal: -1 });
};

// ===============================
// TOTAL PEMASUKAN TAMBAHAN
// (Tidak termasuk gaji onboarding)
// ===============================
const getAdditionalIncomeSummary = async (userId, startDate, endDate) => {
  const match = {
    userId: new mongoose.Types.ObjectId(userId),
    tipeTransaksi: "Pemasukan",
  };

  if (startDate && endDate) {
    match.tanggal = {
      $gte: startDate,
      $lt: endDate,
    };
  } else if (startDate) {
    match.tanggal = {
      $gte: startDate,
    };
  }

  const result = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        total: { $sum: "$nominal" },
      },
    },
  ]);

  return result.length ? result[0].total : 0;
};

// ===============================
// TOTAL PENGELUARAN
// ===============================
const getExpenseSummary = async (userId, startDate, endDate) => {
  const match = {
    userId: new mongoose.Types.ObjectId(userId),
    tipeTransaksi: "Pengeluaran",
  };

  if (startDate && endDate) {
    match.tanggal = {
      $gte: startDate,
      $lt: endDate,
    };
  } else if (startDate) {
    match.tanggal = {
      $gte: startDate,
    };
  }

  const result = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        total: { $sum: "$nominal" },
      },
    },
  ]);

  return result.length ? result[0].total : 0;
};

// ===============================
// PIE CHART
// TOTAL PENGELUARAN PER KATEGORI
// ===============================
const getExpenseCategorySummary = async (userId, startDate, endDate) => {
  const match = {
    userId: new mongoose.Types.ObjectId(userId),
    tipeTransaksi: "Pengeluaran",
  };

  if (startDate && endDate) {
    match.tanggal = {
      $gte: startDate,
      $lt: endDate,
    };
  } else if (startDate) {
    match.tanggal = {
      $gte: startDate,
    };
  }

  return await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$kategori",
        total: { $sum: "$nominal" },
      },
    },
    {
      $project: {
        _id: 0,
        kategori: "$_id",
        total: 1,
      },
    },
    {
      $sort: { total: -1 },
    },
  ]);
};

// ===============================
// DELETE TRANSACTION
// ===============================
const deleteTransactionByIdAndUser = async (transactionId, userId) => {
  if (
    !mongoose.Types.ObjectId.isValid(transactionId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return null;
  }

  return await Transaction.findOneAndDelete({
    _id: transactionId,
    userId,
  });
};

// ===============================
// UPDATE TRANSACTION
// ===============================
const updateTransactionByIdAndUser = async (
  transactionId,
  userId,
  updateData,
) => {
  if (
    !mongoose.Types.ObjectId.isValid(transactionId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return null;
  }

  const sanitizedData = pickAllowedTransactionFields(updateData);

  if (Object.keys(sanitizedData).length === 0) {
    const error = new Error(
      "Validasi: Tidak ada field valid yang dapat diperbarui (userId tidak boleh diubah)",
    );
    error.statusCode = 400;
    throw error;
  }

  return await Transaction.findOneAndUpdate(
    {
      _id: transactionId,
      userId: userId,
    },
    { $set: sanitizedData },
    {
      returnDocument: "after", // mengembalikan dokumen terbaru setelah diupdate
      runValidators: true, // tetap menjalankan validasi schema
    },
  );
};

// ===============================
// TOTAL PENGELUARAN PER KATEGORI
// (Sprint 2 - Budget Planner)
// ===============================
const getExpenseTotalByCategory = async (
  userId,
  kategori,
  startDate,
  endDate,
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return 0;
  }

  const normalizedCategory =
    typeof kategori === "string" ? kategori.trim() : "";
  if (!normalizedCategory) {
    return 0;
  }

  const match = {
    userId: new mongoose.Types.ObjectId(userId),
    tipeTransaksi: "Pengeluaran",
    kategori: normalizedCategory,
  };

  if (startDate !== undefined && startDate !== null) {
    const start = startDate instanceof Date ? startDate : new Date(startDate);
    if (!Number.isFinite(start.getTime())) {
      const error = new Error("Validasi: Tanggal awal periode tidak valid");
      error.statusCode = 400;
      throw error;
    }
    match.tanggal = { $gte: start };
  }

  if (endDate !== undefined && endDate !== null) {
    const end = endDate instanceof Date ? endDate : new Date(endDate);
    if (!Number.isFinite(end.getTime())) {
      const error = new Error("Validasi: Tanggal akhir periode tidak valid");
      error.statusCode = 400;
      throw error;
    }
    match.tanggal = { ...match.tanggal, $lt: end };
  }

  if (
    match.tanggal?.$gte &&
    match.tanggal?.$lt &&
    match.tanggal.$lt.getTime() <= match.tanggal.$gte.getTime()
  ) {
    const error = new Error(
      "Validasi: Tanggal akhir periode harus lebih besar dari tanggal awal",
    );
    error.statusCode = 400;
    throw error;
  }

  const result = await Transaction.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        total: { $sum: "$nominal" },
      },
    },
  ]);

  return result.length ? result[0].total : 0;
};

export default {
  saveTransaction,
  getTransactionsByUserId,
  getAdditionalIncomeSummary,
  getExpenseSummary,
  getExpenseCategorySummary,
  getExpenseTotalByCategory,
  deleteTransactionByIdAndUser,
  updateTransactionByIdAndUser,
};