import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import SearchBar from '../components/SearchBar';
import FilterPanel from '../components/FilterPanel';
import MilestoneCard from '../components/MilestoneCard';

export default function Milestones() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);

  const filters = useMemo(
    () => ({
      q: searchParams.get('q') || '',
      category: searchParams.get('category') || '',
      year: searchParams.get('year') || '',
      status: searchParams.get('status') || '',
      evidence: searchParams.get('evidence') || '',
      sort: searchParams.get('sort') || 'newest',
    }),
    [searchParams]
  );

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
    api
      .getMilestones(`?${params.toString()}`)
      .then((data) => setMilestones(data.milestones))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    load();
  }, [load]);

  function updateFilters(next) {
    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => v && params.set(k, v));
    setSearchParams(params);
  }

  const years = useMemo(() => {
    const set = new Set(milestones.map((m) => (m.startDate || '').slice(0, 4)).filter(Boolean));
    return Array.from(set).sort().reverse();
  }, [milestones]);

  const bannerText =
    filters.evidence === 'missing'
      ? "Showing milestones missing evidence — attach a certificate, screenshot, or report to each one."
      : filters.evidence === 'present'
      ? 'Showing milestones that already have evidence attached.'
      : filters.category
      ? `Showing "${filters.category}" milestones.`
      : null;

  return (
    <div>
      <h1>Milestones</h1>
      {bannerText && (
        <div className="card mb-16" style={{ borderLeft: '4px solid var(--trail)' }}>
          {bannerText} <Link to="/milestones">Clear this filter</Link>
        </div>
      )}
      <SearchBar value={filters.q} onSearch={(q) => updateFilters({ ...filters, q })} placeholder="Search by title, tech, org, skill..." />
      <FilterPanel filters={filters} onChange={updateFilters} years={years} />

      {loading ? (
        <div className="empty-state">
          <span className="spinner" /> Loading milestones...
        </div>
      ) : milestones.length === 0 ? (
        <div className="empty-state">No milestones match these filters yet.</div>
      ) : (
        <div className="milestones-grid">
          {milestones.map((m) => (
            <MilestoneCard key={m.id} milestone={m} />
          ))}
        </div>
      )}
    </div>
  );
}
