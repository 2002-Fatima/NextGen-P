import dotenv from "dotenv";
import asyncHandler from "../middlewares/asyncHandler.js";
import Product from "../models/productModel.js";
import { HfInference } from '@huggingface/inference';

dotenv.config();

// Initialize Hugging Face (if API key is available)
const hf = process.env.HUGGINGFACE_API_KEY 
  ? new HfInference(process.env.HUGGINGFACE_API_KEY)
  : null;

// Enhanced rule-based responses
const getRuleBasedResponse = async (message, products) => {
  const userMessage = message.toLowerCase();
  
  // Enhanced greeting detection
  if (userMessage.match(/^(hi|hello|hey|greetings|good (morning|afternoon|evening))/i)) {
    return "Hello! Welcome to AISmartMall. How can I assist you today?";
  }

  // Enhanced product search with fuzzy matching
  if (userMessage.includes("product") || userMessage.includes("item") || 
      userMessage.includes("looking for") || userMessage.includes("find")) {
    const productName = extractProductName(userMessage);
    
    if (productName) {
      const matchingProducts = fuzzySearchProducts(products, productName);
      
      if (matchingProducts.length > 0) {
        return formatProductResponse(matchingProducts);
      } else {
        return "I couldn't find any products matching your search. Would you like to:\n" +
               "1. Try a different search term\n" +
               "2. Browse by category\n" +
               "3. See our featured products";
      }
    } else {
      return "What product are you looking for? You can search by name, category, or price range.";
    }
  }

  // Enhanced price questions
  if (userMessage.includes("price") || userMessage.includes("cost") || 
      userMessage.includes("how much") || userMessage.includes("expensive")) {
    const productName = extractProductName(userMessage);
    
    if (productName) {
      const product = fuzzyFindProduct(products, productName);
      if (product) {
        return `The price of ${product.name} is $${product.price}. ` +
               `It's in the ${product.category} category. ` +
               `Would you like to know more about this product?`;
      }
    }
    return "Which product's price would you like to know?";
  }

  // Enhanced category handling
  if (userMessage.includes("category") || userMessage.includes("type") || 
      userMessage.includes("kind")) {
    const categories = [...new Set(products.map(p => p.category))];
    return `We have products in these categories:\n${categories.map(c => `- ${c}`).join('\n')}\n` +
           `Which category interests you?`;
  }

  // Enhanced help system
  if (userMessage.includes("help") || userMessage.includes("what can you do")) {
    return "I can help you with:\n" +
           "1. Finding products by name, category, or price\n" +
           "2. Checking product prices and details\n" +
           "3. Browsing product categories\n" +
           "4. Order status and tracking\n" +
           "5. Return and refund information\n" +
           "6. General shopping assistance\n\n" +
           "What would you like help with?";
  }

  // Enhanced order status
  if ((userMessage.includes("order") && userMessage.includes("status")) || 
      userMessage.includes("track") || userMessage.includes("where is my order")) {
    return "To check your order status, you can:\n" +
           "1. Log in to your account\n" +
           "2. Use your order number\n" +
           "3. Contact our support team\n\n" +
           "How would you like to proceed?";
  }

  // Enhanced returns and refunds
  if (userMessage.includes("return") || userMessage.includes("refund") || 
      userMessage.includes("exchange")) {
    return "Our return policy:\n" +
           "1. 30-day return window\n" +
           "2. Free returns for defective items\n" +
           "3. Refund processed within 5-7 business days\n\n" +
           "Would you like to:\n" +
           "1. Start a return\n" +
           "2. Check refund status\n" +
           "3. Learn more about our policy";
  }

  // Default enhanced response
  return "I'm here to help! I can assist you with:\n" +
         "1. Product search and information\n" +
         "2. Price checks\n" +
         "3. Category browsing\n" +
         "4. Order tracking\n" +
         "5. Returns and refunds\n\n" +
         "What would you like to know?";
};

// Helper functions for enhanced rule-based bot
const extractProductName = (message) => {
  const patterns = [
    /(?:product|item)\s+(.+)/i,
    /(?:looking for|find)\s+(.+)/i,
    /(?:price|cost)\s+of\s+(.+)/i,
    /how much is\s+(.+)/i
  ];
  
  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match) return match[1].trim();
  }
  return null;
};

const fuzzySearchProducts = (products, searchTerm) => {
  return products.filter(p => 
    p.name.toLowerCase().includes(searchTerm) || 
    p.description.toLowerCase().includes(searchTerm) ||
    p.category.toLowerCase().includes(searchTerm)
  );
};

const fuzzyFindProduct = (products, searchTerm) => {
  return products.find(p => 
    p.name.toLowerCase().includes(searchTerm) ||
    p.description.toLowerCase().includes(searchTerm)
  );
};

const formatProductResponse = (products) => {
  if (products.length === 1) {
    const p = products[0];
    return `I found ${p.name}:\n` +
           `- Price: $${p.price}\n` +
           `- Category: ${p.category}\n` +
           `- Description: ${p.description}\n\n` +
           `Would you like to know more about this product?`;
  }
  
  return `I found these products:\n${products.map(p => 
    `- ${p.name}: $${p.price} (${p.category})`
  ).join('\n')}\n\nWhich product interests you?`;
};

// Hugging Face chat implementation
const getHuggingFaceResponse = async (message) => {
  if (!hf) return null;
  
  try {
    const response = await hf.textGeneration({
      model: 'gpt2', // Using GPT-2 as it's free
      inputs: message,
      parameters: {
        max_length: 100,
        temperature: 0.7,
      }
    });
    return response.generated_text;
  } catch (error) {
    console.error('Hugging Face Error:', error);
    return null;
  }
};

// Main chatbot controller
const getChatbotResponse = asyncHandler(async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ message: "Message is required" });
    }

    // Get products for context
    const products = await Product.find({}).select('name description price category brand');

    let response;
    
    // Try Hugging Face first if available
    if (hf) {
      response = await getHuggingFaceResponse(message);
    }
    
    // Fallback to rule-based if Hugging Face fails or isn't available
    if (!response) {
      response = await getRuleBasedResponse(message, products);
    }

    res.json({ response });
  } catch (error) {
    console.error("Chatbot Error:", error);
    res.status(500).json({ 
      message: "An error occurred while processing your request. Please try again later.",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

export { getChatbotResponse }; 