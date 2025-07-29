import { createServerClient } from '@/lib/supabase-server'
import type { User } from '@/types'
import { ReportsPresentation } from './ReportsPresentation'

interface ReportsContainerProps {
  user: User
}

// 月別レポートデータの取得
async function fetchMonthlyReports(userId: string, supabase: ReturnType<typeof createServerClient>) {
  const currentYear = new Date().getFullYear()
  
  const { data, error } = await supabase
    .from('expense_records')
    .select(`
      amount,
      expense_date,
      child_age_months,
      expense_categories (
        id,
        name
      )
    `)
    .eq('user_id', userId)
    .gte('expense_date', `${currentYear - 1}-01-01`)
    .order('expense_date', { ascending: true })

  if (error) {
    console.error('月別レポート取得エラー:', error)
    return []
  }

  // 月別にグループ化
  const monthlyData = new Map<string, {
    month: string
    monthName: string
    total: number
    count: number
    categories: Map<string, { name: string; amount: number; count: number }>
    avgChildAge: number
  }>()
  
  data?.forEach((expense) => {
    if (!expense.expense_date) return
    
    const date = new Date(expense.expense_date)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    
    if (!monthlyData.has(monthKey)) {
      monthlyData.set(monthKey, {
        month: monthKey,
        monthName: date.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long' }),
        total: 0,
        count: 0,
        categories: new Map(),
        avgChildAge: 0
      })
    }
    
    const monthData = monthlyData.get(monthKey)!
    monthData.total += expense.amount
    monthData.count += 1
    
    // カテゴリ別集計
    const categoryName = expense.expense_categories?.name || 'その他'
    if (!monthData.categories.has(categoryName)) {
      monthData.categories.set(categoryName, {
        name: categoryName,
        amount: 0,
        count: 0
      })
    }
    const categoryData = monthData.categories.get(categoryName)!
    categoryData.amount += expense.amount
    categoryData.count += 1
    
    // 子供の平均月齢計算
    if (expense.child_age_months) {
      monthData.avgChildAge = (monthData.avgChildAge + expense.child_age_months) / 2
    }
  })

  return Array.from(monthlyData.values()).map(month => ({
    ...month,
    categories: Array.from(month.categories.values()).sort((a, b) => b.amount - a.amount)
  })).sort((a, b) => b.month.localeCompare(a.month))
}

// カテゴリ別年間レポートの取得
async function fetchCategoryReports(userId: string, supabase: ReturnType<typeof createServerClient>) {
  const currentYear = new Date().getFullYear()
  
  const { data, error } = await supabase
    .from('expense_records')
    .select(`
      amount,
      expense_date,
      child_age_months,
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
    console.error('カテゴリ別レポート取得エラー:', error)
    return []
  }

  // カテゴリ別にグループ化
  const categoryData = new Map<string, {
    name: string
    total: number
    count: number
    avgAmount: number
    months: Map<string, number>
    avgChildAge: number
    childAgeCount: number
  }>()
  
  data?.forEach((expense) => {
    if (!expense.expense_date) return
    
    const date = new Date(expense.expense_date)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const categoryName = expense.expense_categories?.name || 'その他'
    
    if (!categoryData.has(categoryName)) {
      categoryData.set(categoryName, {
        name: categoryName,
        total: 0,
        count: 0,
        avgAmount: 0,
        months: new Map(),
        avgChildAge: 0,
        childAgeCount: 0
      })
    }
    
    const category = categoryData.get(categoryName)!
    category.total += expense.amount
    category.count += 1
    category.avgAmount = category.total / category.count
    
    // 月別支出
    const currentMonthAmount = category.months.get(monthKey) || 0
    category.months.set(monthKey, currentMonthAmount + expense.amount)
    
    // 子供の平均月齢
    if (expense.child_age_months) {
      category.avgChildAge = ((category.avgChildAge * category.childAgeCount) + expense.child_age_months) / (category.childAgeCount + 1)
      category.childAgeCount += 1
    }
  })

  return Array.from(categoryData.values())
    .map(category => ({
      ...category,
      monthlyData: Array.from(category.months.entries()).map(([month, amount]) => ({
        month,
        amount
      })).sort((a, b) => a.month.localeCompare(b.month))
    }))
    .sort((a, b) => b.total - a.total)
}

// 年間サマリーの取得
async function fetchYearSummary(userId: string, supabase: ReturnType<typeof createServerClient>) {
  const currentYear = new Date().getFullYear()
  const lastYear = currentYear - 1
  
  const [thisYearData, lastYearData] = await Promise.all([
    supabase
      .from('expense_records')
      .select('amount')
      .eq('user_id', userId)
      .gte('expense_date', `${currentYear}-01-01`)
      .lte('expense_date', `${currentYear}-12-31`),
    supabase
      .from('expense_records')
      .select('amount')
      .eq('user_id', userId)
      .gte('expense_date', `${lastYear}-01-01`)
      .lte('expense_date', `${lastYear}-12-31`)
  ])

  const thisYearTotal = thisYearData.data?.reduce((sum, record) => sum + record.amount, 0) || 0
  const lastYearTotal = lastYearData.data?.reduce((sum, record) => sum + record.amount, 0) || 0
  const yearOverYearChange = lastYearTotal > 0 ? ((thisYearTotal - lastYearTotal) / lastYearTotal) * 100 : 0

  return {
    thisYear: thisYearTotal,
    lastYear: lastYearTotal,
    thisYearCount: thisYearData.data?.length || 0,
    lastYearCount: lastYearData.data?.length || 0,
    yearOverYearChange
  }
}

export async function ReportsContainer({ user }: ReportsContainerProps) {
  const supabase = await createServerClient()

  const [monthlyReports, categoryReports, yearSummary] = await Promise.all([
    fetchMonthlyReports(user.id, supabase),
    fetchCategoryReports(user.id, supabase),
    fetchYearSummary(user.id, supabase)
  ])

  return (
    <ReportsPresentation
      user={user}
      monthlyReports={monthlyReports}
      categoryReports={categoryReports}
      yearSummary={yearSummary}
    />
  )
}