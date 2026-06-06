import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { apiVoid } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';

const schema = z.object({
  email: z.string().email(UK.auth.emailInvalid),
});

type FormValues = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await apiVoid('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setDone(true);
    } catch (e) {
      if (e instanceof ApiError) {
        setFormError(e.body.message);
        return;
      }
      setFormError(UK.forgotPassword.fail);
    }
  });

  return (
    <section className="page auth-shell">
      <div className="auth-card" style={{ maxWidth: 440 }}>
        <h1 style={{ marginTop: 0 }}>{UK.forgotPassword.title}</h1>
        {done ? (
          <p className="muted">{UK.forgotPassword.done}</p>
        ) : (
          <form className="form" onSubmit={onSubmit} noValidate>
            <label className="field">
              <span>{UK.forgotPassword.email}</span>
              <input type="email" autoComplete="email" {...register('email')} />
              {errors.email && <small className="error">{errors.email.message}</small>}
            </label>
            {formError && <p className="callout-error">{formError}</p>}
            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? UK.forgotPassword.sending : UK.forgotPassword.send}
            </button>
          </form>
        )}
        <p className="auth-footer" style={{ border: 'none', marginTop: '1rem' }}>
          <Link to="/login">{UK.forgotPassword.back}</Link>
        </p>
      </div>
    </section>
  );
}
