import express from "express";
import {
  createCategory,
  updateCategory,
  removeCategory,
  listCategory,
  readCategory,
  getCategoryBySlug,
  getCategoryTree,
} from "../controllers/categoryController.js";
import {verifyFirebaseToken , adminOnly } from "../middlewares/verifyFirebaseToken.js";

const router = express.Router();

// Public routes
router.get("/", listCategory); // Now: GET /api/categories
router.get("/slug/:slug", getCategoryBySlug); // GET /api/categories/slug/:slug
router.get("/tree", getCategoryTree); // GET /api/categories/tree
router.get("/:id", readCategory); // Now: GET /api/categories/:id

// adminOnly verifyFirebaseTokened routes
router.post("/", verifyFirebaseToken, adminOnly, createCategory); // POST /api/categories
router.put("/:id", verifyFirebaseToken, adminOnly, updateCategory); // PUT /api/categories/:id
router.delete("/:id", verifyFirebaseToken, adminOnly, removeCategory); // DELETE /api/categories/:id

export default router;
