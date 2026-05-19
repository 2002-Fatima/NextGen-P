import express from "express";
import {
  getAllUsers,
  getCurrentUserProfile,
  updateCurrentUserProfile,
  deleteUserById,
  getUserById,
  updateUserById,
  syncUser,
} from "../controllers/userController.js";

import { verifyFirebaseToken, adminOnly } from "../middlewares/verifyFirebaseToken.js";

const router = express.Router();

// User sync route (protected by Firebase token)
router.post("/sync", verifyFirebaseToken, syncUser);

// Profile routes (protected by Firebase token)
router
  .route("/profile")
  .get(verifyFirebaseToken, getCurrentUserProfile)
  .put(verifyFirebaseToken, updateCurrentUserProfile);

// Admin routes (protected by Firebase token and admin role)
router.get("/", verifyFirebaseToken, adminOnly, getAllUsers);
router
  .route("/:id")
  .get(verifyFirebaseToken, adminOnly, getUserById)
  .put(verifyFirebaseToken, adminOnly, updateUserById)
  .delete(verifyFirebaseToken, adminOnly, deleteUserById);

export default router;
