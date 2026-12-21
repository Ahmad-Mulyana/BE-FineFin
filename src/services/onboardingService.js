// src/services/onboardingService.js
import onboardingRepository from "../repositories/onboardingRepository.js";
import User from "../models/userModel.js";
import AppError from "../utils/AppError.js";

const TOTAL_QUESTIONS = 5;
const ALLOWED_ANSWER_VALUES = [1, 2, 3];

const onBoarding = async (userId, data) => {
  const { impian, financialProfile, riskProfile } = data;

  if (!financialProfile || typeof financialProfile !== "object") {
    throw new AppError("Data profil keuangan wajib diisi", 400);
  }

  const pemasukan = Number(financialProfile.pemasukan);
  if (isNaN(pemasukan) || pemasukan <= 0) {
    throw new AppError("Pemasukan bulanan harus berupa angka positif!", 400);
  }

  const tanggalGajian = Number(financialProfile.tanggalGajian);
  if (!Number.isInteger(tanggalGajian) || tanggalGajian < 1 || tanggalGajian > 31) {
    throw new AppError("Tanggal gajian harus berada di antara 1 sampai 31!", 400);
  }

  // Validasi ketat 5 jawaban kuesioner profil risiko
  if (!Array.isArray(riskProfile) || riskProfile.length !== TOTAL_QUESTIONS) {
    throw new AppError(`Kuesioner profil risiko wajib berisi tepat ${TOTAL_QUESTIONS} jawaban!`, 400);
  }

  const isAllAnswersValid = riskProfile.every(
    (nilai) => Number.isInteger(nilai) && ALLOWED_ANSWER_VALUES.includes(nilai)
  );
  if (!isAllAnswersValid) {
    throw new AppError("Nilai jawaban kuesioner profil risiko tidak valid!", 400);
  }

  // 1. LOGIKA SKORING RISIKO
  const riskScore = riskProfile.reduce((total, angka) => total + angka, 0);
  let riskCategory = "Konservatif";

  if (riskScore >= 9 && riskScore <= 12) {
    riskCategory = "Moderat";
  } else if (riskScore >= 13) {
    riskCategory = "Agresif";
  }

  // 2. MAPPING & KIRIM KE REPOSITORY
  const newProfile = await onboardingRepository.createOnboarding({
    userId,
    pemasukan,
    tanggalGajian,
    tagihanNama: financialProfile.tagihan?.nama || "",
    tagihanNominal: Number(financialProfile.tagihan?.nominal || 0),
    cicilanNama: financialProfile.cicilan?.nama || "",
    cicilanNominal: Number(financialProfile.cicilan?.nominal || 0),
    targetTabungan: Number(financialProfile.targetTabungan || 0),
    impian: impian || "",
    riskScore,
    riskCategory,
  });

  // 3. UPDATE STATUS isOnboarded DI TABEL USER
  await User.findByIdAndUpdate(userId, { isOnboarded: true });

  return { newProfile, riskCategory };
};

export default { onBoarding };