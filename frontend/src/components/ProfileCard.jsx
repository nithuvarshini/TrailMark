export default function ProfileCard({ user }) {
  const initials = user?.name
    ?.split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="card flex gap-12" style={{ alignItems: 'center' }}>
      <div
        className="avatar-btn"
        style={{ width: 56, height: 56, fontSize: '1.2rem' }}
        aria-hidden="true"
      >
        {initials || 'U'}
      </div>
      <div>
        <h3 style={{ margin: 0 }}>{user?.name}</h3>
        <div className="text-soft">{user?.email}</div>
        {user?.bio && <p className="mt-16" style={{ marginBottom: 0 }}>{user.bio}</p>}
      </div>
    </div>
  );
}
