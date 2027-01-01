import { Link } from 'react-router-dom'
import { SettingsGovernanceSection } from '../components/features/settings/SettingsGovernanceSection'
import { PageHeader } from '../components/shared/PageHeader'
import { buttonStyles } from '../lib/buttonStyles'
import {
  DEMO_USER_ROLE_LABELS,
  demoUsers,
  fallbackAiProviderSettings,
  primaryAiProviderSettings,
} from '../mocks/perlicaMocks'

export function SettingsPage() {
  return (
    <div className="page-content">
      <PageHeader
        actions={
          <Link className={buttonStyles('secondary')} to="/audit">
            View audit trail
          </Link>
        }
        description="AI provider routing (Gemini primary and Groq fallback) and RBAC role directory for UD Berkah Jaya Distribusi."
        eyebrow="Administration"
        title="Workspace Settings"
      />

      <SettingsGovernanceSection
        initialFallback={fallbackAiProviderSettings}
        initialPrimary={primaryAiProviderSettings}
        roleLabels={DEMO_USER_ROLE_LABELS}
        users={demoUsers}
      />
    </div>
  )
}
