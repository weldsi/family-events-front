import { apiJson } from '@/api/http';
import { meToAuthUser } from '@/lib/me-mapper';
import type { MeProfile } from '@/types/me';
import type { ActiveContext } from '@/types/user';
import { useAuthStore } from '@/stores/auth-store';

type ContextResponse = {
  context: ActiveContext;
  accessToken: string;
};

export async function switchActiveContext(context: ActiveContext): Promise<void> {
  const data = await apiJson<ContextResponse>('/users/me/context', {
    method: 'POST',
    body: JSON.stringify({ context }),
  });
  const { refreshToken, updateTokens, syncAuthUser } = useAuthStore.getState();
  if (refreshToken) {
    updateTokens(data.accessToken, refreshToken);
  }
  const me = await apiJson<MeProfile>('/users/me');
  syncAuthUser(meToAuthUser(me));
}
