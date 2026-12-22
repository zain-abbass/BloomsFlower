import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { ADMIN_ROUTES, PUBLIC_ROUTES, SITE_CONFIG } from '../../config/siteConfig';
import { useAuth } from '../../context/AuthContext';
import { VISUAL_ASSETS } from '../../data/visualAssets';
import { SafeImage } from '../../components/ui/SafeImage';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export default function AdminLogin() {
  useDocumentTitle('Admin Sign In');
  const { signIn, isAdmin, isConfigured, loading, authError, clearError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'noindex, nofollow');
  }, []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const fromPath =
    (location.state as { from?: string } | null)?.from || ADMIN_ROUTES.dashboard;

  if (!loading && isAdmin) {
    return <Navigate to={fromPath} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError(null);
    clearError();

    if (!isConfigured) {
      setLocalError(
        'Connect your Supabase project by adding VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env first.'
      );
      return;
    }

    if (!email.trim() || !password) {
      setLocalError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    const result = await signIn(email, password);
    setSubmitting(false);

    if (result.ok) {
      navigate(fromPath, { replace: true });
    } else if (result.error) {
      setLocalError(result.error);
    }
  }

  const displayedError = localError || authError;

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F7F4EC] text-[#292B26]">
      {/* Editorial Botanical Visual Panel */}
      <div className="hidden lg:block lg:col-span-6 relative bg-[#174B38] overflow-hidden">
        <SafeImage
          src={VISUAL_ASSETS.adminLoginBotanical}
          alt="Ivory garden roses and eucalyptus against a deep emerald wall"
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#10382A]/90 via-[#10382A]/30 to-[#10382A]/20"
        />
        <div className="relative z-10 h-full flex flex-col justify-between p-12 text-[#F7F4EC]">
          <Link
            to={PUBLIC_ROUTES.home}
            className="font-display text-2xl font-semibold tracking-[0.06em] whitespace-nowrap w-fit"
          >
            {SITE_CONFIG.businessName}
          </Link>

          <div className="max-w-md space-y-3">
            <p className="text-xs tracking-[0.14em] uppercase text-[#DCE6D9]">
              Store Administration
            </p>
            <h1 className="font-display text-4xl font-normal leading-tight text-white">
              Manage bouquets, wedding showcases, and store settings securely.
            </h1>
            <p className="text-sm text-[#DCE6D9]/90 leading-relaxed">
              Access is restricted to authorized administrators verified through Supabase
              Authentication and database role policies.
            </p>
          </div>
        </div>
      </div>

      {/* Sign In Form Panel */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-16">
        <div className="flex items-center justify-between gap-4">
          <Link
            to={PUBLIC_ROUTES.home}
            className="inline-flex items-center gap-2 text-sm text-[#5C5E56] hover:text-[#174B38] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Storefront</span>
          </Link>
          <span className="font-display text-lg font-semibold tracking-[0.05em] text-[#174B38] lg:hidden">
            {SITE_CONFIG.businessName}
          </span>
        </div>

        <div className="w-full max-w-md mx-auto py-12 space-y-7">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs tracking-[0.12em] uppercase text-[#174B38] font-medium">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Authorized Access Only</span>
            </div>
            <h2 className="font-display text-4xl font-medium text-[#292B26]">
              Admin Sign In
            </h2>
            <p className="text-sm text-[#5C5E56] leading-relaxed">
              Sign in with your administrator email and password. Public registration is disabled.
            </p>
          </div>

          {!isConfigured && (
            <SupabaseNotice
              title="Supabase Connection Required"
              message="VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set in your environment. Follow supabase/SETUP.md to connect your project and bootstrap the first administrator account."
            />
          )}

          {displayedError && (
            <SupabaseNotice title="Sign-In Failed" message={displayedError} variant="error" />
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-sm font-medium text-[#292B26]">
                Email Address
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting || !isConfigured}
                placeholder="owner@yourdomain.com"
                className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] placeholder:text-[#5C5E56]/60 focus:border-[#174B38] focus:outline-none disabled:bg-[#EFECE2] disabled:text-[#5C5E56]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-sm font-medium text-[#292B26]">
                Password
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting || !isConfigured}
                placeholder="Enter your password"
                className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] placeholder:text-[#5C5E56]/60 focus:border-[#174B38] focus:outline-none disabled:bg-[#EFECE2] disabled:text-[#5C5E56]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Signing in…</span>
                </>
              ) : (
                <span>Sign In to Dashboard</span>
              )}
            </button>
          </form>
        </div>

        <div className="text-xs text-[#5C5E56] flex items-center justify-between gap-4 border-t border-[#DEDAD0] pt-5">
          <span>{SITE_CONFIG.businessName} · Daska</span>
          <span>First-time setup: see supabase/SETUP.md</span>
        </div>
      </div>
    </div>
  );
}
