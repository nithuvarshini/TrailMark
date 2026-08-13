import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import FileViewer from '../components/FileViewer';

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

const EMPTY = {
  title: '',
  category: 'Project',
  description: '',
  organization: '',
  technologies: '',
  skills: '',
  tags: '',
  startDate: '',
  endDate: '',
  status: 'completed',
  githubLink: '',
  demoLink: '',
  verificationLink: '',
};

export default function MilestoneForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState(EMPTY);
  const [files, setFiles] = useState([]);
  const [existingFiles, setExistingFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (!isEdit) return;
    api
      .getMilestone(id)
      .then(({ milestone: m }) => {
        setForm({
          title: m.title,
          category: m.category,
          description: m.description,
          organization: m.organization,
          technologies: (m.technologies || []).join(', '),
          skills: (m.skills || []).join(', '),
          tags: (m.tags || []).join(', '),
          startDate: m.startDate,
          endDate: m.endDate,
          status: m.status,
          githubLink: m.links?.github || '',
          demoLink: m.links?.demo || '',
          verificationLink: m.links?.verification || '',
        });
        setExistingFiles(m.files || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function validate() {
    const next = {};
    if (!form.title.trim()) next.title = 'Title is required.';
    if (!form.category) next.category = 'Choose a category.';
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      next.endDate = 'End date cannot be before start date.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      files.forEach((f) => formData.append('files', f));

      if (isEdit) {
        const { duplicateWarnings } = await api.updateMilestone(id, formData);
        showToast('Milestone updated.', 'success');
        (duplicateWarnings || []).forEach((w) =>
          showToast(`"${w.filename}" looks identical to a file already on "${w.matchedMilestoneTitle}".`, 'info')
        );
        navigate(`/milestones/${id}`);
      } else {
        const { milestone, duplicateWarnings } = await api.createMilestone(formData);
        showToast('Milestone created.', 'success');
        (duplicateWarnings || []).forEach((w) =>
          showToast(`"${w.filename}" looks identical to a file already on "${w.matchedMilestoneTitle}".`, 'info')
        );
        navigate(`/milestones/${milestone.id}`);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="empty-state">
        <span className="spinner" /> Loading milestone...
      </div>
    );
  }

  return (
    <div className="card" style={{ maxWidth: 720 }}>
      <h1>{isEdit ? 'Edit milestone' : 'Add a milestone'}</h1>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="title">Title</label>
          <input id="title" type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          {errors.title && <div className="field-error">{errors.title}</div>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="category">Category</label>
            <select id="category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select id="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="completed">Completed</option>
              <option value="ongoing">Ongoing</option>
              <option value="planned">Planned</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="organization">Organization</label>
          <input
            id="organization"
            type="text"
            value={form.organization}
            onChange={(e) => setForm({ ...form, organization: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="startDate">Start date</label>
            <input id="startDate" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="endDate">End date</label>
            <input id="endDate" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            {errors.endDate && <div className="field-error">{errors.endDate}</div>}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="technologies">Technologies (comma separated)</label>
          <input
            id="technologies"
            type="text"
            value={form.technologies}
            onChange={(e) => setForm({ ...form, technologies: e.target.value })}
            placeholder="React, Node.js, PostgreSQL"
          />
        </div>
        <div className="form-group">
          <label htmlFor="skills">Skills (comma separated)</label>
          <input id="skills" type="text" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
        </div>
        <div className="form-group">
          <label htmlFor="tags">Tags (comma separated)</label>
          <input id="tags" type="text" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="githubLink">GitHub link</label>
            <input id="githubLink" type="text" value={form.githubLink} onChange={(e) => setForm({ ...form, githubLink: e.target.value })} />
          </div>
          <div className="form-group">
            <label htmlFor="demoLink">Live demo link</label>
            <input id="demoLink" type="text" value={form.demoLink} onChange={(e) => setForm({ ...form, demoLink: e.target.value })} />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="verificationLink">Verification link</label>
          <input
            id="verificationLink"
            type="text"
            value={form.verificationLink}
            onChange={(e) => setForm({ ...form, verificationLink: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label htmlFor="files">
            {isEdit ? 'Add more supporting files' : 'Supporting files'}
          </label>
          <input id="files" type="file" multiple onChange={(e) => setFiles(Array.from(e.target.files))} />
          {files.length > 0 && (
            <div className="card-meta mt-16">{files.length} file(s) selected: {files.map((f) => f.name).join(', ')}</div>
          )}
        </div>

        {isEdit && existingFiles.length > 0 && (
          <div className="form-group">
            <label>Currently attached files</label>
            <FileViewer
              files={existingFiles}
              milestoneId={id}
              removable
              onFileRemoved={(filename) =>
                setExistingFiles((prev) => prev.filter((f) => f.filename !== filename))
              }
            />
          </div>
        )}

        <div className="flex gap-12 mt-16">
          <button className="btn btn-primary" disabled={submitting}>
            {submitting ? <span className="spinner" /> : isEdit ? 'Save changes' : 'Create milestone'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
