import express from "express";
const router = express.Router();
import { createDeal, getDeals, getDealById, updateDeal, deleteDeal } from "../controllers/dealController.js";
import { verifyFirebaseToken, adminOnly } from "../middlewares/verifyFirebaseToken.js";

// Public GET routes
router.get('/', getDeals);
router.get('/:id', getDealById);

// Admin-only routes
router.post('/', verifyFirebaseToken, adminOnly, createDeal);
router.put('/:id', verifyFirebaseToken, adminOnly, updateDeal);
router.delete('/:id', verifyFirebaseToken, adminOnly, deleteDeal);

export default router;