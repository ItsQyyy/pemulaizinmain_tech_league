import { useMemo, useState } from 'react'
import { formatWibDateTime } from '../../../lib/formatters'
import type { AiProviderSettings, UserProfile, UserRole } from '../../../types/contracts'
import { EmptyState } from '../../shared/EmptyState'
import { ErrorBanner } from '../../shared/ErrorBanner'
import { Badge } from '../../ui/Badge'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { Select } from '../../ui/Select'
import { Skeleton } from '../../ui/Skeleton'
import { Table } from '../../ui/Table'

interface SettingsGovernanceSectionProps {
  initialPrimary: AiProviderSettings
  initialFallback: AiProviderSettings
  users: UserProfile[]
  roleLabels: Record<string, string>
}

export function SettingsGovernanceSection({
  initialPrimary,
  initialFallback,
  users,
  roleLabels,
}: SettingsGovernanceSectionProps) {
  const [primaryProvider, setPrimaryProvider] = useState<AiProviderSettings>(initialPrimary)
  const [fallbackProvider, setFallbackProvider] = useState<AiProviderSettings>(initialFallback)
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all')
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const filteredUsers = useMemo(() => {
    if (roleFilter === 'all') return users
    return users.filter((user) => user.role === roleFilter)
  }, [roleFilter, users])

  function handleModelChange(nextModel: string): void {
    setError(null)
    setPrimaryProvider((prev) => ({
      ...prev,
      model: nextModel,
      updatedAt: new Date().toISOString(),
    }))
  }

  function handleToggleFallback(): void {
    setError(null)
    setFallbackProvider((prev) => ({
      ...prev,
      isConfigured: !prev.isConfigured,
      updatedAt: new Date().toISOString(),
    }))
  }

  function handleVerifyRouting(): void {
    setError(null)
    setIsVerifying(true)
    window.setTimeout(() => {
      const now = new Date().toISOString()
      setPrimaryProvider((prev) => ({ ...prev, updatedAt: now }))
      setFallbackProvider((prev) => ({ ...prev, updatedAt: now }))
      setIsVerifying(false)
    }, 300)
  }

  return (
    <div className="space-y-6">
      {error && (
        <ErrorBanner
          message={error}
          onDismiss={() => setError(null)}
          title="Settings update failed"
        />
      )}

      {isVerifying ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44" label="Checking primary AI provider" />
          <Skeleton className="h-44" label="Checking fallback AI provider" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Primary AI Provider
                </p>
                <h2 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                  Google Gemini ({primaryProvider.provider})
                </h2>
              </div>
              <Badge tone={primaryProvider.isConfigured ? 'positive' : 'critical'}>
                {primaryProvider.isConfigured ? 'Configured' : 'Not configured'}
              </Badge>
            </div>
            <div className="space-y-3">
              <Select
                id="primary-gemini-model"
                label="Active Gemini model"
                onChange={(event) => handleModelChange(event.currentTarget.value)}
                value={primaryProvider.model}
              >
                <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                <option value="gemini-2.5-pro">gemini-2.5-pro</option>
              </Select>
              <p className="text-xs tabular-nums text-[var(--text-secondary)]">
                Last verified:{' '}
                {primaryProvider.updatedAt
                  ? formatWibDateTime(primaryProvider.updatedAt)
                  : 'Never'}
              </p>
              <Button onClick={handleVerifyRouting} variant="primary">
                Verify provider routing
              </Button>
            </div>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Fallback AI Provider
                </p>
                <h2 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                  Groq Inference ({fallbackProvider.provider})
                </h2>
              </div>
              <Badge tone={fallbackProvider.isConfigured ? 'positive' : 'warning'}>
                {fallbackProvider.isConfigured ? 'Standby ready' : 'Disabled'}
              </Badge>
            </div>
            <div className="space-y-3">
              <p className="text-sm text-[var(--text-secondary)]">
                Model: <span className="font-mono text-[var(--text-primary)]">{fallbackProvider.model}</span>
              </p>
              <p className="text-xs tabular-nums text-[var(--text-secondary)]">
                Updated:{' '}
                {fallbackProvider.updatedAt
                  ? formatWibDateTime(fallbackProvider.updatedAt)
                  : 'Never'}
              </p>
              <Button onClick={handleToggleFallback} variant="secondary">
                {fallbackProvider.isConfigured ? 'Disable fallback' : 'Enable fallback'}
              </Button>
            </div>
          </Card>
        </div>
      )}

      <Card>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Workspace RBAC Directory
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Demo governance roles for UD Berkah Jaya Distribusi mapped to contract permissions.
            </p>
          </div>
          <div className="w-full max-w-xs">
            <Select
              id="settings-role-filter"
              label="Filter by contract role"
              onChange={(event) => setRoleFilter(event.currentTarget.value as 'all' | UserRole)}
              value={roleFilter}
            >
              <option value="all">All roles ({users.length})</option>
              <option value="owner">owner</option>
              <option value="approver">approver</option>
              <option value="accountant">accountant</option>
              <option value="viewer">viewer</option>
            </Select>
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <EmptyState
            action={
              <Button onClick={() => setRoleFilter('all')} variant="secondary">
                Show all users
              </Button>
            }
            description="No workspace members match the selected RBAC role."
            title="No matching members"
          />
        ) : (
          <Table caption="Workspace RBAC user directory">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Domain Role</th>
                <th scope="col">Contract Role</th>
                <th scope="col">Joined (WIB)</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id}>
                  <td className="font-medium text-[var(--text-primary)]">{user.displayName}</td>
                  <td className="text-sm text-[var(--text-secondary)]">{user.email}</td>
                  <td>
                    <Badge tone="info">{roleLabels[user.id] ?? user.role}</Badge>
                  </td>
                  <td className="font-mono text-xs text-[var(--text-secondary)]">{user.role}</td>
                  <td className="tabular-nums text-sm text-[var(--text-secondary)]">
                    {formatWibDateTime(user.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  )
}
