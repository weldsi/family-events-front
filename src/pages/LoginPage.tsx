import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { apiJson } from '@/api/http';
import { UK } from '@/locale/uk';
import { ApiError } from '@/types/api-error';
import type { AuthUser } from '@/types/user';
import { useAuthStore } from '@/stores/auth-store';

const schema = z.object({
  email: z.string().email(UK.auth.emailInvalid),
  password: z.string().min(8, UK.auth.passwordMin),
});

type FormValues = z.infer<typeof schema>;

type LoginResponse = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
};

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';
  const setSession = useAuthStore((s) => s.setSession);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const data = await apiJson<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setSession(data);
      navigate(from, { replace: true });
    } catch (e) {
      if (e instanceof ApiError) {
        setFormError(e.body.message);
        return;
      }
      setFormError(UK.auth.loginFailed);
    }
  });

  return (
    <section className="page auth-shell">
      <div className="auth-card">
        <h1>{UK.auth.signInTitle}</h1>
        <p className="page-lead" style={{ marginBottom: '1.25rem' }}>
          {UK.auth.signInLead}
        </p>
        <form className="form" onSubmit={onSubmit} noValidate>
          <label className="field">
            <span>{UK.auth.email}</span>
            <input type="email" autoComplete="email" {...register('email')} />
            {errors.email && <small className="error">{errors.email.message}</small>}
          </label>
          <label className="field">
            <span>{UK.auth.password}</span>
            <input type="password" autoComplete="current-password" {...register('password')} />
            {errors.password && <small className="error">{errors.password.message}</small>}
          </label>
          {formError && <p className="callout-error">{formError}</p>}
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? UK.auth.signingIn : UK.auth.signInSubmit}
          </button>
        </form>
        <div className="auth-footer">
          <p style={{ margin: '0 0 0.5rem' }}>
            <Link to="/forgot-password">{UK.auth.forgot}</Link>
          </p>
          <p style={{ margin: 0 }}>
            {UK.auth.noAccount} <Link to="/register">{UK.auth.createOne}</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
