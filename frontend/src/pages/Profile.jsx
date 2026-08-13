import { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ProfileCard from '../components/ProfileCard';

function computeCgpa(semesters) {
  const valid = semesters.filter((s) => s.gpa !== '' && !Number.isNaN(Number(s.gpa)));
  if (!valid.length) return null;
  const sum = valid.reduce((acc, s) => acc + Number(s.gpa), 0);
  return Number((sum / valid.length).toFixed(2));
}

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: user?.name || '', bio: user?.bio || '' });
  const [submitting, setSubmitting] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);

  const [academicForm, setAcademicForm] = useState({
    course: user?.course || '',
    yearOfStudy: user?.yearOfStudy || '',
  });
  const [semesters, setSemesters] = useState(
    user?.semesters?.length ? user.semesters : [{ semester: 'Semester 1', gpa: '' }]
  );
  const [academicSubmitting, setAcademicSubmitting] = useState(false);

  const liveCgpa = useMemo(() => computeCgpa(semesters), [semesters]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { user: updated } = await api.updateProfile(form);
      updateUser(updated);
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function addSemester() {
    setSemesters((prev) => [...prev, { semester: `Semester ${prev.length + 1}`, gpa: '' }]);
  }

  function removeSemester(index) {
    setSemesters((prev) => prev.filter((_, i) => i !== index));
  }

  function updateSemester(index, field, value) {
    setSemesters((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)));
  }

  async function handleAcademicSubmit(e) {
    e.preventDefault();
    setAcademicSubmitting(true);
    try {
      const { user: updated } = await api.updateProfile({ ...academicForm, semesters });
      updateUser(updated);
      showToast('Academic details saved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAcademicSubmitting(false);
    }
  }

  async function handleToggleShare() {
    setShareBusy(true);
    try {
      const { user: updated } = user.publicShareEnabled ? await api.disableShare() : await api.enableShare();
      updateUser(updated);
      showToast(updated.publicShareEnabled ? 'Public sharing turned on.' : 'Public sharing turned off.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setShareBusy(false);
    }
  }

  function handleCopyLink() {
    navigator.clipboard.writeText(shareUrl).then(
      () => showToast('Link copied to clipboard.', 'success'),
      () => showToast('Could not copy link — copy it manually.', 'error')
    );
  }

  const shareUrl = user?.shareId ? `${window.location.origin}/u/${user.shareId}` : '';

  return (
    <div>
      <h1>Profile</h1>
      <ProfileCard user={{ ...user, ...form }} />

      <div className="card mt-16" style={{ maxWidth: 560 }}>
        <h3>Edit profile</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Full name</label>
            <input id="name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="bio">Bio</label>
            <textarea id="bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="A short line about your journey so far." />
          </div>
          <button className="btn btn-primary" disabled={submitting}>
            {submitting ? <span className="spinner" /> : 'Save changes'}
          </button>
        </form>
      </div>

      <div className="card mt-16" style={{ maxWidth: 560 }}>
        <h3>Academic details</h3>
        <p className="text-soft" style={{ fontSize: '0.88rem' }}>
          Shown on your public profile like a digital resume, so a recruiter or teacher can see your
          course, year, and CGPA alongside your milestones — no separate PDF needed.
        </p>
        <form onSubmit={handleAcademicSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="course">Course / Program</label>
              <input
                id="course"
                type="text"
                placeholder="e.g. MSc AIML"
                value={academicForm.course}
                onChange={(e) => setAcademicForm({ ...academicForm, course: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="yearOfStudy">Year of study</label>
              <input
                id="yearOfStudy"
                type="text"
                placeholder="e.g. 3rd Year"
                value={academicForm.yearOfStudy}
                onChange={(e) => setAcademicForm({ ...academicForm, yearOfStudy: e.target.value })}
              />
            </div>
          </div>

          <label>Semester-wise GPA</label>
          {semesters.map((s, i) => (
            <div key={i} className="flex gap-8" style={{ marginBottom: 8, alignItems: 'center' }}>
              <input
                type="text"
                value={s.semester}
                onChange={(e) => updateSemester(i, 'semester', e.target.value)}
                style={{ flex: 2 }}
                placeholder="Semester name"
              />
              <input
                type="number"
                min="0"
                max="10"
                step="0.01"
                value={s.gpa}
                onChange={(e) => updateSemester(i, 'gpa', e.target.value)}
                style={{ flex: 1 }}
                placeholder="GPA"
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => removeSemester(i)}
                disabled={semesters.length === 1}
                aria-label={`Remove ${s.semester}`}
              >
                ✕
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-secondary btn-sm mb-16" onClick={addSemester}>
            + Add semester
          </button>

          <div className="card" style={{ background: 'var(--bg)', marginBottom: 16 }}>
            <span className="card-meta">Calculated CGPA (average across entered semesters)</span>
            <div className="stat-value" style={{ fontSize: '1.6rem' }}>
              {liveCgpa !== null ? liveCgpa : '—'}
            </div>
          </div>

          <button className="btn btn-primary" disabled={academicSubmitting}>
            {academicSubmitting ? <span className="spinner" /> : 'Save academic details'}
          </button>
        </form>
      </div>

      <div className="card mt-16" style={{ maxWidth: 560 }}>
        <h3>Share your journey</h3>
        <p className="text-soft" style={{ fontSize: '0.88rem' }}>
          Turn this on to get a public, read-only page and QR code — a digital resume showing your
          course, year, CGPA, milestones, skills, and technologies. No login required to view it.
          Perfect for a resume, LinkedIn, or handing a recruiter or teacher your phone to scan.
        </p>

        <div className="flex gap-12" style={{ alignItems: 'center', marginBottom: 16 }}>
          <button className="btn btn-primary" onClick={handleToggleShare} disabled={shareBusy}>
            {shareBusy ? (
              <span className="spinner" />
            ) : user?.publicShareEnabled ? (
              'Turn off public sharing'
            ) : (
              'Turn on public sharing'
            )}
          </button>
          <span className="card-meta">
            {user?.publicShareEnabled ? '🟢 Currently public' : '⚪ Currently private'}
          </span>
        </div>

        {user?.publicShareEnabled && shareUrl && (
          <div>
            <div
              style={{
                background: '#fff',
                padding: 16,
                borderRadius: 'var(--radius-md)',
                display: 'inline-block',
                border: '1px solid var(--line)',
              }}
            >
              <QRCodeSVG value={shareUrl} size={168} fgColor="#16241d" bgColor="#ffffff" />
            </div>
            <div className="form-group mt-16">
              <label htmlFor="shareUrl">Shareable link</label>
              <div className="flex gap-8">
                <input id="shareUrl" type="text" readOnly value={shareUrl} onFocus={(e) => e.target.select()} />
                <button className="btn btn-secondary" onClick={handleCopyLink}>
                  Copy
                </button>
              </div>
            </div>
            <a href={shareUrl} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              Open public page ↗
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
