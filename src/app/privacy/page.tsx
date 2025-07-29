import { requireAuth } from '@/lib/auth-server'
import { getPrivacySettings } from '@/actions/privacy'
import { PrivacyContainer } from './_components/PrivacyContainer'

export default async function PrivacyPage() {
  const { user } = await requireAuth()
  const privacySettings = await getPrivacySettings()

  return <PrivacyContainer user={user} privacySettings={privacySettings} />
}