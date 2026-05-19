import mongoose from "mongoose";

const userSchema = mongoose.Schema(
  {
    firebaseUid: {
      type: String,
      required: [true, 'Firebase UID is required'],
      unique: true,
      index: true
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      trim: true,
      minlength: [3, 'Username must be at least 3 characters long']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address']
    },
    photoURL: {
      type: String,
      default: '',
      trim: true
    },
    isAdmin: {
      type: Boolean,
      required: true,
      default: false
    },
    provider: {
      type: String,
      enum: ['password', 'google.com', 'facebook.com'],
      default: 'password'
    },
    searchHistory: {
      type: [String],
      default: []
    },
    lastLogin: {
      type: Date,
      default: Date.now
    }
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Index for faster queries
userSchema.index({ email: 1 });
userSchema.index({ username: 1 });

// Virtual for full profile URL
userSchema.virtual('profileUrl').get(function() {
  return `/api/users/${this._id}`;
});

// Pre-save middleware to normalize provider values
userSchema.pre('save', function(next) {
  if (this.isModified('email')) {
    this.email = this.email.toLowerCase();
  }
  
  // Normalize provider values
  if (this.isModified('provider')) {
    if (this.provider === 'email') {
      this.provider = 'password';
    }
  }
  next();
});

// Method to update last login
userSchema.methods.updateLastLogin = async function() {
  this.lastLogin = new Date();
  return this.save();
};

const User = mongoose.model("User", userSchema);

export default User;
