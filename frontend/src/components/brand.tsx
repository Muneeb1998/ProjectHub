import { Link } from 'react-router-dom';
export function Brand() {
  return (
    <Link to="/login" className="brand" aria-label="ProjectHub">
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
