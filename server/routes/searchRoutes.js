import express from "express";
const router = express.Router();
import { verifyFirebaseToken, adminOnly } from "../middlewares/verifyFirebaseToken.js";
import {
  searchProducts,
  getSearchSuggestions,
  getSearchHistory,
  saveSearchTerm,
  getPopularSearches,
  getSearchAnalytics,
} from "../controllers/searchController.js";

// Public routes
router.get("/products", searchProducts);
router.get("/suggestions", getSearchSuggestions);
router.get("/popular", getPopularSearches);

// Protected routes
router.get("/history", verifyFirebaseToken, getSearchHistory);
router.post("/history", verifyFirebaseToken, saveSearchTerm);

// Admin routes
router.get("/analytics", verifyFirebaseToken, adminOnly, getSearchAnalytics);

export default router; 