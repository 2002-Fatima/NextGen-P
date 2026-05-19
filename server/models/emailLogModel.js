import mongoose from 'mongoose';

const emailLogSchema = new mongoose.Schema({
  to: { type: String, required: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ['sent', 'failed'], required: true },
  sentAt: { type: Date, default: Date.now },
  error: { type: String },
  meta: { type: Object }, // For any extra info (optional)
}, {
  timestamps: true,
});

const EmailLog = mongoose.model('EmailLog', emailLogSchema);

export default EmailLog; 