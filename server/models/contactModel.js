import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    subject: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['unread', 'read', 'replied', 'archived'],
      default: 'unread',
    },
    replies: [{
      message: { type: String, required: true },
      repliedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      repliedAt: { type: Date, default: Date.now },
    }],
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    category: {
      type: String,
      enum: ['general', 'support', 'complaint', 'suggestion', 'other'],
      default: 'general',
    },
    attachments: [{
      filename: String,
      path: String,
      size: Number,
      mimetype: String,
    }],
    phone: {
      type: String,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

// Index for better search performance
contactSchema.index({ status: 1, createdAt: -1 });
contactSchema.index({ email: 1 });
contactSchema.index({ category: 1 });

const Contact = mongoose.model('Contact', contactSchema);

export default Contact; 