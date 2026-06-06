import { ApiError, type ApiErrorBody } from '@/types/api-error';
import { UK } from '@/locale/uk';

export function parseApiError(status: number, payload: unknown): ApiError {
  if (payload && typeof payload === 'object' && 'code' in payload && 'message' in payload) {
    const p = payload as ApiErrorBody;
    return new ApiError(status, {
      code: String(p.code),
      message: String(p.message),
      details: p.details,
      path: p.path,
      timestamp: p.timestamp,
    });
  }

  return new ApiError(status, {
    code: 'UNKNOWN',
    message: typeof payload === 'string' ? payload : UK.common.requestFailed,
  });
}
