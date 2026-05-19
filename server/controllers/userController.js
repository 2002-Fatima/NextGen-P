import User from "../models/userModel.js";
import asyncHandler from "../middlewares/asyncHandler.js";
import admin from "../config/firebase-admin.js";

// @desc    Sync user with Firebase
// @route   POST /api/users/sync
// @access  Private
const syncUser = asyncHandler(async (req, res) => {
  const { firebaseUid, username, email, photoURL, provider } = req.body;

  // Validate required fields
  if (!firebaseUid || !email) {
    res.status(400);
    throw new Error('Missing required fields: firebaseUid and email are required');
  }

  try {
    // Verify the user exists in Firebase
    const firebaseUser = await admin.auth().getUser(firebaseUid);
    
    if (!firebaseUser) {
      res.status(404);
      throw new Error('User not found in Firebase');
    }

    // Normalize provider value
    let normalizedProvider = provider;
    if (provider === 'email') {
      normalizedProvider = 'password';
    }

    // Find or create user in MongoDB
    let user = await User.findOne({ firebaseUid });

    if (user) {
      // 🛡️ PROTECTED: Only update client-managed fields, preserve admin-controlled fields
      const clientManagedUpdates = {
        email: email, // Always update email from Firebase
        photoURL: photoURL || user.photoURL,
        provider: normalizedProvider || user.provider,
        lastLogin: new Date()
      };

      // 🚫 PROTECTED: Don't overwrite admin-controlled fields
      // - username (can be changed by admin)
      // - isAdmin (admin-only field)
      // - searchHistory (admin-managed)
      
      // Only update fields that have changed and are client-managed
      let hasChanges = false;
      Object.keys(clientManagedUpdates).forEach(key => {
        if (clientManagedUpdates[key] !== user[key]) {
          user[key] = clientManagedUpdates[key];
          hasChanges = true;
        }
      });

      // Update Firebase custom claims if admin status changed (but don't change it here)
      if (user.isAdmin) {
        try {
          await admin.auth().setCustomUserClaims(firebaseUid, {
            isAdmin: true
          });
        } catch (claimsError) {
          console.error('Error updating Firebase custom claims:', claimsError);
          // Don't fail the sync for claims errors
        }
      }

      if (hasChanges) {
        user = await user.save();
      }
    } else {
      // Create new user with default values
      user = await User.create({
        firebaseUid,
        username: username || email.split('@')[0],
        email,
        photoURL: photoURL || '',
        provider: normalizedProvider || 'password',
        isAdmin: false, // Default to non-admin
        lastLogin: new Date()
      });
    }

    // Return user data without sensitive information
    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      isAdmin: user.isAdmin,
      photoURL: user.photoURL,
      provider: user.provider,
      lastLogin: user.lastLogin
    });
  } catch (error) {
    console.error('Error syncing user:', error);
    
    // Handle specific Firebase Admin errors
    if (error.code === 'auth/user-not-found') {
      res.status(404);
      throw new Error('User not found in Firebase');
    } else if (error.code === 'auth/user-disabled') {
      res.status(403);
      throw new Error('User account has been disabled');
    } else if (error.code === 'auth/invalid-uid') {
      res.status(400);
      throw new Error('Invalid Firebase UID provided');
    } else if (error.name === 'ValidationError') {
      res.status(400);
      throw new Error(`Validation error: ${error.message}`);
    } else if (error.code === 'auth/insufficient-permission') {
      res.status(500);
      throw new Error('Firebase Admin SDK configuration error');
    }
    
    // Generic error handling
    res.status(500);
    throw new Error('Failed to sync user with backend');
  }
});

// @desc    Get or Create current user profile
// @route   GET /api/users/profile
// @access  Private
const getCurrentUserProfile = asyncHandler(async (req, res) => {
  const user = req.user;

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  res.json({
    _id: user._id,
    username: user.username,
    email: user.email,
    isAdmin: user.isAdmin,
    photoURL: user.photoURL,
    provider: user.provider,
    lastLogin: user.lastLogin
  });
});

