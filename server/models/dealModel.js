import mongoose from "mongoose";

const dealSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, enum: ['hot', 'daily', 'sale'], required: true },
  products: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true }],
  discountType: { type: String, enum: ['percent', 'fixed'], required: true },
  discountValue: { type: Number, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  isVisible: { type: Boolean, default: true },
}, { timestamps: true });

const Deal = mongoose.model('Deal', dealSchema); 
export default Deal;