import asyncHandler from './asyncHandler.js';
import admin from '../config/firebase-admin.js';
import User from '../models/userModel.js';

// Cache for decoded tokens to reduce Firebase Admin SDK calls
const tokenCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Middleware: Verifies Firebase ID Token from Authorization Header.
 * Also syncs user data between Firebase and MongoDB.
 */
const verifyFirebaseToken = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401);
    throw new Error("No token provided");
  }

  const idToken = authHeader.split(" ")[1];

  try {
    // Check cache first
    const cachedToken = tokenCache.get(idToken);
    if (cachedToken && cachedToken.exp > Date.now()) {
      req.user = cachedToken.user;
      return next();
    }

    // Verify the ID token
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const firebaseUid = decodedToken.uid;

    // Find or create user in MongoDB
    let user = await User.findOne({ firebaseUid });

    if (!user) {
      // Create new user if not exists
      user = await User.create({
        firebaseUid,
        username: decodedToken.name || decodedToken.email.split('@')[0],
        email: decodedToken.email,
        photoURL: decodedToken.picture || '',
        isAdmin: decodedToken.isAdmin || false,
        provider: decodedToken.firebase?.sign_in_provider || 'email',
        lastLogin: new Date()
      });
    } else {
      // Update only client-managed fields
      const needsUpdate = 
        user.email !== decodedToken.email ||
        user.username !== (decodedToken.name || decodedToken.email.split('@')[0]) ||
        user.photoURL !== (decodedToken.picture || '');

      if (needsUpdate) {
        // Only update client-managed fields
        user.email = decodedToken.email;
        user.username = decodedToken.name || decodedToken.email.split('@')[0];
        user.photoURL = decodedToken.picture || '';
        user.lastLogin = new Date();
        await user.save();
      }
    }

    // Cache the token and user
    tokenCache.set(idToken, {
      user,
      exp: Date.now() + CACHE_TTL
    });

    // Clean up expired cache entries
    for (const [token, data] of tokenCache.entries()) {
      if (data.exp < Date.now()) {
        tokenCache.delete(token);
      }
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error("Firebase Auth Error:", error);
    
    // Handle specific Firebase auth errors
    if (error.code === 'auth/id-token-expired') {
      res.status(401);
      throw new Error("Token expired");
    } else if (error.code === 'auth/id-token-revoked') {
      res.status(401);
      throw new Error("Token has been revoked");
    } else if (error.code === 'auth/invalid-id-token') {
      res.status(401);
      throw new Error("Invalid token");
    } else if (error.code === 'auth/user-disabled') {
      res.status(403);
      throw new Error("User account has been disabled");
    } else if (error.code === 'auth/user-not-found') {
      res.status(404);
      throw new Error("User not found");
    }
    
    res.status(401);
    throw new Error("Authentication failed");
  }
});

/**
 * Middleware: Checks if user has admin role.
 * Must be used after verifyFirebaseToken middleware.
 */
const adminOnly = (req, res, next) => {
  if (!req.user) {
    res.status(401);
    throw new Error("Authentication required");
  }

  if (!req.user.isAdmin) {
    res.status(403);
    throw new Error("Admin access required");
  }

  next();
};

export { verifyFirebaseToken, adminOnly };
