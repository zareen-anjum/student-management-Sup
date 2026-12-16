const supabase = require("../config/supabase");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../middleware/asyncHandler");

// @desc    Get aggregate dashboard statistics
// @route   GET /api/dashboard/stats
// @access  Private
const getDashboardStats = asyncHandler(async (req, res) => {
  const { data: stats, error } = await supabase.rpc("get_dashboard_stats");
  if (error) throw error;
  if (!stats) {
    throw new ApiError(500, "Dashboard statistics could not be loaded");
  }

  res.status(200).json({
    success: true,
    stats,
  });
});

module.exports = { getDashboardStats };
