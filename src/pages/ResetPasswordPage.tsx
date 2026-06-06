import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { apiVoid } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';

const schema = z.object({
  newPassword: z.string().min(8, UK.auth.passwordMin),
});

type FormValues = z.infer<typeof schema>;

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = useMemo(() => params.get('token') ?? '', [params]);
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (values) => {
    if (!token) {
      setFormError(UK.resetPassword.missingToken);
      return;
    }
    setFormError(null);
    try {
      await apiVoid('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword: values.newPassword }),
      });
      setDone(true);
    } catch (e) {
      if (e instanceof ApiError) {
        setFormError(e.body.message);
        return;
      }
      setFormError(UK.resetPassword.failed);
    }
  });

  if (!token) {
    return (
      <section className="page">
        <h1>{UK.resetPassword.title}</h1>
        <p className="error">{UK.resetPassword.invalidLink}</p>
        <p>
          <Link to="/forgot-password">{UK.resetPassword.requestNew}</Link>
        </p>
      </section>
    );
  }

  return (
    <section className="page">
      <h1>{UK.resetPassword.title}</h1>
      {done ? (
        <p>
          {UK.resetPassword.updated} <Link to="/login">{UK.resetPassword.signIn}</Link>
        </p>
      ) : (
        <form className="form" onSubmit={onSubmit} noValidate>
          <label className="field">
            <span>{UK.resetPassword.newPassword}</span>
            <input type="password" autoComplete="new-password" {...register('newPassword')} />
            {errors.newPassword && <small className="error">{errors.newPassword.message}</small>}
          </label>
          {formError && <p className="error">{formError}</p>}
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? UK.resetPassword.saving : UK.resetPassword.save}
          </button>
        </form>
      )}
    </section>
  );
}
