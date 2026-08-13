import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client';

const CATEGORY_BADGE_GOLD = new Set(['Certification', 'Award']);

export default function PublicProfile() {
  const { shareId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getPublicProfile(shareId)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [shareId]);

  if (loading) {
    return (
      <div className="auth-shell">
        <span className="spinner" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="auth-shell">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div className="auth-logo" style={{ justifyContent: 'center' }}>
            <span className="blaze" aria-hidden="true" /> TrailMark
          </div>
          <p className="text-soft">{error || 'This profile could not be found.'}</p>
        </div>
      </div>
    );
  }

  const { profile, stats, milestones } = data;
  const initials = profile.name
    ?.split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header className="navbar" style={{ justifyContent: 'center' }}>
        <span className="navbar-brand" style={{ pointerEvents: 'none' }}>
          <span className="blaze" aria-hidden="true" /> TrailMark
        </span>
      </header>

      <div className="app-content" style={{ maxWidth: 900 }}>
        <div className="card flex gap-12" style={{ alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
          <div className="avatar-btn" style={{ width: 64, height: 64, fontSize: '1.4rem' }} aria-hidden="true">
            {initials || 'U'}
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <h1 style={{ margin: 0 }}>{profile.name}</h1>
            {(profile.course || profile.yearOfStudy) && (
              <div className="text-soft" style={{ fontWeight: 600 }}>
                {[profile.course, profile.yearOfStudy].filter(Boolean).join(' · ')}
              </div>
            )}
            {profile.bio && <p className="text-soft" style={{ margin: '4px 0 0' }}>{profile.bio}</p>}
          </div>
          {profile.cgpa !== null && profile.cgpa !== undefined && (
            <div className="stat-card" style={{ minWidth: 120, textAlign: 'center' }}>
              <span className="stat-value">{profile.cgpa}</span>
              <span className="stat-label">CGPA</span>
            </div>
          )}
        </div>

        <div className="dashboard-grid">
          <div className="stat-card">
            <span className="stat-value">{stats.totalMilestones}</span>
            <span className="stat-label">Milestones</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.skills}</span>
            <span className="stat-label">Skills</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.technologies}</span>
            <span className="stat-label">Technologies</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.organizations}</span>
            <span className="stat-label">Organizations</span>
          </div>
        </div>

        {profile.semesters?.length > 0 && (
          <div className="card mb-16">
            <h3>Academic performance</h3>
            <table>
              <thead>
                <tr>
                  <th>Semester</th>
                  <th>GPA</th>
                </tr>
              </thead>
              <tbody>
                {profile.semesters.map((s) => (
                  <tr key={s.semester}>
                    <td>{s.semester}</td>
                    <td>{s.gpa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <h2>Journey</h2>
        {milestones.length === 0 ? (
          <div className="empty-state">Nothing shared yet.</div>
        ) : (
          <div className="milestones-grid">
            {milestones.map((m) => (
              <div className="milestone-card" key={m.id} style={{ cursor: 'default' }}>
                <div className="milestone-card-top">
                  <h3 style={{ margin: 0 }}>{m.title}</h3>
                  <span className={CATEGORY_BADGE_GOLD.has(m.category) ? 'badge gold' : 'badge'}>{m.category}</span>
                </div>
                {m.organization && <div className="card-meta">{m.organization}</div>}
                <div className="card-meta mono">
                  {m.startDate || '—'} {m.endDate ? `→ ${m.endDate}` : ''}
                </div>
                {m.description && (
                  <p className="text-soft" style={{ fontSize: '0.88rem', margin: 0 }}>
                    {m.description}
                  </p>
                )}
                {(m.technologies?.length > 0 || m.skills?.length > 0) && (
                  <div className="tag-row">
                    {m.technologies?.map((t) => (
                      <span key={t} className="tag-chip">
                        {t}
                      </span>
                    ))}
                    {m.skills?.map((s) => (
                      <span key={s} className="tag-chip">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-12">
                  {m.links?.github && (
                    <a href={m.links.github} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                      GitHub ↗
                    </a>
                  )}
                  {m.links?.demo && (
                    <a href={m.links.demo} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                      Demo ↗
                    </a>
                  )}
                  {m.links?.verification && (
                    <a href={m.links.verification} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                      Verify ↗
                    </a>
                  )}
                  {m.files?.length > 0 && (
                    <a
                      href={api.publicFileUrl(shareId, m.files[0].filename)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-ghost btn-sm"
                    >
                      View evidence ↗
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-soft mt-16" style={{ textAlign: 'center', fontSize: '0.8rem' }}>
          Shared via TrailMark — a professional journey platform.
        </p>
      </div>
    </div>
  );
}
