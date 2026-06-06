export type ApiErrorBody = {
  code: string;
  message: string;
  details?: unknown;
  path?: string;
  timestamp?: string;
};

export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}
