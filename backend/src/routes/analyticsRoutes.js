const router = require("express").Router();
const ctrl = require("../controllers/analyticsController");
const { requireAuth } = require("../middlewares/authMiddleware");

router.use(requireAuth); // all analytics routes require auth

router.get("/overview", ctrl.getOverview);
router.get("/visitors", ctrl.getVisitorTrend);
router.get("/lessons/popular", ctrl.getPopularLessons);
router.get("/lessons/:id/views", ctrl.getLessonViewTrend);
router.get("/searches/popular", ctrl.getPopularSearches);
router.get("/searches/zero-results", ctrl.getZeroResults);

module.exports = router;
