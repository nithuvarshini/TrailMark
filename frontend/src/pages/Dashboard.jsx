import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';

const BUCKET_META = {
  overdue: { label: 'Overdue', icon: '⚠', color: 'var(--danger)' },
  due_soon: { label: 'Due soon', icon: '⚠', color: 'var(--gold)' },
  upcoming: { label: 'Upcoming', icon: '○', color: 'var(--moss)' },
};

export default function Dashboard() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [upcoming, setUpcoming] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.getAnalytics(), api.getUpcoming()])
      .then(([a, u]) => {
        setAnalytics(a);
        setUpcoming(u);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="empty-state">
        <span className="spinner" /> Loading your dashboard...
      </div>
    );
  }
  if (error) return <div className="empty-state">{error}</div>;

  const { snapshot, categoryDistribution, evidence } = analytics;
  const previewItems = (upcoming?.items || []).filter((i) => i.bucket !== 'completed').slice(0, 4);

  return (
    <div>
      <h1>Welcome back, {user?.name?.split(' ')[0]}</h1>
      <p className="text-soft">Here's the shape of your professional journey so far.</p>

      <div className="dashboard-grid">
        <StatCard label="Total milestones" value={snapshot.totalMilestones} />
        <StatCard label="Evidence documented" value={`${snapshot.evidencePercent}%`} />
        <StatCard label="Portfolio readiness" value={`${snapshot.portfolioPercent}%`} />
      </div>

      {evidence.withoutEvidence > 0 && (
        <div className="card mb-16" style={{ borderLeft: '4px solid var(--gold)' }}>
          <strong>
            {evidence.withEvidence}/{snapshot.totalMilestones} milestones have evidence
          </strong>{' '}
          and{' '}
          <strong>
            {evidence.withoutEvidence} milestone{evidence.withoutEvidence === 1 ? '' : 's'} need
            {evidence.withoutEvidence === 1 ? 's' : ''} evidence
          </strong>
          . <Link to="/milestones?evidence=missing">{evidence.withoutEvidence} need evidence → View them</Link>
        </div>
      )}

      <div className="flex-between mb-16">
        <h2 style={{ margin: 0 }}>Your achievements by category</h2>
        <Link to="/milestones" className="btn btn-ghost btn-sm">
          View all milestones
        </Link>
      </div>
      {categoryDistribution.length === 0 ? (
        <div className="empty-state">
          No milestones yet. <Link to="/milestones/new">Add your first one</Link>.
        </div>
      ) : (
        <div className="dashboard-grid">
          {categoryDistribution.map((c) => (
            <Link key={c.name} to={`/milestones?category=${encodeURIComponent(c.name)}`} className="stat-card" style={{ textDecoration: 'none' }}>
              <span className="stat-value">{c.value}</span>
              <span className="stat-label">{c.name}</span>
            </Link>
          ))}
        </div>
      )}

      <div className="grid-2col mt-16">
        <div className="card">
          <div className="flex-between mb-16">
            <h3 style={{ margin: 0 }}>Upcoming</h3>
            <Link to="/upcoming" className="btn btn-ghost btn-sm">
              View all
            </Link>
          </div>
          {previewItems.length === 0 ? (
            <p className="text-soft">Nothing due right now.</p>
          ) : (
            previewItems.map((i) => (
              <div key={`${i.type}-${i.id}`} className="activity-item">
                <span aria-hidden="true" style={{ color: BUCKET_META[i.bucket]?.color }}>
                  {BUCKET_META[i.bucket]?.icon}
                </span>
                <div className="flex-between" style={{ flex: 1 }}>
                  {i.linkedMilestoneId ? <Link to={`/milestones/${i.linkedMilestoneId}`}>{i.title}</Link> : <span>{i.title}</span>}
                  <span className="mono card-meta">{i.date || '—'}</span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <h3>Quick links</h3>
          <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
            <Link to="/documents" className="btn btn-secondary">
              📁 Documents — all your files in one place
            </Link>
            <Link to="/analytics" className="btn btn-secondary">
              📊 Analytics — see your full career progress
            </Link>
            <Link to="/upload" className="btn btn-secondary">
              ⬆ Upload — attach a file to a milestone
            </Link>
            <Link to="/milestones/new" className="btn btn-primary">
              + Add a new milestone
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
