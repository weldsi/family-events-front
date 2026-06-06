import { Link } from 'react-router-dom';
import { UK } from '@/locale/uk';
import { useAuthStore } from '@/stores/auth-store';

export function HomePage() {
  const user = useAuthStore((s) => s.user);

  if (user) {
    return (
      <section className="page home-welcome">
        <h1>
          {UK.home.welcomeBack}, {user.firstName}
        </h1>
        <p className="page-lead">{UK.home.welcomeLead}</p>
        <div className="hero-actions">
          <Link to="/dashboard" className="button-link">
            {UK.home.goDashboard}
          </Link>
          <Link to="/catalog" className="button-link btn-secondary">
            {UK.home.ctaCatalog}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page">
      <div className="hero">
        <div className="hero-brand" aria-hidden="true">
          <img
            src="/logo-mark.svg"
            width={64}
            height={64}
            alt=""
            className="hero-brand__logo"
            decoding="async"
          />
        </div>
        <h1>{UK.home.heroTitle}</h1>
        <p>{UK.home.heroLead}</p>
        <div className="hero-actions">
          <Link to="/register" className="button-link">
            {UK.home.ctaStart}
          </Link>
          <Link to="/login" className="button-link btn-secondary">
            {UK.home.ctaSignIn}
          </Link>
        </div>
        <p className="hero-code">{UK.home.demoHint}</p>
      </div>

      <div className="feature-grid">
        <div className="feature-card">
          <h3>{UK.home.feat1Title}</h3>
          <p>{UK.home.feat1Text}</p>
        </div>
        <div className="feature-card">
          <h3>{UK.home.feat2Title}</h3>
          <p>{UK.home.feat2Text}</p>
        </div>
        <div className="feature-card">
          <h3>{UK.home.feat3Title}</h3>
          <p>{UK.home.feat3Text}</p>
        </div>
      </div>
    </section>
  );
}
