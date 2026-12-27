import { Link } from 'react-router-dom';
export function Brand({ to = '/login' }: { to?: string }) {
  return (
    <Link to={to} className="brand" aria-label="ProjectHub">
      <span className="brand-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>
        Project<span className="brand-light">Hub</span>
        <span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
