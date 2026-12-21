import mongoose from "mongoose";

const isValidDate = (value) =>
  value instanceof Date && Number.isFinite(value.getTime());

const financialGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "userId wajib diisi"],
    },

    namaTujuan: {
      type: String,
      required: [true, "Nama tujuan wajib diisi"],
      trim: true,
      maxlength: [100, "Nama tujuan maksimal 100 karakter"],
    },

    nominalTarget: {
      type: Number,
      required: [true, "Nominal target wajib diisi"],
      validate: {
        validator: (value) =>
          typeof value === "number" && Number.isFinite(value) && value > 0,
        message: "Nominal target harus berupa angka positif lebih dari 0",
      },
    },

    tabunganTerkumpul: {
      type: Number,
      required: [true, "Nominal tabungan terkumpul wajib diisi"],
      default: 0,
      validate: {
        validator: (value) =>
          typeof value === "number" && Number.isFinite(value) && value >= 0,
        message: "Nominal tabungan terkumpul tidak boleh negatif",
      },
    },

    tanggalTarget: {
      type: Date,
      required: [true, "Tanggal target wajib diisi"],
      validate: {
        validator: isValidDate,
        message: "Tanggal target tidak valid",
      },
    },
  },
  {
    // createdAt otomatis berfungsi sebagai tanggal pembuatan target
    timestamps: true,
  }
);

// Mempercepat pengambilan daftar target milik user diurutkan berdasarkan tenggat terdekat
financialGoalSchema.index({ userId: 1, tanggalTarget: 1 });

const FinancialGoal = mongoose.model("FinancialGoal", financialGoalSchema);

export default FinancialGoal;