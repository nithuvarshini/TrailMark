import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import FileViewer from '../components/FileViewer';
import ConfirmDialog from '../components/ConfirmDialog';

export default function MilestoneDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [milestone, setMilestone] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    api
      .getMilestone(id)
      .then((data) => setMilestone(data.milestone))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleDelete() {
    try {
      await api.deleteMilestone(id);
      showToast('Milestone deleted.', 'success');
      navigate('/milestones');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  if (loading) {
    return (
      <div className="empty-state">
        <span className="spinner" /> Loading milestone...
      </div>
    );
  }
  if (!milestone) return <div className="empty-state">Milestone not found.</div>;

  return (
    <div>
      <div className="flex-between mb-16">
        <div>
          <span className="badge">{milestone.category}</span>
          <h1 style={{ marginTop: 8 }}>{milestone.title}</h1>
          <p className="text-soft">
            {milestone.organization} · {milestone.startDate || '—'}
            {milestone.endDate ? ` → ${milestone.endDate}` : ''} · {milestone.status}
          </p>
        </div>
        <div className="flex gap-8">
          <Link to={`/milestones/${id}/edit`} className="btn btn-secondary">
            Edit
          </Link>
          <button className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
            Delete
          </button>
        </div>
      </div>

      {milestone.description && <p className="card">{milestone.description}</p>}

      <div className="grid-2col">
        <div className="card">
          <h3>Details</h3>
          {milestone.technologies?.length > 0 && (
            <p>
              <strong>Technologies:</strong> <span className="tag-row">{milestone.technologies.map((t) => <span key={t} className="tag-chip">{t}</span>)}</span>
            </p>
          )}
          {milestone.skills?.length > 0 && (
            <p>
              <strong>Skills:</strong> <span className="tag-row">{milestone.skills.map((s) => <span key={s} className="tag-chip">{s}</span>)}</span>
            </p>
          )}
          {milestone.tags?.length > 0 && (
            <p>
              <strong>Tags:</strong> <span className="tag-row">{milestone.tags.map((t) => <span key={t} className="tag-chip">{t}</span>)}</span>
            </p>
          )}
          <div className="flex gap-12 mt-16">
            {milestone.links?.github && (
              <a href={milestone.links.github} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                GitHub ↗
              </a>
            )}
            {milestone.links?.demo && (
              <a href={milestone.links.demo} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                Live demo ↗
              </a>
            )}
            {milestone.links?.verification && (
              <a href={milestone.links.verification} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                Verify ↗
              </a>
            )}
          </div>
        </div>

        <div className="card">
          <h3>Supporting evidence</h3>
          <FileViewer
            files={milestone.files}
            milestoneId={milestone.id}
            removable
            onFileRemoved={(filename) =>
              setMilestone((prev) => ({ ...prev, files: prev.files.filter((f) => f.filename !== filename) }))
            }
          />
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete milestone?"
        message={`"${milestone.title}" and its attached files will be permanently removed.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
