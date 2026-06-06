import { useEffect, useState, type ReactNode } from 'react';
import { apiJson, refreshSession } from '@/api/http';
import { meToAuthUser } from '@/lib/me-mapper';
import { UK } from '@/locale/uk';
import type { MeProfile } from '@/types/me';
import { useAuthStore } from '@/stores/auth-store';

export function AuthBootstrap({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const { refreshToken, user, accessToken, syncAuthUser, clear } = useAuthStore.getState();

      if (!refreshToken || !user) {
        if (!cancelled) setReady(true);
        return;
      }

      try {
        let token = accessToken;
        if (!token) {
          const ok = await refreshSession();
          if (!ok) {
            clear();
            return;
          }
          if (cancelled) return;
          token = useAuthStore.getState().accessToken;
        }

        const needsProfile =
          !user.roles?.length || user.activeContext === undefined || user.activeContext === null;

        if (token && needsProfile) {
          const me = await apiJson<MeProfile>('/users/me');
          if (!cancelled) {
            syncAuthUser(meToAuthUser(me));
          }
        }
      } catch {
        clear();
      } finally {
        if (!cancelled) setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return <p className="muted">{UK.common.loading}</p>;
  }

  return children;
}
