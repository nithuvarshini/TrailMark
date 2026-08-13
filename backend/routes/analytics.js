// routes/analytics.js
// Analytics is deliberately scoped to what's actually useful to a student:
// career snapshot, achievement distribution, career progress (monthly or
// yearly), skills/technologies, evidence completeness, and a journey
// heatmap. Organization breakdowns, buffer/stream demos, and "recent
// milestones" were dropped as noise; upcoming deadlines live at /api/upcoming.
const express = require('express');
const { getDB } = require('../config/db');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

function countBy(items, keyFn, { normalize = false } = {}) {
  const map = {};
  items.forEach((item) => {
    const raw = keyFn(item);
    const values = Array.isArray(raw) ? raw : [raw];
    values.forEach((v) => {
      if (!v) return;
      const trimmed = String(v).trim();
      if (!trimmed) return;
      const key = normalize ? trimmed.toLowerCase() : trimmed;
      if (!map[key]) map[key] = { name: trimmed, value: 0 };
      map[key].value += 1;
    });
  });
  return Object.values(map).sort((a, b) => b.value - a.value);
}

router.get('/', authRequired, (req, res, next) => {
  try {
    const db = getDB();
    const milestones = db.milestones.filter((m) => m.userId === req.user.id);

    // ---- Career snapshot ----
    const totalMilestones = milestones.length;
    const withEvidence = milestones.filter((m) => (m.files || []).length > 0).length;
    const showcaseReady = milestones.filter(
      (m) => (m.files || []).length > 0 || m.links?.github || m.links?.demo || m.links?.verification
    ).length;
    const evidence = {
      withEvidence,
      withoutEvidence: totalMilestones - withEvidence,
      percentWithEvidence: totalMilestones ? Math.round((withEvidence / totalMilestones) * 100) : 0,
    };
    const showcase = {
      ready: showcaseReady,
      percentReady: totalMilestones ? Math.round((showcaseReady / totalMilestones) * 100) : 0,
    };

    // ---- Achievement distribution ----
    const categoryDistribution = countBy(milestones, (m) => m.category);
    const statusBreakdown = countBy(milestones, (m) => m.status || 'completed');

    // ---- Career progress: monthly (rolling 12 months) + yearly (cumulative) ----
    const DAY_MS = 24 * 60 * 60 * 1000;
    const now = new Date();
    const monthBuckets = [];
    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthBuckets.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        label: d.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
        count: 0,
      });
    }
    const bucketByKey = Object.fromEntries(monthBuckets.map((b) => [b.key, b]));
    milestones.forEach((m) => {
      const src = m.startDate || m.createdAt;
      if (!src) return;
      const d = new Date(src);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (bucketByKey[key]) bucketByKey[key].count += 1;
    });
    const monthlyTrend = monthBuckets.map((b) => ({ label: b.label, count: b.count }));

    const datedMilestones = milestones.filter((m) => m.startDate && !Number.isNaN(new Date(m.startDate).getTime()));
    const perYearCount = {};
    datedMilestones.forEach((m) => {
      const year = m.startDate.slice(0, 4);
      perYearCount[year] = (perYearCount[year] || 0) + 1;
    });
    const sortedYears = Object.keys(perYearCount).sort();
    let cumulative = 0;
    const yearlyGrowth = sortedYears.map((year) => {
      cumulative += perYearCount[year];
      return { label: year, count: cumulative };
    });
    const undatedCount = milestones.length - datedMilestones.length;

    // ---- Skills & technologies ----
    const skillDistribution = countBy(milestones, (m) => m.skills || [], { normalize: true }).slice(0, 8);
    const technologyUsage = countBy(milestones, (m) => m.technologies || [], { normalize: true }).slice(0, 8);

    // ---- Journey heatmap: start/end (boundary) vs in-between vs collision ----
    const MAX_SPAN_DAYS = 730;
    const dailyActivityMap = {};
    milestones.forEach((m) => {
      if (!m.startDate) return;
      const start = new Date(m.startDate);
      if (Number.isNaN(start.getTime())) return;
      let end = m.endDate ? new Date(m.endDate) : start;
      if (Number.isNaN(end.getTime()) || end < start) end = start;
      const spanDays = Math.round((end - start) / DAY_MS);
      const cappedEnd = spanDays > MAX_SPAN_DAYS ? new Date(start.getTime() + MAX_SPAN_DAYS * DAY_MS) : end;

      for (let t = start.getTime(); t <= cappedEnd.getTime(); t += DAY_MS) {
        const key = new Date(t).toISOString().slice(0, 10);
        const isBoundary = t === start.getTime() || t === cappedEnd.getTime();
        if (!dailyActivityMap[key]) dailyActivityMap[key] = { count: 0, titles: [], boundary: false };
        dailyActivityMap[key].count += 1;
        if (!dailyActivityMap[key].titles.includes(m.title)) dailyActivityMap[key].titles.push(m.title);
        if (isBoundary) dailyActivityMap[key].boundary = true;
      }
    });
    const dailyActivity = Object.entries(dailyActivityMap)
      .map(([date, v]) => ({
        date,
        count: v.count,
        titles: v.titles,
        boundary: v.boundary,
        // collision = more than one milestone's period covers this exact day
        collision: v.titles.length > 1,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      snapshot: { totalMilestones, evidencePercent: evidence.percentWithEvidence, portfolioPercent: showcase.percentReady },
      categoryDistribution,
      statusBreakdown,
      monthlyTrend,
      yearlyGrowth,
      undatedCount,
      skillDistribution,
      technologyUsage,
      evidence,
      showcase,
      dailyActivity,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
