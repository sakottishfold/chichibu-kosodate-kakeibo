import { requireAuth } from '@/lib/auth-server'
import { StatsContainer } from './_components/StatsContainer'

export default async function StatsPage() {
  const { user } = await requireAuth()

  return <StatsContainer user={user} />
}