// @desc    Update current user profile
// @route   PUT /api/users/profile
// @access  Private
const updateCurrentUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // 🛡️ PROTECTED: Only allow updates to client-managed fields
  const allowedUpdates = {
    username: req.body.username,
    email: req.body.email,
    photoURL: req.body.photoURL
  };

  // Only update fields that have changed and are provided
  let hasChanges = false;
  Object.keys(allowedUpdates).forEach(key => {
    if (allowedUpdates[key] !== undefined && allowedUpdates[key] !== user[key]) {
      user[key] = allowedUpdates[key];
      hasChanges = true;
    }
  });

  // Update Firebase profile if username changed
  if (hasChanges && req.body.username && req.body.username !== user.username) {
    try {
      await admin.auth().updateUser(user.firebaseUid, {
        displayName: req.body.username
      });
    } catch (error) {
      console.error('Error updating Firebase profile:', error);
      throw new Error('Failed to update Firebase profile');
    }
  }

  if (hasChanges) {
    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      username: updatedUser.username,
      email: updatedUser.email,
      isAdmin: updatedUser.isAdmin,
      photoURL: updatedUser.photoURL,
      provider: updatedUser.provider,
      lastLogin: updatedUser.lastLogin
    });
  } else {
    // No changes made
    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      isAdmin: user.isAdmin,
      photoURL: user.photoURL,
      provider: user.provider,
      lastLogin: user.lastLogin
    });
  }
});

// @desc    Get all users
// @route   GET /api/users
// @access  Admin
const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find({})
    .select("-__v")
    .sort({ lastLogin: -1 });
  res.json(users);
});

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Admin
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select("-__v");

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.json(user);
});

// @desc    Update user by ID (Admin)
// @route   PUT /api/users/:id
// @access  Admin
const updateUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // 🛡️ ADMIN: Can update all fields including admin-controlled ones
  const updates = {
    username: req.body.username,
    email: req.body.email,
    isAdmin: req.body.isAdmin !== undefined ? Boolean(req.body.isAdmin) : user.isAdmin
  };

  // Only update fields that have changed
  let hasChanges = false;
  Object.keys(updates).forEach(key => {
    if (updates[key] !== undefined && updates[key] !== user[key]) {
      user[key] = updates[key];
      hasChanges = true;
    }
  });

  // Update Firebase custom claims if admin status changed
  if (req.body.isAdmin !== undefined && req.body.isAdmin !== user.isAdmin) {
    try {
      await admin.auth().setCustomUserClaims(user.firebaseUid, {
        isAdmin: user.isAdmin
      });
    } catch (error) {
      console.error('Error updating Firebase custom claims:', error);
      throw new Error('Failed to update user permissions');
    }
  }

  if (hasChanges) {
    const updatedUser = await user.save();
    res.json({
      _id: updatedUser._id,
      username: updatedUser.username,
      email: updatedUser.email,
      isAdmin: updatedUser.isAdmin,
      photoURL: updatedUser.photoURL,
      provider: updatedUser.provider,
      lastLogin: updatedUser.lastLogin
    });
  } else {
    // No changes made
    res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      isAdmin: user.isAdmin,
      photoURL: user.photoURL,
      provider: user.provider,
      lastLogin: user.lastLogin
    });
  }
});

// @desc    Delete user by ID
// @route   DELETE /api/users/:id
// @access  Admin
const deleteUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (user.isAdmin) {
    res.status(400);
    throw new Error('Cannot delete admin user');
  }

  try {
    // Delete from Firebase Auth
    await admin.auth().deleteUser(user.firebaseUid);
    
    // Revoke any active sessions
    await admin.auth().revokeRefreshTokens(user.firebaseUid);
    
    // Delete from MongoDB
    await User.deleteOne({ _id: user._id });

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    if (error.code === 'auth/user-not-found') {
      // If user not found in Firebase, just delete from MongoDB
      await User.deleteOne({ _id: user._id });
      res.json({ message: 'User deleted successfully' });
    } else {
      throw new Error('Failed to delete user');
    }
  }
});

export {
  syncUser,
  getCurrentUserProfile,
  updateCurrentUserProfile,
  getAllUsers,
  getUserById,
  updateUserById,
  deleteUserById,
};

