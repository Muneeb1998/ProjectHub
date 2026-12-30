import type { MouseEventHandler } from 'react';
import { Link } from 'react-router-dom';
export function Brand({
  to = '/login',
  compact = false,
  onClick,
}: {
  to?: string;
  compact?: boolean;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <Link to={to} className="brand" aria-label="ProjectHub" onClick={onClick}>
      <span className="brand-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {!compact && (
        <span>
          Project<span className="brand-light">Hub</span>
          <span className="brand-dot">.</span>
        </span>
      )}
    </Link>
  );
}
