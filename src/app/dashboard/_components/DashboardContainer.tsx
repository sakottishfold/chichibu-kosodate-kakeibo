import { createServerClient } from '@/lib/supabase-server'
import type { ExpenseRecord, User } from '@/types'
import { DashboardPresentation } from './DashboardPresentation'

interface DashboardContainerProps {
  user: User
}

// 最近の支出を取得（最新5件）
async function fetchRecentExpenses(userId: string): Promise<ExpenseRecord[]> {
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
      .eq('user_id', userId)
      .order('expense_date', { ascending: false })
      .limit(5)

    if (error) {
      console.error('最近の支出取得エラー:', error)
      return []
    }

    return data || []
  } catch (error) {
    console.error('最近の支出取得エラー:', error)
    return []
  }
}

// 今月の支出合計を取得
async function fetchMonthlyTotal(userId: string): Promise<number> {
  try {
    const supabase = await createServerClient()
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split('T')[0]
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .split('T')[0]

    const { data, error } = await supabase
      .from('expense_records')
      .select('amount')
      .eq('user_id', userId)
      .gte('expense_date', startOfMonth)
      .lte('expense_date', endOfMonth)

    if (error) {
      console.error('月次支出合計取得エラー:', error)
      return 0
    }

    return data?.reduce((total, record) => total + (record.amount || 0), 0) || 0
  } catch (error) {
    console.error('月次支出合計取得エラー:', error)
    return 0
  }
}

// 今月のカテゴリ別支出を取得
async function fetchCategoryStats(
  userId: string,
): Promise<{ category: string; amount: number }[]> {
  try {
    const supabase = await createServerClient()
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split('T')[0]
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .split('T')[0]

    const { data, error } = await supabase
      .from('expense_records')
      .select(`
        amount,
        expense_categories (
          name
        )
      `)
      .eq('user_id', userId)
      .gte('expense_date', startOfMonth)
      .lte('expense_date', endOfMonth)

    if (error) {
      console.error('カテゴリ別支出取得エラー:', error)
      return []
    }

    // カテゴリ別に集計
    const categoryMap = new Map<string, { amount: number }>()

    data?.forEach((record: any) => {
      const categoryName = record.expense_categories?.name || 'その他'

      if (categoryMap.has(categoryName)) {
        const existing = categoryMap.get(categoryName)!
        existing.amount += record.amount || 0
      } else {
        categoryMap.set(categoryName, {
          amount: record.amount || 0,
        })
      }
    })

    // 金額でソートして返す
    return Array.from(categoryMap.entries())
      .map(([category, data]) => ({
        category,
        amount: data.amount,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5) // 上位5カテゴリ
  } catch (error) {
    console.error('カテゴリ別支出取得エラー:', error)
    return []
  }
}

export async function DashboardContainer({ user }: DashboardContainerProps) {
  // 並列でデータを取得
  const [recentExpenses, monthlyTotal, categoryStats] = await Promise.all([
    fetchRecentExpenses(user.id),
    fetchMonthlyTotal(user.id),
    fetchCategoryStats(user.id),
  ])

  return (
    <DashboardPresentation
      user={user}
      recentExpenses={recentExpenses}
      monthlyTotal={monthlyTotal}
      categoryStats={categoryStats}
    />
  )
}
