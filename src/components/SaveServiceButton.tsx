import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiJson, apiVoid } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { SavedServiceRow } from '@/types/saved-service';
import { useAuthStore } from '@/stores/auth-store';

export function SaveServiceButton({ serviceId }: { serviceId: string }) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();

  const { data: saved = [] } = useQuery({
    queryKey: ['saved-services'],
    queryFn: () => apiJson<SavedServiceRow[]>('/users/me/saved-services'),
    enabled: Boolean(accessToken),
  });

  const isSaved = saved.some((s) => s.service.id === serviceId);

  const save = useMutation({
    mutationFn: () => apiJson<{ ok: true }>(`/users/me/saved-services/${serviceId}`, { method: 'POST' }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['saved-services'] }),
  });

  const unsave = useMutation({
    mutationFn: () => apiVoid(`/users/me/saved-services/${serviceId}`, { method: 'DELETE' }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['saved-services'] }),
  });

  if (!accessToken) return null;

  const pending = save.isPending || unsave.isPending;
  const err = save.error ?? unsave.error;
  const errMsg = err instanceof ApiError ? err.body.message : null;

  return (
    <div className="save-service-wrap">
      <button
        type="button"
        className="btn-secondary"
        disabled={pending}
        onClick={() => (isSaved ? unsave.mutate() : save.mutate())}
      >
        {pending ? UK.savedServices.saving : isSaved ? UK.savedServices.unsave : UK.savedServices.save}
      </button>
      {errMsg && <p className="error small">{errMsg}</p>}
    </div>
  );
}
