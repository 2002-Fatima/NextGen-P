import express from "express";
import formidable from "express-formidable";
const router = express.Router();

// controllers
import {
  addProduct,
  updateProductDetails,
  removeProduct,
  fetchProducts,
  fetchProductById,
  fetchAllProducts,
  addProductReview,
  updateProductReview,
  deleteProductReview,
  getProductReviews,
  voteReviewHelpful,
  moderateReview,
  fetchTopProducts,
  fetchNewProducts,
  filterProducts,
  searchProducts,
} from "../controllers/productController.js";
import { verifyFirebaseToken, adminOnly } from "../middlewares/verifyFirebaseToken.js";
import checkId from "../middlewares/checkId.js";

router
  .route("/")
  .get(fetchProducts)
  .post(verifyFirebaseToken, adminOnly, addProduct);

router.route("/allproducts").get(fetchAllProducts);

// Review routes
router.route("/:productId/reviews")
  .get(getProductReviews)
  .post(verifyFirebaseToken, checkId, addProductReview);

router.route("/:productId/reviews/:reviewId")
  .put(verifyFirebaseToken, checkId, updateProductReview)
  .delete(verifyFirebaseToken, checkId, deleteProductReview);

router.route("/:productId/reviews/:reviewId/vote")
  .post(verifyFirebaseToken, checkId, voteReviewHelpful);

// adminOnly review moderation
router.route("/:productId/reviews/:reviewId/moderate")
  .post(verifyFirebaseToken, adminOnly, checkId, moderateReview);

router.get("/top", fetchTopProducts);
router.get("/new", fetchNewProducts);

router
  .route("/:id")
  .get(fetchProductById)
  .put(verifyFirebaseToken, adminOnly, updateProductDetails)
  .delete(verifyFirebaseToken, adminOnly, removeProduct);

router.route("/filtered-products").post(filterProducts);

router.route('/search').get(searchProducts);

export default router;
