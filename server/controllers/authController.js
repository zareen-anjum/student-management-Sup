const bcrypt = require("bcryptjs");
const supabase = require("../config/supabase");
const generateToken = require("../utils/generateToken");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../middleware/asyncHandler");
const { toUser } = require("../utils/recordMappers");

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
  const { name, password } = req.body;
  const email = req.body.email.trim().toLowerCase();

  const { data: existingUser, error: lookupError } = await supabase
    .from("users")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (lookupError) throw lookupError;
  if (existingUser) {
    throw new ApiError(400, "An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { data: row, error } = await supabase
    .from("users")
    .insert({
      name: name.trim(),
      email,
      password_hash: passwordHash,
    })
    .select("*")
    .single();

  if (error) throw error;
  const user = toUser(row);

  const token = generateToken(row.id);

  res.status(201).json({
    success: true,
    message: "Registration successful",
    token,
    user,
  });
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const { password } = req.body;

  const { data: row, error } = await supabase
    .from("users")
    .select("*")
    .eq("email", email)
    .maybeSingle();

  if (error) throw error;

  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    throw new ApiError(401, "Invalid email or password");
  }

  const user = toUser(row);
  const token = generateToken(row.id);

  res.status(200).json({
    success: true,
    message: "Login successful",
    token,
    user,
  });
});

// @desc    Get currently logged in user's profile
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, user: req.user });
});

// @desc    Update current user's profile (name / avatar)
// @route   PUT /api/auth/me
// @access  Private
const updateMe = asyncHandler(async (req, res) => {
  const { name, avatar } = req.body;

  const updates = { updated_at: new Date().toISOString() };
  if (name) updates.name = name.trim();
  if (avatar !== undefined) updates.avatar = avatar;

  const { data: row, error } = await supabase
    .from("users")
    .update(updates)
    .eq("id", req.user._id)
    .select("*")
    .maybeSingle();

  if (error) throw error;
  if (!row) {
    throw new ApiError(404, "User not found");
  }

  res.status(200).json({
    success: true,
    message: "Profile updated",
    user: toUser(row),
  });
});

// @desc    Change current user's password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const { data: row, error: lookupError } = await supabase
    .from("users")
    .select("id, password_hash")
    .eq("id", req.user._id)
    .maybeSingle();

  if (lookupError) throw lookupError;
  if (!row) throw new ApiError(404, "User not found");

  if (!(await bcrypt.compare(currentPassword, row.password_hash))) {
    throw new ApiError(401, "Current password is incorrect");
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const { error } = await supabase
    .from("users")
    .update({
      password_hash: passwordHash,
      updated_at: new Date().toISOString(),
    })
    .eq("id", req.user._id);

  if (error) throw error;

  res.status(200).json({ success: true, message: "Password changed successfully" });
});

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
// Note: Since JWT is stateless and stored client-side, logout is handled
// primarily on the client by deleting the token. This endpoint exists for
// completeness / future token-blacklisting support.
const logoutUser = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, message: "Logged out successfully" });
});

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateMe,
  changePassword,
  logoutUser,
};
