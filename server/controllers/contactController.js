import asyncHandler from '../middlewares/asyncHandler.js';
import Contact from '../models/contactModel.js';
import { sendEmail } from '../utils/emailService.js';

const allowedCategories = ['general', 'support', 'complaint', 'suggestion', 'other'];
const allowedPriorities = ['low', 'medium', 'high'];

// @desc    Submit contact form
// @route   POST /api/contact
// @access  Public
const submitContactForm = asyncHandler(async (req, res) => {
  const { name, email, subject, message, phone, category, priority } = req.body;
  const safeCategory = allowedCategories.includes(category) ? category : 'general';
  const safePriority = allowedPriorities.includes(priority) ? priority : 'medium';
  const contact = await Contact.create({
    name,
    email,
    subject,
    message,
    phone,
    category: safeCategory,
    priority: safePriority,
    status: 'unread',
  });
  if (contact) {
    try {
      await sendEmail({
        to: email,
        subject: 'Thank you for contacting us',
        message: `We have received your message and will get back to you soon.<br><br><strong>Subject:</strong> ${subject}<br><strong>Message:</strong> ${message}`,
        meta: { type: 'contact-confirmation', contactId: contact._id },
      });
      res.status(201).json({ message: 'Thank you for your message. We will get back to you soon!' });
    } catch (error) {
      res.status(201).json({ message: 'Thank you for your message. We will get back to you soon! (Email failed to send)' });
    }
  } else {
    res.status(400);
    throw new Error('Invalid contact data');
  }
});

// @desc    Get all contact submissions (admin only)
// @route   GET /api/contact
// @access  Private/Admin
const getContactSubmissions = asyncHandler(async (req, res) => {
  const contacts = await Contact.find({})
    .sort({ createdAt: -1 })
    .populate('replies.repliedBy', 'username email');
  res.json(contacts);
});

// Send reply to contact message (admin only)
const sendReply = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { reply } = req.body;
  const contact = await Contact.findById(messageId);
  if (!contact) {
    return res.status(404).json({ success: false, message: 'Contact message not found' });
  }
  try {
    await sendEmail({
      to: contact.email,
      subject: `Re: ${contact.subject}`,
      message: `<h2>Reply to your message</h2><p>${reply}</p><hr><p><strong>Subject:</strong> ${contact.subject}</p><p><strong>Message:</strong> ${contact.message}</p>`,
      meta: { type: 'admin-reply', contactId: contact._id, adminId: req.user?._id },
    });
    contact.status = 'replied';
    contact.repliedAt = new Date();
    contact.replies = contact.replies || [];
    contact.replies.push({ message: reply, repliedBy: req.user?._id, repliedAt: new Date() });
    await contact.save();
    res.status(200).json({ success: true, message: 'Reply sent successfully', replies: contact.replies });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to send reply email', error: error.message });
  }
});

// @desc    Mark a message as read
// @route   PUT /api/contact/:id/read
// @access  Private/Admin
const markAsRead = asyncHandler(async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found",
      });
    }

    contact.status = "read";
    await contact.save();

    res.status(200).json({
      success: true,
      message: "Message marked as read",
    });
  } catch (error) {
    console.error("Error marking message as read:", error);
    res.status(500).json({
      success: false,
      message: "Failed to mark message as read",
      error: error.message,
    });
  }
});

// @desc    Get count of unread messages
// @route   GET /api/contact/unread/count
// @access  Private/Admin
const getUnreadCount = asyncHandler(async (req, res) => {
  try {
    const count = await Contact.countDocuments({ status: "unread" });
    res.status(200).json({
      success: true,
      count,
    });
  } catch (error) {
    console.error("Error getting unread count:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get unread count",
      error: error.message,
    });
  }
});

// @desc    Delete a contact message
// @route   DELETE /api/contact/:id
// @access  Private/Admin
const deleteMessage = asyncHandler(async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact message not found",
      });
    }

    await Contact.deleteOne({ _id: contact._id });

    res.status(200).json({
      success: true,
      message: "Message deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting message:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete message",
      error: error.message,
    });
  }
});

// @desc    Get all contact messages for the authenticated user
// @route   GET /api/contact/my
// @access  Private
const getUserContactMessages = asyncHandler(async (req, res) => {
  const userEmail = req.user?.email;
  if (!userEmail) return res.status(401).json({ message: 'Unauthorized' });
  const contacts = await Contact.find({ email: userEmail })
    .sort({ createdAt: -1 })
    .populate('replies.repliedBy', 'username email');
  res.json(contacts);
});

export { submitContactForm, getContactSubmissions, sendReply, markAsRead, getUnreadCount, deleteMessage, getUserContactMessages }; 