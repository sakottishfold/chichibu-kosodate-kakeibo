import { requireAuth } from '@/lib/auth-server'
import { ExpensesClient } from './_components/ExpensesClient'

export default async function ExpensesPage() {
  // Server Componentで認証チェック（自動リダイレクト）
  await requireAuth()

  return <ExpensesClient />
}
