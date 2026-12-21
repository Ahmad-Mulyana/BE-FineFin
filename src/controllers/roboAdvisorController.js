import roboAdvisorService from "../services/roboAdvisorService.js";

export const getRoboAdvisor = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const result = await roboAdvisorService.generateProjection(userId);

    return res.status(200).json({
      success: true,
      message: "Data proyeksi Robo-Advisor berhasil ditarik!",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};