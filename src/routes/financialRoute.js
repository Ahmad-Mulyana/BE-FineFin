// routes/financialRoutes.js
import express from 'express';
import { createOnboarding } from '../controllers/onboardingController.js';
import { protect } from '../middlewares/authMiddleware.js'; 

const router = express.Router();

// Mengunci endpoint agar hanya user login yang bisa isi
router.post('/', protect, createOnboarding);

export default router; // Pakai export default