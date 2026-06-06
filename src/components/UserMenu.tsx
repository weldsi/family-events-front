import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiVoid } from '@/api/http';
import { UK } from '@/locale/uk';
import { useAuthStore } from '@/stores/auth-store';

export function UserMenu() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clear = useAuthStore((s) => s.clear);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  if (!user) return null;

  const logout = async () => {
    if (refreshToken) {
      try {
        await apiVoid('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        /* ignore */
      }
    }
    clear();
    navigate('/');
  };

  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();

  return (
    <div className="user-menu" ref={wrapRef}>
      <button
        type="button"
        className={`user-menu__trigger${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="user-menu__avatar" aria-hidden="true">
          {initials}
        </span>
        <span className="user-menu__name">{user.firstName}</span>
      </button>
      {open && (
        <div className="user-menu__panel" role="menu">
          <Link to="/dashboard" className="user-menu__item" role="menuitem" onClick={() => setOpen(false)}>
            {UK.nav.dashboard}
          </Link>
          <Link to="/settings" className="user-menu__item" role="menuitem" onClick={() => setOpen(false)}>
            {UK.nav.settings}
          </Link>
          <button type="button" className="user-menu__item user-menu__item--danger" onClick={() => void logout()}>
            {UK.nav.logout}
          </button>
        </div>
      )}
    </div>
  );
}
