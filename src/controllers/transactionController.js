import transactionService from "../services/transactionService.js";

export const createTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const newTransaction = await transactionService.addTransaction(userId, req.body);

    return res.status(201).json({
      success: true,
      message: "Data transaksi berhasil ditambahkan!",
      data: newTransaction,
    });
  } catch (error) {
    return next(error);
  }
};

export const getTransactions = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const transactions = await transactionService.getTransactions(userId);

    return res.status(200).json({
      success: true,
      message: "Data riwayat transaksi berhasil diambil!",
      data: transactions,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const transactionId = req.params.id;

    await transactionService.deleteTransaction(transactionId, userId);

    return res.status(200).json({
      success: true,
      message: "Data transaksi berhasil dihapus!",
    });
  } catch (error) {
    return next(error);
  }
};

export const updateTransaction = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const transactionId = req.params.id;
    const { namaTransaksi, tipeTransaksi, nominal, kategori, metodePembayaran, tanggal } = req.body;

    // Whitelist field yang boleh diubah agar userId tidak bisa dimanipulasi
    const updateData = {};
    if (namaTransaksi !== undefined) updateData.namaTransaksi = namaTransaksi;
    if (tipeTransaksi !== undefined) updateData.tipeTransaksi = tipeTransaksi;
    if (nominal !== undefined) updateData.nominal = nominal;
    if (kategori !== undefined) updateData.kategori = kategori;
    if (metodePembayaran !== undefined) updateData.metodePembayaran = metodePembayaran;
    if (tanggal !== undefined) updateData.tanggal = tanggal;

    const updatedTransaction = await transactionService.editTransaction(
      transactionId,
      userId,
      updateData
    );

    return res.status(200).json({
      success: true,
      message: "Data transaksi berhasil diperbarui!",
      data: updatedTransaction,
    });
  } catch (error) {
    return next(error);
  }
};

export const getSummary = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const summary = await transactionService.getTransactionSummary(userId);

    return res.status(200).json({
      success: true,
      message: "Data ringkasan keuangan berhasil dihitung!",
      data: summary,
    });
  } catch (error) {
    return next(error);
  }
};