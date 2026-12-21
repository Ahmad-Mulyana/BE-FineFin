import onboardingService from "../services/onboardingService.js";
import AppError from "../utils/AppError.js";

export const createOnboarding = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { impian, financialProfile, riskProfile } = req.body;

    if (!financialProfile || !riskProfile) {
      throw new AppError("Data finansial dan profil risiko wajib diisi!", 400);
    }

    const result = await onboardingService.onBoarding(userId, {
      impian,
      financialProfile,
      riskProfile,
    });

    return res.status(201).json({
      success: true,
      message: `Kuesioner berhasil! Profil risiko Anda: ${result.riskCategory}`,
      data: result.newProfile,
    });
  } catch (error) {
    return next(error);
  }
};