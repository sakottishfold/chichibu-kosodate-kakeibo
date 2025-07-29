/**
 * データ集約統計の計算と保存
 */

import { v4 as uuidv4 } from 'uuid'
import { createServerClient } from '@/lib/supabase-server'
import {
  anonymizeExpenseData,
  getAgeGroup,
  hasMinimumDataForStats,
  normalizeMonth,
  normalizeRegion,
  type ExpenseForAggregation,
} from '@/utils/privacy'

interface AggregationOptions {
  month?: string // YYYY-MM 形式
  forceRecalculate?: boolean
}

/**
 * 集約統計を計算してデータベースに保存
 */
export async function calculateAndSaveAggregations(
  options: AggregationOptions = {}
): Promise<void> {
  const supabase = await createServerClient()
  
  try {
    // 対象月を決定（指定がない場合は現在の月）
    const targetMonth = options.month || getCurrentMonth()
    
    console.log(`集約統計計算開始: ${targetMonth}`)
    
    // データ共有を許可しているユーザーの支出データを取得
    const { data: expenseData, error: expenseError } = await supabase
      .from('expense_records')
      .select(`
        amount,
        category_id,
        child_age_months,
        expense_date,
        user_id,
        users!inner (
          area,
          user_privacy_settings!inner (
            share_data,
            share_with_region,
            share_with_age_group,
            anonymization_level
          )
        )
      `)
      .gte('expense_date', `${targetMonth}-01`)
      .lt('expense_date', getNextMonth(targetMonth))

    if (expenseError) {
      console.error('支出データ取得エラー:', expenseError)
      return
    }

    if (!expenseData || expenseData.length === 0) {
      console.log(`${targetMonth}: 集約対象データなし`)
      return
    }

    // データ共有を許可しているユーザーのデータのみをフィルタリング
    const filteredData = expenseData.filter((expense) => {
      const privacySettings = expense.users?.user_privacy_settings?.[0]
      return privacySettings?.share_data === true
    })

    if (filteredData.length === 0) {
      console.log(`${targetMonth}: データ共有許可ユーザーなし`)
      return
    }

    // 既存の集約データを削除（再計算の場合）
    if (options.forceRecalculate) {
      await supabase
        .from('aggregated_statistics')
        .delete()
        .eq('month', targetMonth)
    }

    // 各種集約統計を計算
    await Promise.all([
      calculateRegionalAggregations(filteredData, targetMonth, supabase),
      calculateAgeGroupAggregations(filteredData, targetMonth, supabase),
      calculateCategoryAggregations(filteredData, targetMonth, supabase),
      calculateOverallAggregations(filteredData, targetMonth, supabase),
    ])

    console.log(`集約統計計算完了: ${targetMonth}`)
    
  } catch (error) {
    console.error('集約統計計算エラー:', error)
    throw error
  }
}

/**
 * 地域別集約統計を計算
 */
async function calculateRegionalAggregations(
  data: unknown[],
  month: string,
  supabase: ReturnType<typeof createServerClient>
): Promise<void> {
  const regionalGroups = new Map<string, ExpenseForAggregation[]>()

  // 地域別にデータをグループ化
  for (const item of data) {
    const expense = item as any
    const privacySettings = expense.users?.user_privacy_settings?.[0]
    
    if (!privacySettings?.share_with_region) continue

    const region = normalizeRegion(expense.users?.area)
    if (!region) continue

    if (!regionalGroups.has(region)) {
      regionalGroups.set(region, [])
    }

    regionalGroups.get(region)!.push({
      amount: expense.amount,
      category_id: expense.category_id,
      child_age_months: expense.child_age_months,
      expense_date: expense.expense_date,
      user_region: region,
    })
  }

  // 各地域の統計を保存
  for (const [region, expenses] of regionalGroups) {
    if (!hasMinimumDataForStats(expenses.length)) continue

    const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0)
    const avgAmount = totalAmount / expenses.length

    await saveAggregation(supabase, {
      region,
      age_group: null,
      category_id: null,
      month,
      total_amount: totalAmount,
      avg_amount: avgAmount,
      count: expenses.length,
    })

    // カテゴリ別の地域統計も計算
    const categoryGroups = groupByCategory(expenses)
    for (const [categoryId, categoryExpenses] of categoryGroups) {
      if (!hasMinimumDataForStats(categoryExpenses.length)) continue

      const categoryTotal = categoryExpenses.reduce((sum, exp) => sum + exp.amount, 0)
      const categoryAvg = categoryTotal / categoryExpenses.length

      await saveAggregation(supabase, {
        region,
        age_group: null,
        category_id: categoryId,
        month,
        total_amount: categoryTotal,
        avg_amount: categoryAvg,
        count: categoryExpenses.length,
      })
    }
  }
}

/**
 * 年齢グループ別集約統計を計算
 */
