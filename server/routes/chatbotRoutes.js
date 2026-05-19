import express from "express";
import { getChatbotResponse } from "../controllers/chatbotController.js";

const router = express.Router();

router.route("/chat").post(getChatbotResponse);

export default router; 