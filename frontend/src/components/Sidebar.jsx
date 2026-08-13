import { NavLink } from 'react-router-dom';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/milestones', label: 'Milestones' },
  { to: '/documents', label: 'Documents' },
  { to: '/upload', label: 'Upload' },
  { to: '/upcoming', label: 'Upcoming' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/profile', label: 'Profile' },
];

export default function Sidebar({ open }) {
  return (
    <nav className={`sidebar${open ? ' open' : ''}`} aria-label="Primary">
      {LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
        >
          <span className="sidebar-icon" aria-hidden="true" />
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}
