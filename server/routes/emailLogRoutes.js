import express from 'express';
import { getEmailLogs, resendEmailById } from '../controllers/emailLogController.js';
import { verifyFirebaseToken, adminOnly } from '../middlewares/verifyFirebaseToken.js';

const router = express.Router();

router.get('/', verifyFirebaseToken, adminOnly, getEmailLogs);
router.post('/:id/resend', verifyFirebaseToken, adminOnly, resendEmailById);

export default router; 