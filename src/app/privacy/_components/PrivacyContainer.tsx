import type { User, UserPrivacySettings } from '@/types'
import { PrivacyPresentation } from './PrivacyPresentation'

interface PrivacyContainerProps {
  user: User
  privacySettings: UserPrivacySettings | null
}

export function PrivacyContainer({ user, privacySettings }: PrivacyContainerProps) {
  return <PrivacyPresentation user={user} privacySettings={privacySettings} />
}