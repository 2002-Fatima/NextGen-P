import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema;

const reviewSchema = mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    images: [{
      url: { type: String, required: true },
      isMain: { type: Boolean, default: false },
      alt: { type: String, default: '' }
    }],
    helpfulVotes: {
      up: { type: Number, default: 0 },
      down: { type: Number, default: 0 }
    },
    isVerifiedPurchase: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: true },
    isHidden: { type: Boolean, default: false },
    helpfulVoters: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      vote: { type: String, enum: ['up', 'down'] }
    }],
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    editedAt: { type: Date },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

// Add index for faster queries
reviewSchema.index({ product: 1, user: 1 }, { unique: true });
reviewSchema.index({ rating: 1 });
reviewSchema.index({ createdAt: -1 });

const imageSchema = mongoose.Schema({
  url: { type: String, required: true },
  isMain: { type: Boolean, default: false },
  alt: { type: String, default: '' }
});

const productSchema = mongoose.Schema(
  {
    name: { type: String, required: true },
    image: { type: String, required: true },
    images: [{
      url: { type: String, required: true },
      isMain: { type: Boolean, default: false },
      alt: { type: String, default: '' }
    }],
    brand: { type: String, required: true },
    category: { type: ObjectId, ref: "Category", required: true },
    description: { type: String, required: true },
    reviews: [reviewSchema],
    rating: { type: Number, required: true, default: 0 },
    numReviews: { type: Number, required: true, default: 0 },
    ratingBreakdown: {
      five: { type: Number, default: 0 },
      four: { type: Number, default: 0 },
      three: { type: Number, default: 0 },
      two: { type: Number, default: 0 },
      one: { type: Number, default: 0 }
    },
    price: { type: Number, required: true, default: 0 },
    countInStock: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

// Pre-save middleware to ensure at least one image is marked as main
productSchema.pre('save', function(next) {
  if (this.images && this.images.length > 0) {
    const hasMainImage = this.images.some(img => img.isMain);
    if (!hasMainImage) {
      this.images[0].isMain = true;
    }
  }
  next();
});

// Method to update rating statistics
productSchema.methods.updateRatingStats = function() {
  const reviews = this.reviews.filter(review => !review.isHidden);
  this.numReviews = reviews.length;
  
  if (this.numReviews > 0) {
    this.rating = reviews.reduce((acc, review) => acc + review.rating, 0) / this.numReviews;
    
    // Reset rating breakdown
    this.ratingBreakdown = {
      five: 0,
      four: 0,
      three: 0,
      two: 0,
      one: 0
    };
    
    // Calculate new breakdown
    reviews.forEach(review => {
      switch(review.rating) {
        case 5: this.ratingBreakdown.five++; break;
        case 4: this.ratingBreakdown.four++; break;
        case 3: this.ratingBreakdown.three++; break;
        case 2: this.ratingBreakdown.two++; break;
        case 1: this.ratingBreakdown.one++; break;
      }
    });
  } else {
    this.rating = 0;
    this.ratingBreakdown = {
      five: 0,
      four: 0,
      three: 0,
      two: 0,
      one: 0
    };
  }
};

// Add a compound text index for search
productSchema.index({ name: 'text', brand: 'text', description: 'text' });

const Product = mongoose.model("Product", productSchema);
export default Product;
