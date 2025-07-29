import { createServerClient } from '@/lib/supabase-server'
import type { ExpenseRecord, User } from '@/types'
import { StatsPresentation } from './StatsPresentation'

interface StatsContainerProps {
  user: User
}

// 月別支出データの取得
async function fetchMonthlyExpenses(userId: string, supabase: any) {
  const currentYear = new Date().getFullYear()

  const { data, error } = await supabase
    .from('expense_records')
    .select(`
      amount,
      expense_date,
      expense_categories (
        id,
        name
      )
    `)
    .eq('user_id', userId)
    .gte('expense_date', `${currentYear}-01-01`)
    .lte('expense_date', `${currentYear}-12-31`)
    .order('expense_date', { ascending: true })

  if (error) {
    console.error('月別支出取得エラー:', error)
    return []
  }

  // 月別にグループ化
  const monthlyData = new Map()

  data?.forEach((expense: any) => {
    if (!expense.expense_date) return

    const date = new Date(expense.expense_date)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

    if (!monthlyData.has(monthKey)) {
      monthlyData.set(monthKey, {
        month: monthKey,
        monthName: date.toLocaleDateString('ja-JP', {
          year: 'numeric',
          month: 'short',
        }),
        total: 0,
        count: 0,
      })
    }

    const monthData = monthlyData.get(monthKey)
    monthData.total += expense.amount
    monthData.count += 1
  })

  return Array.from(monthlyData.values())
}

// カテゴリ別支出データの取得
async function fetchCategoryExpenses(userId: string, supabase: any) {
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() + 1

  const { data, error } = await supabase
    .from('expense_records')
    .select(`
      amount,
      expense_categories (
        id,
        name
      )
    `)
    .eq('user_id', userId)
    .gte(
      'expense_date',
      `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`,
    )
    .lt(
      'expense_date',
      `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`,
    )

  if (error) {
    console.error('カテゴリ別支出取得エラー:', error)
    return []
  }

  // カテゴリ別にグループ化
  const categoryData = new Map()

  data?.forEach((expense: any) => {
    const categoryName = expense.expense_categories?.name || 'その他'

    if (!categoryData.has(categoryName)) {
      categoryData.set(categoryName, {
        category: categoryName,
        amount: 0,
        count: 0,
      })
    }

    const category = categoryData.get(categoryName)
    category.amount += expense.amount
    category.count += 1
  })

  return Array.from(categoryData.values()).sort((a, b) => b.amount - a.amount)
}

// 週別支出トレンドの取得
async function fetchWeeklyTrend(userId: string, supabase: any) {
  const today = new Date()
  const lastMonth = new Date(
    today.getFullYear(),
    today.getMonth() - 1,
    today.getDate(),
  )

  const { data, error } = await supabase
    .from('expense_records')
    .select('amount, expense_date')
    .eq('user_id', userId)
    .gte('expense_date', lastMonth.toISOString().split('T')[0])
    .order('expense_date', { ascending: true })

  if (error) {
    console.error('週別トレンド取得エラー:', error)
    return []
  }

  // 週別にグループ化
  const weeklyData = new Map()

  data?.forEach((expense: any) => {
    if (!expense.expense_date) return

    const date = new Date(expense.expense_date)
    // 月曜日を週の開始とする
    const monday = new Date(date)
    monday.setDate(date.getDate() - ((date.getDay() + 6) % 7))
    const weekKey = monday.toISOString().split('T')[0]

    if (!weeklyData.has(weekKey)) {
      weeklyData.set(weekKey, {
        week: `${monday.getMonth() + 1}/${monday.getDate()}`,
        weekStart: weekKey,
        amount: 0,
        count: 0,
      })
    }

    const weekData = weeklyData.get(weekKey)
    weekData.amount += expense.amount
    weekData.count += 1
  })

  return Array.from(weeklyData.values()).sort((a, b) =>
    a.weekStart.localeCompare(b.weekStart),
  )
}

// 支出サマリーの取得
async function fetchExpenseSummary(userId: string, supabase: any) {
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() + 1

  // 今月の支出
  const { data: thisMonth, error: thisMonthError } = await supabase
    .from('expense_records')
    .select('amount')
    .eq('user_id', userId)
    .gte(
      'expense_date',
      `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`,
    )
    .lt(
      'expense_date',
      `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`,
    )

  // 先月の支出
  const lastMonth = currentMonth === 1 ? 12 : currentMonth - 1
  const lastMonthYear = currentMonth === 1 ? currentYear - 1 : currentYear

  const { data: lastMonthData, error: lastMonthError } = await supabase
    .from('expense_records')
    .select('amount')
    .eq('user_id', userId)
    .gte(
      'expense_date',
      `${lastMonthYear}-${String(lastMonth).padStart(2, '0')}-01`,
    )
    .lt(
      'expense_date',
      `${lastMonthYear}-${String(lastMonth + 1).padStart(2, '0')}-01`,
    )

  // 年間の支出
  const { data: yearData, error: yearError } = await supabase
    .from('expense_records')
    .select('amount')
    .eq('user_id', userId)
    .gte('expense_date', `${currentYear}-01-01`)
    .lte('expense_date', `${currentYear}-12-31`)

  if (thisMonthError || lastMonthError || yearError) {
    console.error('サマリー取得エラー:', {
      thisMonthError,
      lastMonthError,
      yearError,
    })
    return {
      thisMonth: 0,
      lastMonth: 0,
      yearTotal: 0,
      thisMonthCount: 0,
      changeFromLastMonth: 0,
    }
  }

  const thisMonthTotal =
    thisMonth?.reduce((sum, record) => sum + record.amount, 0) || 0
  const lastMonthTotal =
    lastMonthData?.reduce((sum, record) => sum + record.amount, 0) || 0
  const yearTotal =
    yearData?.reduce((sum, record) => sum + record.amount, 0) || 0
  const changeFromLastMonth =
    lastMonthTotal > 0
      ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100
      : 0

  return {
    thisMonth: thisMonthTotal,
    lastMonth: lastMonthTotal,
    yearTotal,
    thisMonthCount: thisMonth?.length || 0,
    changeFromLastMonth,
  }
}

export async function StatsContainer({ user }: StatsContainerProps) {
  const supabase = await createServerClient()

  const [monthlyExpenses, categoryExpenses, weeklyTrend, summary] =
    await Promise.all([
      fetchMonthlyExpenses(user.id, supabase),
      fetchCategoryExpenses(user.id, supabase),
      fetchWeeklyTrend(user.id, supabase),
      fetchExpenseSummary(user.id, supabase),
    ])

  return (
    <StatsPresentation
      user={user}
      monthlyExpenses={monthlyExpenses}
      categoryExpenses={categoryExpenses}
      weeklyTrend={weeklyTrend}
      summary={summary}
    />
  )
}
