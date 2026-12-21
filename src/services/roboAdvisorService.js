import transactionService from "./transactionService.js";
import FinancialProfile from "../models/financialProfile.js";
import AppError from "../utils/AppError.js";

const generateProjection = async (userId) => {
  const profile = await FinancialProfile.findOne({ userId });
  if (!profile) {
    throw new AppError("User belum mengisi form Onboarding/Profil Risiko.", 400);
  }

  const summary = await transactionService.getTransactionSummary(userId);
  const surplus = summary.balance;

  if (surplus <= 0) {
    return {
      status: surplus === 0 ? "Kuning" : "Merah",
      message:
        surplus === 0
          ? "Keuanganmu pas-pasan bulan ini. Yuk coba evaluasi pengeluaran tersier."
          : "Defisit! Pengeluaran dan kewajibanmu lebih besar dari pemasukan.",
      surplus,
      recommendation: null,
      projection: [],
    };
  }

  let ratePerYear = 0.05;
  let instrumentName = "Reksadana Pasar Uang (RDPU)";
  let instrumentDesc = "Risiko sangat rendah, cocok untuk dana darurat dan menjaga nilai uangmu.";

  switch (profile.riskCategory.toLowerCase()) {
    case "moderat":
      ratePerYear = 0.07;
      instrumentName = "SBN Retail / Obligasi FR";
      instrumentDesc = "Risiko menengah dengan imbal hasil tetap yang dijamin negara, cocok untuk 1-3 tahun.";
      break;
    case "agresif":
      ratePerYear = 0.12;
      instrumentName = "Reksadana Campuran / Saham";
      instrumentDesc = "Risiko tinggi dengan potensi imbal hasil maksimal, cocok untuk investasi jangka panjang (>5 tahun).";
      break;
  }

  const r = ratePerYear / 12;
  const P = surplus;
  const projection = [];

  for (let year = 1; year <= 5; year++) {
    const n = year * 12;
    const futureValue = P * ((Math.pow(1 + r, n) - 1) / r);
    const totalInvested = P * n;

    projection.push({
      year: `Tahun ${year}`,
      totalModal: Math.round(totalInvested),
      estimasiHasil: Math.round(futureValue),
    });
  }

  return {
    status: "Hijau",
    message: "Mantap! Ada sisa uang bulan ini setelah dikurangi pengeluaran dan kewajiban. Yuk investasikan!",
    surplus,
    recommendation: {
      instrument: instrumentName,
      description: instrumentDesc,
      expectedReturn: `${ratePerYear * 100}% per tahun`,
    },
    projection,
  };
};

export default {
  generateProjection,
};