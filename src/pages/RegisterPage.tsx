import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { apiJson } from '@/api/http';
import { UK } from '@/locale/uk';
import type { AuthUser } from '@/types/user';
import { ApiError } from '@/types/api-error';
import { useAuthStore } from '@/stores/auth-store';

const schema = z
  .object({
    email: z.string().email(UK.auth.emailInvalid),
    password: z.string().min(8, UK.auth.passwordMin),
    firstName: z.string().min(1, UK.auth.nameRequired),
    lastName: z.string().min(1, UK.auth.nameRequired),
    registerAsVendor: z.boolean(),
    companyName: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.registerAsVendor && (!data.companyName || !data.companyName.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: UK.auth.companyRequired,
        path: ['companyName'],
      });
    }
  });

type FormValues = z.infer<typeof schema>;

type RegisterResponse = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
};

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { registerAsVendor: false },
  });

  const registerAsVendor = watch('registerAsVendor');

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const data = await apiJson<RegisterResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: values.email,
          password: values.password,
          firstName: values.firstName,
          lastName: values.lastName,
          registerAsVendor: values.registerAsVendor,
          companyName: values.registerAsVendor ? values.companyName?.trim() : undefined,
        }),
      });
      setSession(data);
      navigate('/dashboard', { replace: true });
    } catch (e) {
      if (e instanceof ApiError) {
        setFormError(e.body.message);
        return;
      }
      setFormError(UK.auth.regFailed);
    }
  });

  return (
    <section className="page auth-shell">
      <div className="auth-card">
        <h1>{UK.auth.registerTitle}</h1>
        <p className="page-lead" style={{ marginBottom: '1.25rem' }}>
          {UK.auth.registerLead}
        </p>
        <form className="form" onSubmit={onSubmit} noValidate>
          <label className="field">
            <span>{UK.auth.email}</span>
            <input type="email" autoComplete="email" {...register('email')} />
            {errors.email && <small className="error">{errors.email.message}</small>}
          </label>
          <label className="field">
            <span>{UK.auth.password}</span>
            <input type="password" autoComplete="new-password" {...register('password')} />
            {errors.password && <small className="error">{errors.password.message}</small>}
          </label>
          <label className="field">
            <span>{UK.auth.firstName}</span>
            <input {...register('firstName')} />
          </label>
          <label className="field">
            <span>{UK.auth.lastName}</span>
            <input {...register('lastName')} />
          </label>
          <label className="field field--checkbox">
            <input type="checkbox" {...register('registerAsVendor')} />
            <span>{UK.auth.registerAsVendor}</span>
          </label>
          {registerAsVendor && (
            <label className="field">
              <span>{UK.auth.companyName}</span>
              <input {...register('companyName')} />
              {errors.companyName && <small className="error">{errors.companyName.message}</small>}
            </label>
          )}
          {formError && <p className="callout-error">{formError}</p>}
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? UK.auth.registering : UK.auth.registerSubmit}
          </button>
        </form>
        <div className="auth-footer">
          <p style={{ margin: 0 }}>
            {UK.auth.hasAccount} <Link to="/login">{UK.auth.signInLink}</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
