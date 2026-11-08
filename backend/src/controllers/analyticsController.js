// ============================================================
// analyticsController.js
// GET /api/admin/analytics/overview
// GET /api/admin/analytics/visitors?days=30
// GET /api/admin/analytics/lessons/popular
// GET /api/admin/analytics/lessons/:id/views
// GET /api/admin/analytics/searches/popular
// GET /api/admin/analytics/searches/zero-results
// ============================================================

const analyticsService = require("../services/analyticsService");
const { sendSuccess } = require("../utils/apiResponse");

const getOverview = async (req, res, next) => {
  try {
    const data = await analyticsService.getDashboardOverview();
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

const getVisitorTrend = async (req, res, next) => {
  try {
    const days = Math.min(365, Math.max(1, parseInt(req.query.days) || 30));
    const data = await analyticsService.getVisitorTrend(days);
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

const getPopularLessons = async (req, res, next) => {
  try {
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const days = parseInt(req.query.days) || 30;
    const data = await analyticsService.getPopularLessons(limit, days);
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

const getLessonViewTrend = async (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const data = await analyticsService.getLessonViewTrend(req.params.id, days);
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

const getPopularSearches = async (req, res, next) => {
  try {
    const data = await analyticsService.getPopularQueries(
      parseInt(req.query.limit) || 10,
      parseInt(req.query.days) || 30,
    );
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

const getZeroResults = async (req, res, next) => {
  try {
    const data = await analyticsService.getZeroResultQueries(
      parseInt(req.query.limit) || 10,
    );
    sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOverview,
  getVisitorTrend,
  getPopularLessons,
  getLessonViewTrend,
  getPopularSearches,
  getZeroResults,
};
