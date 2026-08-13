const CATEGORIES = [
  'Project',
  'Certification',
  'Internship',
  'Workshop',
  'Hackathon',
  'Research Paper',
  'Competition',
  'Technical Event',
  'Award',
  'Volunteering',
  'Course',
  'Freelance Work',
];

export default function FilterPanel({ filters, onChange, years }) {
  function update(key, value) {
    onChange({ ...filters, [key]: value });
  }

  const hasActiveFilter = filters.category || filters.year || filters.status || filters.q || filters.evidence;

  return (
    <div className="filter-panel">
      <select value={filters.category || ''} onChange={(e) => update('category', e.target.value)}>
        <option value="">All categories</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>

      <select value={filters.year || ''} onChange={(e) => update('year', e.target.value)}>
        <option value="">All years</option>
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>

      <select value={filters.status || ''} onChange={(e) => update('status', e.target.value)}>
        <option value="">Any status</option>
        <option value="completed">Completed</option>
        <option value="ongoing">Ongoing</option>
        <option value="planned">Planned</option>
      </select>

      <select value={filters.evidence || ''} onChange={(e) => update('evidence', e.target.value)}>
        <option value="">Any evidence</option>
        <option value="present">Has evidence</option>
        <option value="missing">Missing evidence</option>
      </select>

      <select value={filters.sort || 'newest'} onChange={(e) => update('sort', e.target.value)}>
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
      </select>

      {hasActiveFilter && (
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => onChange({ q: '', category: '', year: '', status: '', evidence: '', sort: filters.sort })}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
