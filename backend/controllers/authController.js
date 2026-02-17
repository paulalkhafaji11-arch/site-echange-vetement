const User = require('../models/User');
const { generateToken, generateRefreshToken } = require('../utils/jwt');
const { sendResponse, sendErrorResponse } = require('../utils/response');
const { asyncHandler } = require('../middlewares/errorHandler');
const AppError = require('../utils/AppError');

/**
 * User Registration
 * POST /api/v1/auth/signup
 */
exports.signup = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return sendErrorResponse(res, 409, 'Cet email est déjà utilisé');
  }

  // Create new user
  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
  });

  // Generate tokens
  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken();
  
  // Save refresh token
  user.refreshToken = refreshToken;
  user.refreshTokenExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await user.save();

  // Return response without password
  user.password = undefined;
  user.refreshToken = undefined;
  user.refreshTokenExpires = undefined;

  return sendResponse(res, 201, 'Utilisateur créé avec succès', {
    user,
    token,
    refreshToken,
  });
});

/**
 * User Login
 * POST /api/v1/auth/login
 */
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user with password field
  const user = await User.findOne({ email }).select('+password +loginAttempts +lockUntil');
  if (!user) {
    return sendErrorResponse(res, 401, 'Email ou mot de passe incorrect');
  }

  // Check if account is locked
  if (user.isLocked) {
    const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / 1000 / 60);
    return sendErrorResponse(
      res, 
      423, 
      `Compte verrouillé. Réessayez dans ${lockTimeRemaining} minutes.`
    );
  }

  // Check if account is active
  if (!user.isActive) {
    return sendErrorResponse(res, 403, 'Ce compte a été désactivé');
  }

  // Compare password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    // Increment login attempts
    await user.incLoginAttempts();
    
    // Calculate remaining attempts
    const remainingAttempts = Math.max(0, 5 - (user.loginAttempts + 1));
    
    if (remainingAttempts === 0) {
      return sendErrorResponse(
        res, 
        423, 
        'Trop de tentatives échouées. Compte verrouillé pour 2 heures.'
      );
    }
    
    return sendErrorResponse(
      res, 
      401, 
      `Email ou mot de passe incorrect. ${remainingAttempts} tentative(s) restante(s).`
    );
  }

  // Reset login attempts on successful login
  if (user.loginAttempts > 0 || user.lockUntil) {
    await user.resetLoginAttempts();
  }

  // Generate tokens
  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken();
  
  // Save refresh token
  user.refreshToken = refreshToken;
  user.refreshTokenExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  user.lastLogin = new Date();
  await user.save();

  // Return response without sensitive data
  user.password = undefined;
  user.loginAttempts = undefined;
  user.lockUntil = undefined;
  user.refreshToken = undefined;
  user.refreshTokenExpires = undefined;

  return sendResponse(res, 200, 'Connexion réussie', {
    user,
    token,
    refreshToken,
  });
});

/**
 * Get Current User
 * GET /api/v1/auth/me
 */
exports.getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  return sendResponse(res, 200, 'Utilisateur récupéré avec succès', user);
});

/**
 * Update Current User
 * PATCH /api/v1/auth/me
 */
exports.updateCurrentUser = asyncHandler(async (req, res) => {
  const { firstName, lastName, phone, bio, address } = req.body;

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      firstName,
      lastName,
      phone,
      bio,
      address,
    },
    { new: true, runValidators: true }
  );

  return sendResponse(res, 200, 'Utilisateur mis à jour avec succès', user);
});

/**
 * Change Password
 * POST /api/v1/auth/change-password
 */
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  // Get user with password
  const user = await User.findById(req.user._id).select('+password');

  // Verify current password
  const isPasswordValid = await user.comparePassword(currentPassword);
  if (!isPasswordValid) {
    return sendErrorResponse(res, 401, 'Mot de passe actuel incorrect');
  }

  // Update password
  user.password = newPassword;
  await user.save();

  return sendResponse(res, 200, 'Mot de passe changé avec succès');
});

/**
 * Logout (typically done client-side, but can be tracked server-side)
 * POST /api/v1/auth/logout
 */
exports.logout = asyncHandler(async (req, res) => {
  // Clear refresh token from database
  await User.findByIdAndUpdate(req.user._id, {
    $unset: { refreshToken: 1, refreshTokenExpires: 1 },
  });

  return sendResponse(res, 200, 'Déconnexion réussie');
});

/**
 * Refresh Access Token
 * POST /api/v1/auth/refresh-token
 */
exports.refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return sendErrorResponse(res, 400, 'Refresh token requis');
  }

  // Find user by refresh token
  const user = await User.findOne({ 
    refreshToken,
    refreshTokenExpires: { $gt: Date.now() },
  });

  if (!user) {
    return sendErrorResponse(res, 401, 'Refresh token invalide ou expiré');
  }

  // Check if user is active
  if (!user.isActive) {
    return sendErrorResponse(res, 403, 'Compte désactivé');
  }

  // Generate new tokens
  const newToken = generateToken(user._id);
  const newRefreshToken = generateRefreshToken();

  // Update refresh token
  user.refreshToken = newRefreshToken;
  user.refreshTokenExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await user.save();

  return sendResponse(res, 200, 'Token rafraîchi avec succès', {
    token: newToken,
    refreshToken: newRefreshToken,
  });
});
