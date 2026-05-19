import express from 'express';
import { 
  submitContactForm, 
  getContactSubmissions, 
  sendReply,
  markAsRead,
  getUnreadCount,
  deleteMessage,
  getUserContactMessages
} from '../controllers/contactController.js';
import { verifyFirebaseToken, adminOnly } from '../middlewares/verifyFirebaseToken.js';

const router = express.Router();

router.route('/')
  .post(submitContactForm)
  .get(verifyFirebaseToken, adminOnly, getContactSubmissions);

router.post('/:messageId/reply', verifyFirebaseToken, adminOnly, sendReply);
router.put('/:id/read', verifyFirebaseToken, adminOnly, markAsRead);
router.get('/unread/count', verifyFirebaseToken, adminOnly, getUnreadCount);
router.delete('/:id', verifyFirebaseToken, adminOnly, deleteMessage);
router.get('/my', verifyFirebaseToken, getUserContactMessages);

export default router; 