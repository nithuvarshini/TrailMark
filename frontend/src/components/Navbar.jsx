import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  function handleSearchSubmit(e) {
    e.preventDefault();
    navigate(`/milestones?q=${encodeURIComponent(query)}`);
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const initials = user?.name
    ?.split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className="navbar">
      <button
        className="btn btn-ghost btn-sm"
        style={{ display: 'none' }}
        id="sidebar-toggle"
        onClick={onToggleSidebar}
        aria-label="Toggle navigation"
      >
        ☰
      </button>
      <Link to="/dashboard" className="navbar-brand">
        <span className="blaze" aria-hidden="true" />
        TrailMark
      </Link>

      <form className="navbar-search" onSubmit={handleSearchSubmit} role="search">
        <input
          type="search"
          placeholder="Search milestones, skills, tech..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search milestones"
        />
      </form>

      <div className="navbar-actions">
        <Link to="/milestones/new" className="btn btn-primary btn-sm">
          + Add Milestone
        </Link>
        <div style={{ position: 'relative' }}>
          <button className="avatar-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Account menu">
            {initials || 'U'}
          </button>
          {menuOpen && (
            <div
              className="card"
              style={{
                position: 'absolute',
                right: 0,
                top: 42,
                minWidth: 160,
                padding: 8,
                zIndex: 30,
              }}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <Link
                to="/profile"
                className="sidebar-link"
                onClick={() => setMenuOpen(false)}
              >
                Profile
              </Link>
              <button className="sidebar-link btn-block" style={{ border: 'none', textAlign: 'left' }} onClick={handleLogout}>
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
