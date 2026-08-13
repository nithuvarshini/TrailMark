import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import { CategoryPie, CareerProgressChart, HorizontalBarChart } from '../components/Charts';
import ContributionHeatmap from '../components/ContributionHeatmap';

const BUCKET_META = {
  overdue: { icon: '⚠', color: 'var(--danger)' },
  due_soon: { icon: '⚠', color: 'var(--gold)' },
  upcoming: { icon: '○', color: 'var(--moss)' },
};

export default function Analytics() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [upcoming, setUpcoming] = useState(null);
  const [loading, setLoading] = useState(true);
  const [progressMode, setProgressMode] = useState('monthly');

  useEffect(() => {
    Promise.all([api.getAnalytics(), api.getUpcoming()])
      .then(([a, u]) => {
        setData(a);
        setUpcoming(u);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div className="empty-state">
        <span className="spinner" /> Crunching your numbers...
      </div>
    );
  }

  if (!data.snapshot.totalMilestones) {
    return (
      <div>
        <h1>Analytics</h1>
        <div className="empty-state">
          Add a few milestones first — your analytics will show up here once there's data to work with.{' '}
          <Link to="/milestones/new">Add your first milestone</Link>.
        </div>
      </div>
    );
  }

  const { snapshot, categoryDistribution, monthlyTrend, yearlyGrowth, undatedCount, skillDistribution, technologyUsage, evidence } = data;
  const previewItems = (upcoming?.items || []).filter((i) => i.bucket !== 'completed').slice(0, 5);

  return (
    <div>
      <h1>Analytics</h1>
      <p className="text-soft">A closer look at how your professional journey is shaping up.</p>

      <h2>Career snapshot</h2>
      <div className="dashboard-grid">
        <StatCard label="Total milestones" value={snapshot.totalMilestones} />
        <StatCard label="Evidence" value={`${snapshot.evidencePercent}%`} />
        <StatCard label="Portfolio" value={`${snapshot.portfolioPercent}%`} />
      </div>

      <h2>Achievement distribution</h2>
      <div className="card mb-16">
        <table>
          <tbody>
            {categoryDistribution.map((c) => (
              <tr key={c.name}>
                <td>
                  <Link to={`/milestones?category=${encodeURIComponent(c.name)}`}>{c.name}</Link>
                </td>
                <td style={{ textAlign: 'right' }} className="mono">
                  {c.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card mb-16">
        <CategoryPie data={categoryDistribution} />
      </div>

      <h2>Journey heatmap</h2>
      <div className="card mb-16">
        <ContributionHeatmap dailyActivity={data.dailyActivity} />
      </div>

      <h2>Career progress</h2>
      <div className="card mb-16">
        <div className="flex gap-8 mb-16">
          <button
            className={progressMode === 'monthly' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
            onClick={() => setProgressMode('monthly')}
          >
            Monthly
          </button>
          <button
            className={progressMode === 'yearly' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
            onClick={() => setProgressMode('yearly')}
          >
            Yearly
          </button>
        </div>
        <p className="text-soft" style={{ fontSize: '0.85rem' }}>
          {progressMode === 'monthly'
            ? 'Milestones logged per month over the last year.'
            : 'Cumulative milestones over time — always trending up as your journey grows.'}
          {progressMode === 'yearly' && undatedCount > 0 &&
            ` (${undatedCount} milestone${undatedCount === 1 ? '' : 's'} without a date ${undatedCount === 1 ? "isn't" : "aren't"} counted here.)`}
        </p>
        <CareerProgressChart data={progressMode === 'monthly' ? monthlyTrend : yearlyGrowth} mode={progressMode} />
      </div>

      <h2>Skills & technologies</h2>
      <div className="grid-2col mb-16">
        <div className="card">
          <h3>Top skills</h3>
          <HorizontalBarChart data={skillDistribution} color="#3f6650" />
        </div>
        <div className="card">
          <h3>Technologies</h3>
          <HorizontalBarChart data={technologyUsage} color="#c6491d" />
        </div>
      </div>

      <h2>Evidence completeness</h2>
      <div className="card mb-16">
        <div className="stat-value" style={{ fontSize: '2rem' }}>
          {snapshot.evidencePercent}% documented
        </div>
        <p style={{ margin: '6px 0' }}>
          <span style={{ color: 'var(--moss)' }}>✓</span> {evidence.withEvidence} with evidence
        </p>
        {evidence.withoutEvidence > 0 && (
          <p style={{ margin: '6px 0' }}>
            <span style={{ color: 'var(--gold)' }}>⚠</span> {evidence.withoutEvidence} without evidence
          </p>
        )}
        {evidence.withoutEvidence > 0 && (
          <Link to="/milestones?evidence=missing" className="btn btn-secondary btn-sm">
            View missing evidence
          </Link>
        )}
      </div>

      <div className="flex-between mb-16">
        <h2 style={{ margin: 0 }}>Upcoming</h2>
        <Link to="/upcoming" className="btn btn-ghost btn-sm">
          View all
        </Link>
      </div>
      <div className="card">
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
    </div>
  );
}
