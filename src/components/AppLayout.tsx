import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ContextSwitcher } from '@/components/ContextSwitcher';
import { NotificationsDropdown } from '@/components/NotificationsDropdown';
import { UserMenu } from '@/components/UserMenu';
import { UK } from '@/locale/uk';
import { hasCapability } from '@/lib/me-mapper';
import { useAuthStore } from '@/stores/auth-store';

export function AppLayout() {
  const user = useAuthStore((s) => s.user);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isBusiness = user?.activeContext === 'business';
  const personal = !isBusiness;

  const primaryLinks = user
    ? isBusiness
      ? [
          { to: '/vendor/bookings', label: UK.nav.incomingBookings },
          { to: '/vendor/services', label: UK.nav.services },
          { to: '/catalog', label: UK.nav.catalog },
        ]
      : [
          { to: '/dashboard', label: UK.nav.dashboard },
          ...(hasCapability(user, 'ORGANIZER')
            ? [
                { to: '/events', label: UK.nav.events },
                { to: '/bookings', label: UK.nav.myBookings },
              ]
            : []),
          ...(hasCapability(user, 'GUEST')
            ? [{ to: '/invitations', label: UK.nav.invitations }]
            : []),
          { to: '/catalog', label: UK.nav.catalog },
        ]
    : [
        { to: '/catalog', label: UK.nav.catalog },
      ];

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-header__inner">
          <Link to="/" className="brand brand--with-logo" onClick={() => setMobileOpen(false)}>
            <img
              src="/logo-mark.svg"
              width={36}
              height={36}
              className="brand__mark"
              alt=""
              decoding="async"
            />
            <span className="brand__text">{UK.brand}</span>
          </Link>

          {user ? (
            <button
              type="button"
              className="nav-burger"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? UK.nav.menuClose : UK.nav.menuOpen}
              onClick={() => setMobileOpen((v) => !v)}
            >
              <span />
              <span />
              <span />
            </button>
          ) : null}

          <nav
            className={`nav app-nav--primary${mobileOpen ? ' nav--open' : ''}`}
            aria-label="Головна навігація"
          >
            <div className="nav__links">
              {!user && (
                <Link to="/catalog" className="nav-link" onClick={() => setMobileOpen(false)}>
                  {UK.nav.catalog}
                </Link>
              )}
              {primaryLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="nav-link"
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            {user ? (
              <div className="nav__account">
                {personal ? <ContextSwitcher /> : null}
                <NotificationsDropdown />
                <UserMenu />
              </div>
            ) : (
              <div className="nav__account">
                <Link to="/login" className="nav-link" onClick={() => setMobileOpen(false)}>
                  {UK.nav.login}
                </Link>
                <Link to="/register" className="button-link" onClick={() => setMobileOpen(false)}>
                  {UK.nav.register}
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
