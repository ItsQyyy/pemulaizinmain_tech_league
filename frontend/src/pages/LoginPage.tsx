import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { ErrorBanner } from '../components/shared/ErrorBanner'
import { useAuth } from '../hooks/useAuth'
import { isDemoMode } from '../lib/supabaseClient'
import { sanitizeInternalRedirect } from '../lib/authRedirect'
import { useTheme } from '../hooks/useTheme'
import type { UserRole } from '../types/contracts'

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
})

type LoginValues = z.infer<typeof loginSchema>

const demoRoles: Array<{
  role: UserRole
  title: string
  detail: string
}> = [
  { role: 'owner', title: 'Owner', detail: 'Full governance access' },
  { role: 'ops_manager', title: 'Operations Manager', detail: 'Operations and approvals' },
  { role: 'finance_staff', title: 'Finance Staff', detail: 'Review and ledger access' },
  { role: 'field_staff', title: 'Field Staff', detail: 'Own-upload transactions' },
]

function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      className="size-[18px] shrink-0"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}

export function LoginPage() {
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const [searchParams] = useSearchParams()
  const {
    status,
    profile,
    isLoading,
    errorMessage,
    isConfigured,
    signIn,
    signInWithGoogle,
    signOut,
    switchDemoRole,
    clearError,
  } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const nextParam = searchParams.get('next')
  const safeNext = sanitizeInternalRedirect(nextParam, '/overview')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
  })

  useEffect(() => {
    if (status !== 'authenticated' || !profile?.primary_role) return

    if (profile.primary_role === 'field_staff') {
      void navigate('/transactions', { replace: true })
      return
    }

    void navigate(nextParam ? safeNext : '/overview', { replace: true })
  }, [status, profile, navigate, nextParam, safeNext])

  async function submitLogin(values: LoginValues): Promise<void> {
    setIsSubmitting(true)
    clearError()
    try {
      await signIn(values.email, values.password)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function submitGoogleLogin(): Promise<void> {
    setIsGoogleSubmitting(true)
    try {
      await signInWithGoogle(safeNext)
    } finally {
      setIsGoogleSubmitting(false)
    }
  }

  function enterDemo(role: UserRole): void {
    clearError()
    switchDemoRole(role)
  }

  const showLoading = isLoading || isSubmitting

  return (
    <div className="grid h-dvh min-h-0 overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:grid-cols-[minmax(0,1.08fr)_minmax(440px,0.92fr)]">
      <section className="relative hidden h-full min-h-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--color-primary-soft)] px-10 py-10 lg:flex xl:px-16">
        <div>
          <Link
            aria-label="PERLICA home"
            className="inline-flex min-h-11 items-center gap-3 font-[var(--font-pixel)] text-xl font-bold tracking-wider text-[var(--text-primary)] no-underline"
            to="/"
          >
            <span aria-hidden="true" className="inline-block size-3 bg-[#0099FF]" />
            <span>PERLICA</span>
          </Link>
        </div>

        <div className="max-w-xl">
          <p className="m-0 mb-4 font-[var(--font-mono)] text-xs font-semibold uppercase tracking-[0.12em] text-[#006BB8]">
            Governed finance workflow
          </p>
          <h1 className="m-0 max-w-[620px] text-balance text-5xl font-bold leading-[1.05] tracking-tight text-[var(--text-primary)]">
            From field record to reviewable ledger.
          </h1>
          <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-[var(--border-subtle)] pt-6">
            <div>
              <p className="m-0 font-[var(--font-mono)] text-xs text-[#006BB8]">01 / Capture</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Upload daily transactions and keep validation status visible.
              </p>
            </div>
            <div>
              <p className="m-0 font-[var(--font-mono)] text-xs text-[#006BB8]">02 / Govern</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Route uncertain records through review, approval, and an audit trail.
              </p>
            </div>
            <div>
              <p className="m-0 font-[var(--font-mono)] text-xs text-[#006BB8]">03 / Analyze</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Turn approved records into cash-flow and what-if decisions.
              </p>
            </div>
            <div>
              <p className="m-0 font-[var(--font-mono)] text-xs text-[#006BB8]">04 / Trace</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Record every human and agent action for accountable follow-up.
              </p>
            </div>
          </div>
        </div>

        <p className="m-0 text-xs text-[var(--text-secondary)]">
          PERLICA governance workspace
        </p>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-36 pixel-skyline"
        />
      </section>

      <main className="relative flex h-full min-h-0 flex-col items-center overflow-y-auto overscroll-contain px-5 py-16 sm:px-10">
        <button
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          className="absolute right-5 top-5 inline-flex size-11 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:right-8 sm:top-8"
          onClick={toggleTheme}
          type="button"
        >
          {theme === 'light' ? (
            <Moon aria-hidden="true" size={18} />
          ) : (
            <Sun aria-hidden="true" size={18} />
          )}
        </button>
        <section
          aria-labelledby="login-heading"
          className="my-auto w-full max-w-[440px] shrink-0"
        >
          <Link
            aria-label="PERLICA home"
            className="mb-8 inline-flex min-h-11 items-center gap-3 font-[var(--font-pixel)] text-xl font-bold tracking-wider text-[var(--text-primary)] no-underline lg:hidden"
            to="/"
          >
            <span aria-hidden="true" className="inline-block size-3 bg-[#0099FF]" />
            <span>PERLICA</span>
          </Link>

          <div>
            <p className="m-0 mb-2 text-sm font-semibold text-[#006BB8]">Workspace sign in</p>
            <h1
              className="m-0 text-balance text-3xl font-bold tracking-tight text-[var(--text-primary)]"
              id="login-heading"
            >
              Your Market Finance Agent
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              Sign in to review ledger entries, cash-flow forecasts, and pending approvals.
            </p>
          </div>

          {status === 'no_role' && profile ? (
            <div className="mt-7 border-l-4 border-amber-500 bg-amber-50 px-4 py-4 text-sm text-[#92400E]">
              <p className="m-0 font-semibold">Role assignment required</p>
              <p className="mt-1 mb-0 leading-relaxed">
                Your account is signed in, but no workspace role is assigned.
              </p>
              <button
                className="mt-3 min-h-11 text-sm font-semibold text-[#92400E] underline"
                onClick={() => void signOut()}
                type="button"
              >
                Sign out
              </button>
            </div>
          ) : (
            <>
              {errorMessage && (
                <div className="mt-6">
                  <ErrorBanner
                    message={errorMessage}
                    onDismiss={clearError}
                    title="Sign-in could not be completed"
                  />
                </div>
              )}

              <form
                className="mt-7 grid gap-5"
                noValidate
                onSubmit={(event) => void handleSubmit(submitLogin)(event)}
              >
                <div className="grid gap-2">
                  <label
                    className="text-sm font-semibold text-[var(--text-primary)]"
                    htmlFor="email"
                  >
                    Email
                  </label>
                  <input
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    aria-invalid={Boolean(errors.email)}
                    autoComplete="email"
                    className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)] focus:border-[#006BB8]"
                    id="email"
                    inputMode="email"
                    placeholder="name@company.com"
                    type="email"
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="m-0 text-xs font-semibold text-[#BE123C]" id="email-error">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="grid gap-2">
                  <div className="flex items-center justify-between gap-4">
                    <label
                      className="text-sm font-semibold text-[var(--text-primary)]"
                      htmlFor="password"
                    >
                      Password
                    </label>
                    <button
                      aria-controls="password"
                      aria-expanded={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[#006BB8]"
                      onClick={() => setShowPassword((value) => !value)}
                      type="button"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" size={18} />
                      ) : (
                        <Eye aria-hidden="true" size={18} />
                      )}
                      <span>{showPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <input
                    aria-describedby={errors.password ? 'password-error' : undefined}
                    aria-invalid={Boolean(errors.password)}
                    autoComplete="current-password"
                    className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[#006BB8]"
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    {...register('password')}
                  />
                  {errors.password && (
                    <p className="m-0 text-xs font-semibold text-[#BE123C]" id="password-error">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <button
                  className="pixel-frame mt-1 inline-flex min-h-11 w-full items-center justify-center gap-3 bg-[var(--color-primary)] px-4 py-3 text-sm font-bold text-[var(--bg-canvas)] transition-[background-color] duration-150 hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-55"
                  disabled={showLoading}
                  type="submit"
                >
                  {showLoading && (
                    <span aria-hidden="true" className="pixel-loader" />
                  )}
                  <span>{showLoading ? 'Signing in...' : 'Sign in to workspace'}</span>
                </button>
              </form>

              <div className="mt-5 grid gap-3">
                <div className="flex items-center gap-3" aria-hidden="true">
                  <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                  <span className="text-xs font-medium text-[var(--text-secondary)]">or</span>
                  <span className="h-px flex-1 bg-[var(--border-subtle)]" />
                </div>
                <button
                  className="inline-flex min-h-11 w-full items-center justify-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] transition-[border-color,background-color] duration-150 hover:border-[#57C1FF] hover:bg-[var(--color-primary-soft)] disabled:cursor-not-allowed disabled:opacity-55"
                  disabled={!isConfigured || isLoading || isGoogleSubmitting}
                  onClick={() => void submitGoogleLogin()}
                  type="button"
                >
                  {isGoogleSubmitting ? (
                    <span aria-hidden="true" className="pixel-loader" />
                  ) : (
                    <GoogleMark />
                  )}
                  <span>{isGoogleSubmitting ? 'Opening Google...' : 'Continue with Google'}</span>
                </button>
              </div>
            </>
          )}

          <div className="mt-8 border-t border-[var(--border-subtle)] pt-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                  Quick Demo Role Access
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Competition preview with instant role switching.
                </p>
              </div>
              {!isDemoMode && (
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  Live auth active
                </span>
              )}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {demoRoles.map(({ role, title, detail }) => (
                <button
                  className="flex min-h-[72px] flex-col items-start justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3 text-left transition-[border-color,background-color] duration-150 hover:border-[#57C1FF] hover:bg-[var(--color-primary-soft)]"
                  key={role}
                  onClick={() => enterDemo(role)}
                  type="button"
                >
                  <span className="text-sm font-bold text-[var(--text-primary)]">{title}</span>
                  <span className="mt-1 text-xs text-[var(--text-secondary)]">{detail}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
