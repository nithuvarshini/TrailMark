import { Link } from 'react-router-dom';

const CATEGORY_BADGE = {
  Certification: 'gold',
  Award: 'gold',
};

export default function MilestoneCard({ milestone }) {
  const badgeClass = CATEGORY_BADGE[milestone.category] ? 'badge gold' : 'badge';
  return (
    <Link to={`/milestones/${milestone.id}`} className="milestone-card">
      <div className="milestone-card-top">
        <h3 style={{ margin: 0 }}>{milestone.title}</h3>
        <span className={badgeClass}>{milestone.category}</span>
      </div>
      {milestone.organization && <div className="card-meta">{milestone.organization}</div>}
      <div className="card-meta mono">
        {milestone.startDate || '—'} {milestone.endDate ? `→ ${milestone.endDate}` : ''}
      </div>
      {milestone.description && (
        <p className="text-soft" style={{ fontSize: '0.88rem', margin: 0 }}>
          {milestone.description.length > 110
            ? `${milestone.description.slice(0, 110)}…`
            : milestone.description}
        </p>
      )}
      {(milestone.technologies?.length > 0 || milestone.skills?.length > 0) && (
        <div className="tag-row">
          {milestone.technologies?.slice(0, 3).map((t) => (
            <span key={t} className="tag-chip">
              {t}
            </span>
          ))}
          {milestone.skills?.slice(0, 2).map((s) => (
            <span key={s} className="tag-chip">
              {s}
            </span>
          ))}
        </div>
      )}
      {milestone.files?.length > 0 && (
        <div className="card-meta">📎 {milestone.files.length} file(s) attached</div>
      )}
    </Link>
  );
}
