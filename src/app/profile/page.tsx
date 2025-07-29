import { requireAuth } from '@/lib/auth-server'
import { ProfileContainer } from './_components/ProfileContainer'

export default async function ProfilePage() {
  const { user } = await requireAuth()

  return <ProfileContainer user={user} />
}