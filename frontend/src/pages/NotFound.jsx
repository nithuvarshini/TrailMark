import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="auth-shell">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div className="auth-logo" style={{ justifyContent: 'center' }}>
          <span className="blaze" aria-hidden="true" /> TrailMark
        </div>
        <h1 style={{ fontSize: '2.6rem' }}>404</h1>
        <p className="text-soft">This trail runs out here — the page you're looking for doesn't exist.</p>
        <Link to="/dashboard" className="btn btn-primary mt-16">
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
