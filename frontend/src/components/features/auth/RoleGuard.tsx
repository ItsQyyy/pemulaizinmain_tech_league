import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../../../hooks/useAuth'
import type { UserRole } from '../../../types/contracts'

export interface RoleGuardProps {
  allowed: UserRole[]
  children: ReactNode
  fallback?: string
}

export function RoleGuard({
  allowed,
  children,
  fallback = '/overview',
}: RoleGuardProps) {
  const { hasRole, profile } = useAuth()

  if (
    profile?.primary_role === 'field_staff' &&
    !allowed.includes('field_staff')
  ) {
    return <Navigate replace to="/transactions" />
  }

  if (!hasRole(allowed)) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col items-start border-l-4 border-[var(--border-subtle)] px-5 py-4">
        <h1 className="m-0 text-xl font-bold text-[var(--text-primary)]">
          Access restricted
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          Your workspace role cannot open this view.
        </p>
        <Link
          className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--bg-canvas)] no-underline"
          to={fallback}
        >
          Return to workspace
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
