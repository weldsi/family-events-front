import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { apiJson, apiUploadAvatar } from '@/api/http';
import { FileUploadField } from '@/components/ui/FileUploadField';
import { SettingsTabs, type SettingsTab } from '@/components/ui/SettingsTabs';
import { UK } from '@/locale/uk';
import { hasCapability, meToAuthUser } from '@/lib/me-mapper';
import { ApiError } from '@/types/api-error';
import type { MeProfile } from '@/types/me';
import { useAuthStore } from '@/stores/auth-store';

const accountSchema = z.object({
  firstName: z.string().min(1, UK.auth.nameRequired).max(80),
  lastName: z.string().min(1, UK.auth.nameRequired).max(80),
  phone: z.string().max(32).optional().or(z.literal('')),
});

type AccountForm = z.infer<typeof accountSchema>;

const organizerSchema = z.object({
  timezone: z.string().min(1, UK.auth.nameRequired).max(64),
  celebrationStyle: z.enum(['classic', 'modern', 'rustic', 'kids']),
  defaultCity: z.string().max(120).optional().or(z.literal('')),
  budgetRange: z.enum(['low', 'mid', 'high']),
  preferredCategories: z.string().max(500).optional().or(z.literal('')),
});

type OrganizerForm = z.infer<typeof organizerSchema>;

const notifySchema = z.object({
  uiStyle: z.enum(['warm_minimal', 'corporate', 'classic']),
  notifySms: z.boolean(),
  themePreset: z.enum(['teal', 'sunset', 'navy']),
});

type NotifyForm = z.infer<typeof notifySchema>;

const vendorSchema = z.object({
  companyName: z.string().min(1, UK.auth.nameRequired).max(120),
  description: z.string().max(4000).optional().or(z.literal('')),
  categories: z.string(),
});

type VendorForm = z.infer<typeof vendorSchema>;

const guestSchema = z.object({
  displayName: z.string().max(120).optional().or(z.literal('')),
  dietaryNotes: z.string().max(2000).optional().or(z.literal('')),
});

type GuestForm = z.infer<typeof guestSchema>;

const THEME_PALETTES: Record<NotifyForm['themePreset'], string[]> = {
  teal: ['#0f766e', '#fbbf24', '#1e3a5f'],
  sunset: ['#c2410c', '#fbbf24', '#7c2d12'],
  navy: ['#1e3a5f', '#94a3b8', '#0f766e'],
};

function paletteToPreset(palette: unknown): NotifyForm['themePreset'] {
  if (!Array.isArray(palette)) return 'teal';
  const key = JSON.stringify(palette);
  for (const [preset, colors] of Object.entries(THEME_PALETTES)) {
    if (JSON.stringify(colors) === key) return preset as NotifyForm['themePreset'];
  }
  return 'teal';
}

