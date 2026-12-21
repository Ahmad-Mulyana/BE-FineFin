import budgetService from "../services/budgetService.js";

export const createBudget = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const newBudget = await budgetService.createBudget(userId, req.body);

    return res.status(201).json({
      success: true,
      message: "Anggaran kategori berhasil ditambahkan!",
      data: newBudget,
    });
  } catch (error) {
    return next(error);
  }
};

export const getBudgets = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const result = await budgetService.getBudgets(userId, req.query);

    return res.status(200).json({
      success: true,
      message: "Data anggaran berhasil diambil!",
      data: result.budgets,
      summary: result.summary,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateBudget = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const budgetId = req.params.id;
    const updatedBudget = await budgetService.updateBudget(
      budgetId,
      userId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Anggaran kategori berhasil diperbarui!",
      data: updatedBudget,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteBudget = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const budgetId = req.params.id;
    await budgetService.deleteBudget(budgetId, userId);

    return res.status(200).json({
      success: true,
      message: "Anggaran kategori berhasil dihapus!",
    });
  } catch (error) {
    return next(error);
  }
};