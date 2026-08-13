import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

export default function Upload() {
  const { showToast } = useToast();
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null); // { milestone, fileCount }

  useEffect(() => {
    api
      .getMilestones('')
      .then((data) => {
        setMilestones(data.milestones);
        if (data.milestones.length) setSelectedId(data.milestones[0].id);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleUpload(e) {
    e.preventDefault();
    if (!selectedId) {
      showToast('Choose a milestone to attach files to.', 'error');
      return;
    }
    if (!files.length) {
      showToast('Choose at least one file.', 'error');
      return;
    }
    setUploading(true);
    setResult(null);
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      const { milestone, duplicateWarnings } = await api.attachFiles(selectedId, formData);
      showToast(`${files.length} file(s) attached to "${milestone.title}".`, 'success');
      (duplicateWarnings || []).forEach((w) =>
        showToast(`"${w.filename}" looks identical to a file already on "${w.matchedMilestoneTitle}".`, 'info')
      );
      setResult({ milestone, fileCount: files.length });
      setFiles([]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return (
      <div className="empty-state">
        <span className="spinner" /> Loading your milestones...
      </div>
    );
  }

  if (!milestones.length) {
    return (
      <div>
        <h1>Upload</h1>
        <div className="empty-state">
          You need a milestone before you can attach files to it.{' '}
          <Link to="/milestones/new">Create your first milestone</Link>.
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1>Upload</h1>
      <p className="text-soft">
        Files always attach to a specific milestone, so you'll always know exactly where they went.
      </p>

      <div className="card" style={{ maxWidth: 520 }}>
        <form onSubmit={handleUpload}>
          <div className="form-group">
            <label htmlFor="milestone">Attach to milestone</label>
            <select id="milestone" value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              {milestones.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} ({m.category})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="files">Files</label>
            <input id="files" type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files))} />
            {files.length > 0 && (
              <div className="card-meta mt-16">{files.length} file(s) selected: {files.map((f) => f.name).join(', ')}</div>
            )}
          </div>
          <button className="btn btn-primary btn-block" disabled={uploading}>
            {uploading ? <span className="spinner" /> : 'Upload'}
          </button>
        </form>
      </div>

      {result && (
        <div className="card mt-16" style={{ maxWidth: 520, borderLeft: '4px solid var(--moss)' }}>
          <strong>
            {result.fileCount} file{result.fileCount === 1 ? '' : 's'} attached to "{result.milestone.title}"
          </strong>
          <div className="flex gap-12 mt-16">
            <Link to={`/milestones/${result.milestone.id}`} className="btn btn-secondary btn-sm">
              View Milestone
            </Link>
            <Link to="/documents" className="btn btn-secondary btn-sm">
              View in Documents
            </Link>
          </div>
        </div>
      )}

      <p className="text-soft mt-16">
        Don't see the milestone you need? <Link to="/milestones/new">Create a new one</Link> — you can attach files directly while creating it.
      </p>
    </div>
  );
}
