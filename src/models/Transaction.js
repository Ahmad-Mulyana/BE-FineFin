import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'userId wajib diisi']
  },

  namaTransaksi: {
    type: String,
    required: [true, 'Nama transaksi wajib diisi'],
    trim: true,
    maxlength: [100, 'Nama transaksi maksimal 100 karakter']
  },

  tipeTransaksi: {
    type: String,
    enum: {
      values: ['Pemasukan', 'Pengeluaran'],
      message: 'Tipe transaksi harus Pemasukan atau Pengeluaran'
    },
    required: [true, 'Tipe transaksi wajib diisi']
  },

  nominal: {
    type: Number,
    required: [true, 'Nominal wajib diisi'],
    min: [1, 'Nominal tidak boleh 0 atau negatif'],
    validate: {
      validator: (value) => typeof value === 'number' && Number.isFinite(value),
      message: 'Nominal harus berupa angka valid'
    }
  },

  kategori: {
    type: String,
    required: [true, 'Kategori wajib diisi'],
    trim: true
  },

  metodePembayaran: {
    type: String,
    required: [true, 'Metode pembayaran wajib diisi'],
    trim: true
  },

  tanggal: {
    type: Date,
    required: [true, 'Tanggal transaksi wajib diisi']
  }

}, {
  timestamps: true
});

// Compound Index: otomatis mempercepat query filter userId sekaligus urutan tanggal terbaru
transactionSchema.index({
    userId: 1,
    tanggal: -1
});

export default mongoose.model('Transaction', transactionSchema);