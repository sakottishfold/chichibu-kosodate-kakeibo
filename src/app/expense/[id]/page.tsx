import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth-server'
import { createServerClient } from '@/lib/supabase-server'
import type { ExpenseRecord } from '@/types'
import { EditExpenseClient } from './_components/EditExpenseClient'

interface ExpensePageProps {
  params: Promise<{ id: string }>
}

async function getExpense(
  id: string,
  userId: string,
): Promise<ExpenseRecord | null> {
  try {
    const supabase = await createServerClient()
    const { data, error } = await supabase
      .from('expense_records')
      .select(`
        *,
        expense_categories (
          id,
          name
        )
      `)
      .eq('id', id)
      .eq('user_id', userId)
      .single()

    if (error || !data) {
      return null
    }

    return data as ExpenseRecord
  } catch (error) {
    console.error('支出取得エラー:', error)
    return null
  }
}

export default async function ExpensePage({ params }: ExpensePageProps) {
  // Server Componentで認証チェック（自動リダイレクト）
  const { user } = await requireAuth()
  const { id } = await params

  // 支出データを取得
  const expense = await getExpense(id, user.id)

  if (!expense) {
    notFound()
  }

  return <EditExpenseClient expense={expense} />
}
