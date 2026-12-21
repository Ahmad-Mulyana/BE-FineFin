import transactionRepository from "../repositories/transactionRepository.js";
import FinancialProfile from "../models/financialProfile.js";
import AppError from "../utils/AppError.js";
import { getPaydayCycleRange } from "../utils/paydayCycle.js";

const addTransaction = async (userId, data) => {
  const {
    namaTransaksi,
    tipeTransaksi,
    nominal,
    kategori,
    metodePembayaran,
    tanggal,
  } = data;

  if (!namaTransaksi || !tipeTransaksi || nominal === undefined || !kategori || !metodePembayaran || !tanggal) {
    throw new AppError("Semua kolom transaksi wajib diisi!", 400);
  }

  const parsedNominal = Number(nominal);
  if (isNaN(parsedNominal) || parsedNominal <= 0) {
    throw new AppError("Nominal transaksi harus berupa angka positif!", 400);
  }

  if (!["Pemasukan", "Pengeluaran"].includes(tipeTransaksi)) {
    throw new AppError("Tipe transaksi harus 'Pemasukan' atau 'Pengeluaran'!", 400);
  }

  return await transactionRepository.saveTransaction({
    userId,
    namaTransaksi,
    tipeTransaksi,
    nominal: parsedNominal,
    kategori,
    metodePembayaran,
    tanggal,
  });
};

const getTransactions = async (userId) => {
  if (!userId) {
    throw new AppError("User ID tidak ditemukan!", 401);
  }

  const profile = await FinancialProfile.findOne({ userId });
  const { startDate, endDate } = getPaydayCycleRange(profile?.tanggalGajian || 1);

  return await transactionRepository.getTransactionsByUserId(userId, startDate, endDate);
};

const deleteTransaction = async (transactionId, userId) => {
  if (!transactionId) {
    throw new AppError("ID transaksi tidak valid!", 400);
  }

  const deletedRecord = await transactionRepository.deleteTransactionByIdAndUser(transactionId, userId);
  if (!deletedRecord) {
    throw new AppError("Data transaksi tidak ditemukan atau akses ditolak!", 404);
  }

  return deletedRecord;
};

const editTransaction = async (transactionId, userId, updateData) => {
  if (!transactionId) {
    throw new AppError("ID transaksi tidak valid!", 400);
  }

  if (updateData.nominal !== undefined) {
    const parsedNominal = Number(updateData.nominal);
    if (isNaN(parsedNominal) || parsedNominal <= 0) {
      throw new AppError("Nominal transaksi harus berupa angka positif!", 400);
    }
    updateData.nominal = parsedNominal;
  }

  if (updateData.tipeTransaksi && !["Pemasukan", "Pengeluaran"].includes(updateData.tipeTransaksi)) {
    throw new AppError("Tipe transaksi harus 'Pemasukan' atau 'Pengeluaran'!", 400);
  }

  const updatedRecord = await transactionRepository.updateTransactionByIdAndUser(
    transactionId,
    userId,
    updateData
  );

  if (!updatedRecord) {
    throw new AppError("Data transaksi tidak ditemukan atau akses ditolak!", 404);
  }

  return updatedRecord;
};

const getTransactionSummary = async (userId) => {
  if (!userId) {
    throw new AppError("User ID tidak ditemukan!", 401);
  }

  const profile = await FinancialProfile.findOne({ userId });
  const salary = profile?.pemasukan || 0;
  const { startDate, endDate } = getPaydayCycleRange(profile?.tanggalGajian || 1);

  const [transactionsInCycle, expense, categories] = await Promise.all([
    transactionRepository.getTransactionsByUserId(userId, startDate, endDate),
    transactionRepository.getExpenseSummary(userId, startDate, endDate),
    transactionRepository.getExpenseCategorySummary(userId, startDate, endDate),
  ]);

  // Cegah gaji onboarding dihitung dua kali jika user juga mencatat pemasukan berkategori "Gaji"
  const additionalIncome = transactionsInCycle
    .filter(
      (trx) =>
        trx.tipeTransaksi === "Pemasukan" &&
        !(salary > 0 && trx.kategori?.trim().toLowerCase() === "gaji")
    )
    .reduce((sum, trx) => sum + trx.nominal, 0);

  // Perhitungkan tagihan & cicilan tetap tanpa mengurangi dua kali jika sudah dicatat sebagai transaksi pengeluaran
  const totalObligations = (profile?.tagihanNominal || 0) + (profile?.cicilanNominal || 0);
  const paidObligations = categories
    .filter((cat) => ["tagihan", "cicilan"].includes(cat.kategori?.trim().toLowerCase()))
    .reduce((sum, cat) => sum + cat.total, 0);
  const unpaidObligations = Math.max(0, totalObligations - paidObligations);

  const income = salary + additionalIncome;
  const balance = income - expense - unpaidObligations;

  return {
    income,
    expense,
    obligations: totalObligations,
    unpaidObligations,
    balance,
    categories,
  };
};

export default {
  addTransaction,
  getTransactions,
  deleteTransaction,
  editTransaction,
  getTransactionSummary,
};