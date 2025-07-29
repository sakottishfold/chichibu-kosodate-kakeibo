import { requireAuth } from '@/lib/auth-server'
import { NewExpenseClient } from './_components/NewExpenseClient'

export default async function NewExpensePage() {
  // Server Componentで認証チェック（自動リダイレクト）
  await requireAuth()

  return <NewExpenseClient />
}
