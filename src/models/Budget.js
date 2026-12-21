import mongoose from "mongoose";

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "userId wajib diisi"],
    },

    kategori: {
      type: String,
      required: [true, "Kategori pengeluaran wajib diisi"],
      trim: true,
      maxlength: [50, "Nama kategori maksimal 50 karakter"],
    },

    batasNominal: {
      type: Number,
      required: [true, "Batas nominal anggaran wajib diisi"],
      validate: {
        validator: (value) =>
          typeof value === "number" && Number.isFinite(value) && value > 0,
        message: "Batas nominal anggaran harus berupa angka positif lebih dari 0",
      },
    },

    periodeAwal: {
      type: Date,
      required: [true, "Periode awal anggaran wajib diisi"],
    },

    periodeAkhir: {
      type: Date,
      required: [true, "Periode akhir anggaran wajib diisi"],
      validate: {
        validator: function (value) {
          if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
            return false;
          }
          // Jika periodeAwal belum diisi, biarkan validator required pada periodeAwal yang melapor
          if (
            !(this.periodeAwal instanceof Date) ||
            !Number.isFinite(this.periodeAwal.getTime())
          ) {
            return true;
          }
          return value.getTime() > this.periodeAwal.getTime();
        },
        message: "Periode akhir harus lebih besar dari periode awal",
      },
    },
  },
  {
    timestamps: true,
  }
);

// Mencegah 1 user memiliki 2 anggaran dengan kategori & periode yang persis sama
budgetSchema.index(
  { userId: 1, kategori: 1, periodeAwal: 1, periodeAkhir: 1 },
  { unique: true }
);

const Budget = mongoose.model("Budget", budgetSchema);

export default Budget;