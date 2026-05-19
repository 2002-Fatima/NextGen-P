import EmailLog from '../models/emailLogModel.js';
import { sendEmail } from '../utils/emailService.js';
import asyncHandler from '../middlewares/asyncHandler.js';

// GET /api/email-logs?search=&status=&sort=
export const getEmailLogs = asyncHandler(async (req, res) => {
  const { search = '', status, sort = '-createdAt' } = req.query;
  const query = {};
  if (search) query.to = { $regex: search, $options: 'i' };
  if (status) query.status = status;
  const logs = await EmailLog.find(query).sort(sort);
  res.json(logs);
});

// POST /api/email-logs/:id/resend
export const resendEmailById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const log = await EmailLog.findById(id);
  if (!log) return res.status(404).json({ message: 'Email log not found' });
  if (log.status === 'sent') return res.status(400).json({ message: 'Email already sent successfully' });
  try {
    await sendEmail({
      to: log.to,
      subject: log.subject,
      message: log.message,
      meta: { ...log.meta, resentFromLogId: log._id },
    });
    log.status = 'sent';
    log.error = null;
    log.sentAt = new Date();
    await log.save();
    res.json({ message: 'Email resent successfully' });
  } catch (error) {
    log.status = 'failed';
    log.error = error.message;
    await log.save();
    res.status(500).json({ message: 'Failed to resend email', error: error.message });
  }
}); 