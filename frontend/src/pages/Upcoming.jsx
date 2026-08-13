import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';

const BUCKET_META = {
  overdue: { label: 'Overdue', icon: '⚠', color: 'var(--danger)' },
  due_soon: { label: 'Due soon', icon: '⚠', color: 'var(--gold)' },
  upcoming: { label: 'Upcoming', icon: '○', color: 'var(--moss)' },
  completed: { label: 'Completed', icon: '✓', color: 'var(--ink-soft)' },
};

export default function Upcoming() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ overdue: 0, due_soon: 0, upcoming: 0, completed: 0 });
  const [actions, setActions] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: '', dueDate: '', linkedMilestone: '' });
  const [submitting, setSubmitting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);

  function loadAll() {
    setLoading(true);
    Promise.all([api.getUpcoming(), api.getNextActions(), api.getMilestones('')])
      .then(([upcoming, nextActions, milestoneList]) => {
        setItems(upcoming.items);
        setCounts(upcoming.counts);
        setActions(nextActions.nextActions);
        setMilestones(milestoneList.milestones);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Title is required.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.createNextAction({
        title: form.title,
        dueDate: form.dueDate,
        linkedMilestone: form.linkedMilestone || undefined,
      });
      showToast('Next action added.', 'success');
      setForm({ title: '', dueDate: '', linkedMilestone: '' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleStatus(action) {
    try {
      await api.updateNextAction(action.id, { status: action.status === 'completed' ? 'pending' : 'completed' });
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function confirmDelete() {
    try {
      await api.deleteNextAction(pendingDelete.id);
      showToast('Next action deleted.', 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPendingDelete(null);
    }
  }

  const grouped = ['overdue', 'due_soon', 'upcoming', 'completed'].map((bucket) => ({
    bucket,
    meta: BUCKET_META[bucket],
    items: items.filter((i) => i.bucket === bucket),
  }));

  if (loading) {
    return (
      <div className="empty-state">
        <span className="spinner" /> Loading upcoming items...
      </div>
    );
  }

  return (
    <div>
      <h1>Upcoming</h1>
      <p className="text-soft">Milestone deadlines and your next actions, all in one simple list — no calendar required.</p>

      <div className="dashboard-grid">
        <div className="stat-card" style={{ borderColor: 'var(--danger)' }}>
          <span className="stat-value">{counts.overdue}</span>
          <span className="stat-label">Overdue</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{counts.due_soon}</span>
          <span className="stat-label">Due soon</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{counts.upcoming}</span>
          <span className="stat-label">Upcoming</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{counts.completed}</span>
          <span className="stat-label">Completed</span>
        </div>
      </div>

      <div className="grid-2col">
        <div className="card">
          <h3>Timeline</h3>
          {items.length === 0 ? (
            <div className="empty-state">Nothing here yet — add a next action below, or set a deadline on an ongoing/planned milestone.</div>
          ) : (
            grouped
              .filter((g) => g.items.length > 0)
              .map((g) => (
                <div key={g.bucket} className="mb-16">
                  <div className="card-meta" style={{ fontWeight: 600, color: g.meta.color, marginBottom: 6 }}>
                    {g.meta.label}
                  </div>
                  {g.items.map((i) => (
                    <div key={`${i.type}-${i.id}`} className="activity-item">
                      <span aria-hidden="true">{g.meta.icon}</span>
                      <div className="flex-between" style={{ flex: 1 }}>
                        <div>
                          {i.linkedMilestoneId ? (
                            <Link to={`/milestones/${i.linkedMilestoneId}`}>{i.title}</Link>
                          ) : (
                            <span>{i.title}</span>
                          )}
                          <div className="card-meta">{i.type === 'milestone' ? 'Milestone deadline' : 'Next action'}</div>
                        </div>
                        <span className="mono card-meta">{i.date || '—'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ))
          )}
        </div>

        <div>
          <div className="card mb-16">
            <h3>Add a next action</h3>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label htmlFor="title">What do you need to do?</label>
                <input
                  id="title"
                  type="text"
                  placeholder="e.g. Upload certificate, Update resume"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="dueDate">Due date (optional)</label>
                  <input id="dueDate" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
                </div>
                <div className="form-group">
                  <label htmlFor="linkedMilestone">Linked milestone (optional)</label>
                  <select id="linkedMilestone" value={form.linkedMilestone} onChange={(e) => setForm({ ...form, linkedMilestone: e.target.value })}>
                    <option value="">None</option>
                    {milestones.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? <span className="spinner" /> : 'Add next action'}
              </button>
            </form>
          </div>

          <div className="card">
            <h3>Your next actions</h3>
            {actions.length === 0 ? (
              <p className="text-soft">Nothing on your list yet.</p>
            ) : (
              actions.map((a) => (
                <div key={a.id} className="flex-between" style={{ padding: '8px 0', borderBottom: '1px dashed var(--line)' }}>
                  <div>
                    <label className="checkbox-row" style={{ marginBottom: 0 }}>
                      <input type="checkbox" checked={a.status === 'completed'} onChange={() => toggleStatus(a)} />
                      <span style={{ textDecoration: a.status === 'completed' ? 'line-through' : 'none' }}>{a.title}</span>
                    </label>
                    {a.dueDate && <div className="card-meta mono" style={{ marginLeft: 24 }}>{a.dueDate}</div>}
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => setPendingDelete(a)}>
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete this next action?"
        message={`"${pendingDelete?.title}" will be removed.`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
