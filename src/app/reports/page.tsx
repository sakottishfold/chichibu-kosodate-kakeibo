import { requireAuth } from '@/lib/auth-server'
import { ReportsContainer } from './_components/ReportsContainer'

export default async function ReportsPage() {
  const { user } = await requireAuth()

  return <ReportsContainer user={user} />
}