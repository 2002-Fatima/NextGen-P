import Deal from '../models/dealModel.js';
import Product from "../models/productModel.js";

// Create a new deal
 const createDeal = async (req, res) => {
  try {
    const { title, type, products, discountType, discountValue, startDate, endDate, isVisible } = req.body;
    if (!title || !type || !products || !discountType || !discountValue || !startDate || !endDate) {
      return res.status(400).json({ message: 'All required fields must be provided.' });
    }
    const deal = await Deal.create({ title, type, products, discountType, discountValue, startDate, endDate, isVisible });
    res.status(201).json(deal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all deals (with optional filters)
const getDeals = async (req, res) => {
  try {
    const { type, active } = req.query;
    let filter = {};
    if (type) filter.type = type;
    if (active === 'true') {
      const now = new Date();
      filter.startDate = { $lte: now };
      filter.endDate = { $gte: now };
      filter.isVisible = true;
    }
    const deals = await Deal.find(filter).populate('products');
    res.json(deals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get deal by ID
const getDealById = async (req, res) => {
  try {
    const deal = await Deal.findById(req.params.id).populate('products');
    if (!deal) return res.status(404).json({ message: 'Deal not found' });
    res.json(deal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update deal
const updateDeal = async (req, res) => {
  try {
    const deal = await Deal.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!deal) return res.status(404).json({ message: 'Deal not found' });
    res.json(deal);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete deal
const deleteDeal = async (req, res) => {
  try {
    const deal = await Deal.findByIdAndDelete(req.params.id);
    if (!deal) return res.status(404).json({ message: 'Deal not found' });
    res.json({ message: 'Deal deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}; 
export {createDeal , getDeals , getDealById, updateDeal , deleteDeal};