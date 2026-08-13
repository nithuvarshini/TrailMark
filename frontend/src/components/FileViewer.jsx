import { useState } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';

function humanSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FileViewer({ files, milestoneId, onFileRemoved, removable = false }) {
  const { showToast } = useToast();
  const [downloading, setDownloading] = useState(null);
  const [removing, setRemoving] = useState(null);

  if (!files?.length) {
    return <p className="text-soft">No supporting files attached to this milestone.</p>;
  }

  async function handleDownload(f) {
    setDownloading(f.filename);
    try {
      await api.downloadFile(f.filename, f.originalName);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDownloading(null);
    }
  }

  async function handleRemove(f) {
    if (!milestoneId) return;
    setRemoving(f.filename);
    try {
      await api.deleteMilestoneFile(milestoneId, f.filename);
      showToast(`Removed "${f.originalName}".`, 'success');
      onFileRemoved?.(f.filename);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setRemoving(null);
    }
  }

  return (
    <div>
      {files.map((f) => (
        <div key={f.filename} className="card" style={{ marginBottom: 10, padding: 14 }}>
          <div className="flex-between">
            <div>
              <strong>{f.originalName}</strong>
              <div className="card-meta">
                {f.mimetype} · {humanSize(f.size)}
              </div>
            </div>
            <div className="flex gap-8">
              <button className="btn btn-secondary btn-sm" onClick={() => handleDownload(f)} disabled={downloading === f.filename}>
                {downloading === f.filename ? <span className="spinner" /> : 'Download'}
              </button>
              {removable && (
                <button className="btn btn-danger btn-sm" onClick={() => handleRemove(f)} disabled={removing === f.filename}>
                  {removing === f.filename ? <span className="spinner" /> : 'Remove'}
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
