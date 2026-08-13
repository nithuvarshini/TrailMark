import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable from '../components/DataTable';

function humanSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const TYPE_LABELS = {
  image: 'Image',
  pdf: 'PDF',
  doc: 'Word Doc',
  ppt: 'Presentation',
  zip: 'ZIP Archive',
  video: 'Video',
  other: 'Other',
};

export default function Documents() {
  const { showToast } = useToast();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [downloading, setDownloading] = useState(null);

  function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (type) params.set('type', type);
    api
      .getDocuments(`?${params.toString()}`)
      .then((data) => setDocuments(data.documents))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    const t = setTimeout(load, 200); // light debounce while typing
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, type]);

  async function handleDownload(doc) {
    setDownloading(doc.filename);
    try {
      await api.downloadFile(doc.filename, doc.originalName);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDownloading(null);
    }
  }

  async function confirmDelete() {
    try {
      await api.deleteMilestoneFile(pendingDelete.milestoneId, pendingDelete.filename);
      showToast('File deleted.', 'success');
      setDocuments((prev) => prev.filter((d) => d.filename !== pendingDelete.filename));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPendingDelete(null);
    }
  }

  const rows = documents.map((d) => ({ ...d, id: d.filename }));

  const columns = [
    { key: 'originalName', label: 'File' },
    { key: 'type', label: 'Type', render: (row) => <span className="badge">{TYPE_LABELS[row.type] || row.type}</span> },
    { key: 'size', label: 'Size', render: (row) => <span className="mono">{humanSize(row.size)}</span> },
    {
      key: 'uploadedAt',
      label: 'Uploaded',
      render: (row) => <span className="mono">{row.uploadedAt ? new Date(row.uploadedAt).toLocaleDateString() : '—'}</span>,
    },
    { key: 'milestoneTitle', label: 'Milestone', render: (row) => <Link to={`/milestones/${row.milestoneId}`}>{row.milestoneTitle}</Link> },
    {
      key: 'actions',
      label: 'Actions',
      sortable: false,
      render: (row) => (
        <div className="flex gap-8">
          <button className="btn btn-ghost btn-sm" onClick={() => handleDownload(row)} disabled={downloading === row.filename}>
            {downloading === row.filename ? <span className="spinner" /> : 'Download'}
          </button>
          <Link to={`/milestones/${row.milestoneId}`} className="btn btn-ghost btn-sm">
            View
          </Link>
          <button className="btn btn-danger btn-sm" onClick={() => setPendingDelete(row)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <h1>Documents</h1>
      <p className="text-soft">Every file you've uploaded, across every milestone, in one place.</p>

      <div className="filter-panel">
        <input type="search" placeholder="Search files or milestones..." value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} />
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {Object.entries(TYPE_LABELS).map(([val, label]) => (
            <option key={val} value={val}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="empty-state">
          <span className="spinner" /> Loading documents...
        </div>
      ) : (
        <DataTable columns={columns} rows={rows} emptyMessage="No documents match yet." />
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this file?"
        message={`"${pendingDelete?.originalName}" will be permanently removed from "${pendingDelete?.milestoneTitle}".`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
