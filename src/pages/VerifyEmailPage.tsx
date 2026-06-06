import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiVoid } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = useMemo(() => params.get('token') ?? '', [params]);
  const [status, setStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        await apiVoid('/auth/verify-email', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        if (!cancelled) setStatus('ok');
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError) {
          setMessage(e.body.message);
        } else {
          setMessage(UK.verifyEmail.failed);
        }
        setStatus('err');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (!token) {
    return (
      <section className="page">
        <h1>{UK.verifyEmail.title}</h1>
        <p className="error">{UK.verifyEmail.invalidLink}</p>
        <p>
          <Link to="/login">{UK.verifyEmail.login}</Link>
        </p>
      </section>
    );
  }

  if (status === 'idle') {
    return (
      <section className="page">
        <h1>{UK.verifyEmail.title}</h1>
        <p>{UK.verifyEmail.verifying}</p>
      </section>
    );
  }

  return (
    <section className="page">
      <h1>{UK.verifyEmail.title}</h1>
      {status === 'ok' ? (
        <p>
          {UK.verifyEmail.success} <Link to="/login">{UK.verifyEmail.signIn}</Link>
        </p>
      ) : (
        <p className="error">{message}</p>
      )}
    </section>
  );
}
