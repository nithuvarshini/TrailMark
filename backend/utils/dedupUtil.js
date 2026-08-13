// utils/dedupUtil.js
// Searches a user's existing milestones for a file with a matching content
// hash, so the app can warn "you've already uploaded this" instead of
// silently storing the same certificate twice under a different name.

function findDuplicateFile(db, userId, contentHash, excludeMilestoneId) {
  for (const m of db.milestones) {
    if (m.userId !== userId) continue;
    if (excludeMilestoneId && m.id === excludeMilestoneId) continue;
    const match = (m.files || []).find((f) => f.contentHash === contentHash);
    if (match) {
      return { milestoneId: m.id, milestoneTitle: m.title, originalName: match.originalName };
    }
  }
  return null;
}

module.exports = { findDuplicateFile };
