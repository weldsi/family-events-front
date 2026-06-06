import { Link } from 'react-router-dom';
import { UK } from '@/locale/uk';

export function NotFoundPage() {
  return (
    <section className="page auth-shell">
      <div className="auth-card" style={{ maxWidth: 420 }}>
        <h1 style={{ marginTop: 0 }}>{UK.notFound.code}</h1>
        <p className="page-lead">{UK.notFound.lead}</p>
        <Link to="/" className="button-link">
          {UK.notFound.home}
        </Link>
      </div>
    </section>
  );
}