async function calculateAgeGroupAggregations(
  data: unknown[],
  month: string,
  supabase: ReturnType<typeof createServerClient>
): Promise<void> {
  const ageGroups = new Map<string, ExpenseForAggregation[]>()

  // 年齢グループ別にデータをグループ化
  for (const item of data) {
    const expense = item as any
    const privacySettings = expense.users?.user_privacy_settings?.[0]
    
    if (!privacySettings?.share_with_age_group) continue

    const ageGroup = getAgeGroup(expense.child_age_months)
    if (!ageGroup) continue

    if (!ageGroups.has(ageGroup)) {
      ageGroups.set(ageGroup, [])
    }

    ageGroups.get(ageGroup)!.push({
      amount: expense.amount,
      category_id: expense.category_id,
      child_age_months: expense.child_age_months,
      expense_date: expense.expense_date,
      user_region: normalizeRegion(expense.users?.area),
    })
  }

  // 各年齢グループの統計を保存
  for (const [ageGroup, expenses] of ageGroups) {
    if (!hasMinimumDataForStats(expenses.length)) continue

    const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0)
    const avgAmount = totalAmount / expenses.length

    await saveAggregation(supabase, {
      region: null,
      age_group: ageGroup,
      category_id: null,
      month,
      total_amount: totalAmount,
      avg_amount: avgAmount,
      count: expenses.length,
    })
  }
}

/**
 * カテゴリ別集約統計を計算
 */
async function calculateCategoryAggregations(
  data: unknown[],
  month: string,
  supabase: ReturnType<typeof createServerClient>
): Promise<void> {
  const categoryGroups = new Map<string, ExpenseForAggregation[]>()

  // カテゴリ別にデータをグループ化
  for (const item of data) {
    const expense = item as any
    
    if (!categoryGroups.has(expense.category_id)) {
      categoryGroups.set(expense.category_id, [])
    }

    categoryGroups.get(expense.category_id)!.push({
      amount: expense.amount,
      category_id: expense.category_id,
      child_age_months: expense.child_age_months,
      expense_date: expense.expense_date,
      user_region: normalizeRegion(expense.users?.area),
    })
  }

  // 各カテゴリの統計を保存
  for (const [categoryId, expenses] of categoryGroups) {
    if (!hasMinimumDataForStats(expenses.length)) continue

    const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0)
    const avgAmount = totalAmount / expenses.length

    await saveAggregation(supabase, {
      region: null,
      age_group: null,
      category_id: categoryId,
      month,
      total_amount: totalAmount,
      avg_amount: avgAmount,
      count: expenses.length,
    })
  }
}

/**
 * 全体統計を計算
 */
async function calculateOverallAggregations(
  data: unknown[],
  month: string,
  supabase: ReturnType<typeof createServerClient>
): Promise<void> {
  if (!hasMinimumDataForStats(data.length)) return

  const expenses = data.map(item => {
    const expense = item as any
    return {
      amount: expense.amount,
      category_id: expense.category_id,
      child_age_months: expense.child_age_months,
      expense_date: expense.expense_date,
      user_region: normalizeRegion(expense.users?.area),
    }
  })

  const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0)
  const avgAmount = totalAmount / expenses.length

  await saveAggregation(supabase, {
    region: null,
    age_group: null,
    category_id: null,
    month,
    total_amount: totalAmount,
    avg_amount: avgAmount,
    count: expenses.length,
  })
}

/**
 * 集約統計をデータベースに保存
 */
async function saveAggregation(
  supabase: ReturnType<typeof createServerClient>,
  aggregation: {
    region: string | null
    age_group: string | null
    category_id: string | null
    month: string
    total_amount: number
    avg_amount: number
    count: number
  }
): Promise<void> {
  const now = new Date().toISOString()
  
  const { error } = await supabase
    .from('aggregated_statistics')
    .upsert({
      id: uuidv4(),
      ...aggregation,
      created_at: now,
    })

  if (error) {
    console.error('集約統計保存エラー:', error)
    throw error
  }
}

/**
 * ヘルパー関数
 */
function getCurrentMonth(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

function getNextMonth(month: string): string {
  const [year, monthNum] = month.split('-').map(Number)
  const nextDate = new Date(year, monthNum, 1) // monthNumは0ベースなので実際は次月
  const nextYear = nextDate.getFullYear()
  const nextMonth = String(nextDate.getMonth() + 1).padStart(2, '0')
  return `${nextYear}-${nextMonth}`
}

function groupByCategory(expenses: ExpenseForAggregation[]): Map<string, ExpenseForAggregation[]> {
  const groups = new Map<string, ExpenseForAggregation[]>()
  
  for (const expense of expenses) {
    if (!groups.has(expense.category_id)) {
      groups.set(expense.category_id, [])
    }
    groups.get(expense.category_id)!.push(expense)
  }
  
  return groups
}

/**
 * 指定された月の集約統計を取得
 */
export async function getAggregatedStatistics(
  month: string,
  region?: string,
  ageGroup?: string,
  categoryId?: string
): Promise<any[]> {
  const supabase = await createServerClient()
  
  let query = supabase
    .from('aggregated_statistics')
    .select('*')
    .eq('month', month)

  if (region !== undefined) {
    query = query.eq('region', region)
  }
  
  if (ageGroup !== undefined) {
    query = query.eq('age_group', ageGroup)
  }
  
  if (categoryId !== undefined) {
    query = query.eq('category_id', categoryId)
  }

  const { data, error } = await query

  if (error) {
    console.error('集約統計取得エラー:', error)
    return []
  }

  return data || []
}