export function SettingsPage() {
  const queryClient = useQueryClient();
  const syncAuthUser = useAuthStore((s) => s.syncAuthUser);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('account');

  const { data: me, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const profile = await apiJson<MeProfile>('/users/me');
      syncAuthUser(meToAuthUser(profile));
      return profile;
    },
  });

  const tabs = useMemo((): SettingsTab[] => {
    if (!me) return [];
    const list: SettingsTab[] = [{ id: 'account', label: UK.settings.tabAccount }];
    if (hasCapability(meToAuthUser(me), 'ORGANIZER')) {
      list.push({ id: 'organizer', label: UK.settings.tabOrganizer });
    }
    if (hasCapability(meToAuthUser(me), 'GUEST')) {
      list.push({ id: 'guest', label: UK.settings.tabGuest });
    }
    if (hasCapability(meToAuthUser(me), 'ORGANIZER')) {
      list.push({ id: 'notifications', label: UK.settings.tabNotifications });
    }
    list.push({ id: 'business', label: UK.settings.tabBusiness });
    return list;
  }, [me]);

  const accountForm = useForm<AccountForm>({
    resolver: zodResolver(accountSchema),
    defaultValues: { firstName: '', lastName: '', phone: '' },
  });

  const organizerForm = useForm<OrganizerForm>({
    resolver: zodResolver(organizerSchema),
    defaultValues: {
      timezone: 'Europe/Kyiv',
      celebrationStyle: 'classic',
      defaultCity: '',
      budgetRange: 'mid',
      preferredCategories: '',
    },
  });

  const notifyForm = useForm<NotifyForm>({
    resolver: zodResolver(notifySchema),
    defaultValues: { uiStyle: 'warm_minimal', notifySms: false, themePreset: 'teal' },
  });

  const vendorForm = useForm<VendorForm>({
    resolver: zodResolver(vendorSchema),
    defaultValues: { companyName: '', description: '', categories: '' },
  });

  const guestForm = useForm<GuestForm>({
    resolver: zodResolver(guestSchema),
    defaultValues: { displayName: '', dietaryNotes: '' },
  });

  const activateVendorForm = useForm<{ companyName: string }>({
    defaultValues: { companyName: '' },
  });

  useEffect(() => {
    if (!me) return;
    accountForm.reset({
      firstName: me.firstName,
      lastName: me.lastName,
      phone: me.phone ?? '',
    });
    if (me.organizerProfile) {
      const prefs = me.organizerProfile.preferences ?? {};
      organizerForm.reset({
        timezone: me.organizerProfile.timezone,
        celebrationStyle:
          (prefs.celebrationStyle as OrganizerForm['celebrationStyle']) ?? 'classic',
        defaultCity: String(prefs.defaultCity ?? ''),
        budgetRange: (prefs.budgetRange as OrganizerForm['budgetRange']) ?? 'mid',
        preferredCategories: Array.isArray(prefs.preferredCategories)
          ? (prefs.preferredCategories as string[]).join(', ')
          : '',
      });
      notifyForm.reset({
        uiStyle: (prefs.style as NotifyForm['uiStyle']) ?? 'warm_minimal',
        notifySms: Boolean(prefs.notifySms),
        themePreset: paletteToPreset(prefs.palette),
      });
    }
    if (me.vendorProfile) {
      vendorForm.reset({
        companyName: me.vendorProfile.companyName,
        description: me.vendorProfile.description ?? '',
        categories: me.vendorProfile.categories.join(', '),
      });
    }
    if (me.guestProfile) {
      guestForm.reset({
        displayName: me.guestProfile.displayName ?? '',
        dietaryNotes: me.guestProfile.dietaryNotes ?? '',
      });
    }
  }, [me, accountForm, organizerForm, notifyForm, vendorForm, guestForm]);

  const invalidateMe = () => void queryClient.invalidateQueries({ queryKey: ['me'] });

  const patchAccount = useMutation({
    mutationFn: (body: AccountForm) =>
      apiJson<MeProfile>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          firstName: body.firstName,
          lastName: body.lastName,
          phone: body.phone?.trim() ? body.phone.trim() : null,
        }),
      }),
    onSuccess: (profile) => {
      syncAuthUser(meToAuthUser(profile));
      setMessage(UK.settings.accountSaved);
      setError(null);
      invalidateMe();
    },
    onError: (e) => {
      setMessage(null);
      setError(e instanceof ApiError ? e.body.message : UK.settings.saveFailed);
    },
  });

  const patchOrganizer = useMutation({
    mutationFn: (body: { timezone: string; preferences: Record<string, unknown> }) =>
      apiJson<MeProfile>('/users/me/organizer', { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: (profile) => {
      syncAuthUser(meToAuthUser(profile));
      setMessage(UK.settings.organizerSaved);
      setError(null);
      invalidateMe();
    },
    onError: (e) => {
      setMessage(null);
      setError(e instanceof ApiError ? e.body.message : UK.settings.saveFailed);
    },
  });

  const patchVendor = useMutation({
    mutationFn: (body: { companyName: string; description?: string; categories: string[] }) =>
      apiJson<MeProfile>('/users/me/vendor', { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: (profile) => {
      syncAuthUser(meToAuthUser(profile));
      setMessage(UK.settings.vendorSaved);
      setError(null);
      invalidateMe();
    },
    onError: (e) => {
      setMessage(null);
      setError(e instanceof ApiError ? e.body.message : UK.settings.saveFailed);
    },
  });

  const patchGuest = useMutation({
    mutationFn: (body: { displayName?: string; dietaryNotes?: string }) =>
      apiJson<MeProfile>('/users/me/guest', { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: (profile) => {
      syncAuthUser(meToAuthUser(profile));
      setMessage(UK.settings.guestSaved);
      setError(null);
      invalidateMe();
    },
    onError: (e) => {
      setMessage(null);
      setError(e instanceof ApiError ? e.body.message : UK.settings.saveFailed);
    },
  });

  const activateVendor = useMutation({
    mutationFn: (companyName: string) =>
      apiJson<MeProfile>('/users/me/vendor/activate', {
        method: 'POST',
        body: JSON.stringify({ companyName }),
      }),
    onSuccess: (profile) => {
      syncAuthUser(meToAuthUser(profile));
      setMessage(UK.settings.vendorActivated);
      setError(null);
      invalidateMe();
    },
    onError: (e) => {
      setMessage(null);
      setError(e instanceof ApiError ? e.body.message : UK.settings.saveFailed);
    },
  });

  const uploadAvatar = useMutation({
    mutationFn: (file: File) => apiUploadAvatar(file),
    onSuccess: async () => {
      setMessage(UK.settings.avatarUpdated);
      setError(null);
      await invalidateMe();
    },
    onError: (e) => {
      setMessage(null);
      setError(e instanceof ApiError ? e.body.message : UK.settings.uploadFailed);
    },
  });

  const buildPreferences = (
    org: OrganizerForm,
    notify: NotifyForm,
  ): Record<string, unknown> => ({
    celebrationStyle: org.celebrationStyle,
    defaultCity: org.defaultCity?.trim() || undefined,
    budgetRange: org.budgetRange,
    preferredCategories: org.preferredCategories
      ?.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    style: notify.uiStyle,
    notifySms: notify.notifySms,
    palette: THEME_PALETTES[notify.themePreset],
  });

  if (isLoading || !me) {
    return (
      <section className="page">
        <h1>{UK.nav.settings}</h1>
        <p className="muted">{UK.common.loading}</p>
      </section>
    );
  }

  const hasVendor = hasCapability(meToAuthUser(me), 'VENDOR');

  return (
    <section className="page settings-page">
      <h1>{UK.nav.settings}</h1>
      <p className="muted">
        <Link to="/dashboard">{UK.settings.backDashboard}</Link>
      </p>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      <SettingsTabs tabs={tabs} activeId={activeTab} onChange={setActiveTab}>
        {activeTab === 'account' && (
          <>
            <div className="settings-avatar">
              {me.avatarUrl ? (
                <img src={me.avatarUrl} alt="" className="avatar-preview" width={120} height={120} />
              ) : (
                <p className="muted">{UK.settings.noAvatar}</p>
              )}
              <FileUploadField
                disabled={uploadAvatar.isPending}
                onFile={(file) => uploadAvatar.mutate(file)}
              />
            </div>
            <form
              className="form settings-section"
              onSubmit={accountForm.handleSubmit((v) => patchAccount.mutate(v))}
              noValidate
            >
              <label className="field">
                <span>{UK.settings.firstName}</span>
                <input {...accountForm.register('firstName')} />
              </label>
              <label className="field">
                <span>{UK.settings.lastName}</span>
                <input {...accountForm.register('lastName')} />
              </label>
              <label className="field">
                <span>{UK.settings.phone}</span>
                <input {...accountForm.register('phone')} />
              </label>
              <button type="submit" disabled={patchAccount.isPending}>
                {patchAccount.isPending ? UK.common.saving : UK.settings.saveChanges}
              </button>
            </form>
          </>
        )}

        {activeTab === 'organizer' && me.organizerProfile && (
          <form
            className="form settings-section"
            onSubmit={organizerForm.handleSubmit((values) => {
              const notify = notifyForm.getValues();
              patchOrganizer.mutate({
                timezone: values.timezone,
                preferences: buildPreferences(values, notify),
              });
            })}
            noValidate
          >
            <label className="field">
              <span>{UK.settings.timezone}</span>
              <select {...organizerForm.register('timezone')}>
                <option value="Europe/Kyiv">Europe/Kyiv</option>
                <option value="Europe/Warsaw">Europe/Warsaw</option>
                <option value="UTC">UTC</option>
              </select>
            </label>
            <label className="field">
              <span>{UK.settings.celebrationStyle}</span>
              <select {...organizerForm.register('celebrationStyle')}>
                <option value="classic">{UK.settings.styleClassic}</option>
                <option value="modern">{UK.settings.styleModern}</option>
                <option value="rustic">{UK.settings.styleRustic}</option>
                <option value="kids">{UK.settings.styleKids}</option>
              </select>
            </label>
            <label className="field">
              <span>{UK.settings.defaultCity}</span>
              <input {...organizerForm.register('defaultCity')} />
            </label>
            <label className="field">
              <span>{UK.settings.budgetRange}</span>
              <select {...organizerForm.register('budgetRange')}>
                <option value="low">{UK.settings.budgetLow}</option>
                <option value="mid">{UK.settings.budgetMid}</option>
                <option value="high">{UK.settings.budgetHigh}</option>
              </select>
            </label>
            <label className="field">
              <span>{UK.settings.preferredCategories}</span>
              <input
                {...organizerForm.register('preferredCategories')}
                placeholder="photography, catering, music-dj"
              />
            </label>
            <button type="submit" disabled={patchOrganizer.isPending}>
              {patchOrganizer.isPending ? UK.common.saving : UK.settings.saveChanges}
            </button>
          </form>
        )}

        {activeTab === 'guest' && me.guestProfile && (
          <form
            className="form settings-section"
            onSubmit={guestForm.handleSubmit((values) => {
              patchGuest.mutate({
                displayName: values.displayName?.trim() || undefined,
                dietaryNotes: values.dietaryNotes?.trim() || undefined,
              });
            })}
            noValidate
          >
            <label className="field">
              <span>{UK.settings.displayName}</span>
              <input {...guestForm.register('displayName')} />
            </label>
            <label className="field">
              <span>{UK.settings.dietaryNotes}</span>
              <textarea rows={3} {...guestForm.register('dietaryNotes')} />
            </label>
            <button type="submit" disabled={patchGuest.isPending}>
              {patchGuest.isPending ? UK.common.saving : UK.settings.saveChanges}
            </button>
          </form>
        )}

        {activeTab === 'notifications' && me.organizerProfile && (
          <form
            className="form settings-section"
            onSubmit={notifyForm.handleSubmit((notifyValues) => {
              const org = organizerForm.getValues();
              patchOrganizer.mutate({
                timezone: org.timezone,
                preferences: buildPreferences(org, notifyValues),
              });
            })}
            noValidate
          >
            <label className="field">
              <span>{UK.settings.uiStyle}</span>
              <select {...notifyForm.register('uiStyle')}>
                <option value="warm_minimal">{UK.settings.styleWarmMinimal}</option>
                <option value="corporate">{UK.settings.styleCorporate}</option>
                <option value="classic">{UK.settings.styleClassicUi}</option>
              </select>
            </label>
            <label className="field">
              <span>{UK.settings.themePreset}</span>
              <select {...notifyForm.register('themePreset')}>
                <option value="teal">{UK.settings.themeTeal}</option>
                <option value="sunset">{UK.settings.themeSunset}</option>
                <option value="navy">{UK.settings.themeNavy}</option>
              </select>
            </label>
            <label className="field field--checkbox">
              <input type="checkbox" {...notifyForm.register('notifySms')} />
              <span>{UK.settings.notifySms}</span>
            </label>
            <p className="muted small">{UK.settings.notifySmsHint}</p>
            <button type="submit" disabled={patchOrganizer.isPending}>
              {patchOrganizer.isPending ? UK.common.saving : UK.settings.saveChanges}
            </button>
          </form>
        )}

        {activeTab === 'business' && (
          <div className="settings-section">
            {hasVendor && me.vendorProfile ? (
              <form
                className="form"
                onSubmit={vendorForm.handleSubmit((values) => {
                  const categories = values.categories
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  patchVendor.mutate({
                    companyName: values.companyName,
                    description: values.description?.trim() || undefined,
                    categories,
                  });
                })}
                noValidate
              >
                <label className="field">
                  <span>{UK.settings.companyName}</span>
                  <input {...vendorForm.register('companyName')} />
                </label>
                <label className="field">
                  <span>{UK.settings.description}</span>
                  <textarea rows={4} {...vendorForm.register('description')} />
                </label>
                <label className="field">
                  <span>{UK.settings.categories}</span>
                  <input
                    {...vendorForm.register('categories')}
                    placeholder={UK.settings.categoriesPh}
                  />
                </label>
                <button type="submit" disabled={patchVendor.isPending}>
                  {patchVendor.isPending ? UK.common.saving : UK.settings.saveChanges}
                </button>
              </form>
            ) : (
              <>
                <p className="muted">{UK.settings.activateVendorLead}</p>
                <form
                  className="form"
                  onSubmit={activateVendorForm.handleSubmit((v) => {
                    if (!v.companyName?.trim()) return;
                    activateVendor.mutate(v.companyName.trim());
                  })}
                >
                  <label className="field">
                    <span>{UK.settings.companyName}</span>
                    <input {...activateVendorForm.register('companyName', { required: true })} />
                  </label>
                  <button type="submit" disabled={activateVendor.isPending}>
                    {activateVendor.isPending ? UK.common.saving : UK.settings.activateVendor}
                  </button>
                </form>
              </>
            )}
          </div>
        )}
      </SettingsTabs>
    </section>
  );
}
