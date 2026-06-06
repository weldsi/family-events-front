import { useState } from 'react';
import { UK } from '@/locale/uk';
import { switchActiveContext } from '@/lib/context-api';
import { hasCapability } from '@/lib/me-mapper';
import { useAuthStore } from '@/stores/auth-store';

export function ContextSwitcher() {
  const user = useAuthStore((s) => s.user);
  const [pending, setPending] = useState(false);

  if (!user || !hasCapability(user, 'VENDOR')) {
    return null;
  }

  const setContext = async (context: 'personal' | 'business') => {
    if (user.activeContext === context || pending) return;
    setPending(true);
    try {
      await switchActiveContext(context);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="context-switcher" role="group" aria-label={UK.nav.contextLabel}>
      <button
        type="button"
        className={`context-switcher__btn${user.activeContext === 'personal' ? ' is-active' : ''}`}
        disabled={pending}
        onClick={() => void setContext('personal')}
      >
        {UK.nav.contextPersonal}
      </button>
      <button
        type="button"
        className={`context-switcher__btn${user.activeContext === 'business' ? ' is-active' : ''}`}
        disabled={pending}
        onClick={() => void setContext('business')}
      >
        {UK.nav.contextBusiness}
      </button>
    </div>
  );
}
