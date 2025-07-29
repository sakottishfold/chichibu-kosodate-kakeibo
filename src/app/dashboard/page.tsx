import { requireAuth } from '@/lib/auth-server'
import { DashboardContainer } from './_components/DashboardContainer'

export default async function DashboardPage() {
  // Server Componentで認証チェック（自動リダイレクト）
  const { user } = await requireAuth()

  return <DashboardContainer user={user} />
}
