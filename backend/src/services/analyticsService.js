// ============================================================
// analyticsService.js
// Powers the admin analytics page and dashboard overview.
// All queries are read-only, returning aggregated data.
// ============================================================

const { PrismaClient } = require("@prisma/client");
const searchService = require("./searchService");

const prisma = new PrismaClient();

/**
 * Visitor stats for the last N days.
 * Returns an array of { date, uniqueVisits, totalVisits }.
 */
const getVisitorTrend = async (days = 30) => {
  const since = new Date();
  since.setDate(since.getDate() - days);
  since.setUTCHours(0, 0, 0, 0);

  return prisma.visitorStat.findMany({
    where: { date: { gte: since } },
    orderBy: { date: "asc" },
    select: { date: true, uniqueVisits: true, totalVisits: true },
  });
};

/**
 * Most-viewed lessons in the last N days.
 */
const getPopularLessons = async (limit = 10, days = 30) => {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const views = await prisma.lessonView.groupBy({
    by: ["lessonId"],
    where: { createdAt: { gte: since } },
    _count: { lessonId: true },
    orderBy: { _count: { lessonId: "desc" } },
    take: limit,
  });

  // Hydrate with lesson details
  const lessonIds = views.map((v) => v.lessonId);
  const lessons = await prisma.lesson.findMany({
    where: { id: { in: lessonIds } },
    select: {
      id: true,
      title: true,
      slug: true,
      section: { select: { name: true, color: true } },
    },
  });

  const lessonMap = Object.fromEntries(lessons.map((l) => [l.id, l]));
  return views.map((v) => ({
    ...lessonMap[v.lessonId],
    views: v._count.lessonId,
  }));
};

/**
 * Total view count for a specific lesson over time (daily).
 */
const getLessonViewTrend = async (lessonId, days = 30) => {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const views = await prisma.lessonView.findMany({
    where: { lessonId, createdAt: { gte: since } },
    select: { createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  // Group by day
  const byDay = {};
  for (const v of views) {
    const day = v.createdAt.toISOString().split("T")[0];
    byDay[day] = (byDay[day] || 0) + 1;
  }

  return Object.entries(byDay).map(([date, count]) => ({ date, count }));
};

/**
 * Full dashboard overview: lessons, views, visitors, searches.
 */
const getDashboardOverview = async () => {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const [
    totalLessons,
    publishedLessons,
    totalViews,
    todayViews,
    todayStat,
    totalSearches,
    openSuggestions,
  ] = await Promise.all([
    prisma.lesson.count(),
    prisma.lesson.count({ where: { published: true } }),
    prisma.lessonView.count(),
    prisma.lessonView.count({ where: { createdAt: { gte: today } } }),
    prisma.visitorStat.findUnique({ where: { date: today } }),
    prisma.searchQuery.count(),
    prisma.suggestion.count({ where: { status: "OPEN" } }),
  ]);

  return {
    lessons: {
      total: totalLessons,
      published: publishedLessons,
      draft: totalLessons - publishedLessons,
    },
    views: { total: totalViews, today: todayViews },
    visitors: {
      today: todayStat?.uniqueVisits ?? 0,
      todayTotal: todayStat?.totalVisits ?? 0,
    },
    searches: { total: totalSearches },
    suggestions: { open: openSuggestions },
  };
};

module.exports = {
  getVisitorTrend,
  getPopularLessons,
  getLessonViewTrend,
  getDashboardOverview,
  getPopularQueries: searchService.getPopularQueries,
  getZeroResultQueries: searchService.getZeroResultQueries,
};
