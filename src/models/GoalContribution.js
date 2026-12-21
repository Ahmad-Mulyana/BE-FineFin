import mongoose from "mongoose";

const isValidDate = (value) =>
  value instanceof Date && Number.isFinite(value.getTime());

const goalContributionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "userId wajib diisi"],
    },

    goalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FinancialGoal",
      required: [true, "goalId wajib diisi"],
    },

    tipe: {
      type: String,
      required: [true, "Tipe transaksi tabungan wajib diisi"],
      enum: {
        values: ["Setor", "Tarik"],
        message: "Tipe transaksi tabungan harus Setor atau Tarik",
      },
    },

    nominal: {
      type: Number,
      required: [true, "Nominal wajib diisi"],
      validate: {
        validator: (value) =>
          typeof value === "number" && Number.isFinite(value) && value > 0,
        message: "Nominal harus berupa angka positif lebih dari 0",
      },
    },

    catatan: {
      type: String,
      trim: true,
      maxlength: [150, "Catatan maksimal 150 karakter"],
      default: "",
    },

    tanggal: {
      type: Date,
      required: [true, "Tanggal transaksi tabungan wajib diisi"],
      default: Date.now,
      validate: {
        validator: isValidDate,
        message: "Tanggal transaksi tabungan tidak valid",
      },
    },
  },
  {
    timestamps: true,
  }
);

// Mempercepat query riwayat tabungan untuk target tertentu milik user (terbaru di atas)
goalContributionSchema.index({ userId: 1, goalId: 1, tanggal: -1 });

const GoalContribution = mongoose.model(
  "GoalContribution",
  goalContributionSchema
);

export default GoalContribution;