/**
 * ベンチマーク・比較機能
 */

import { createServerClient } from '@/lib/supabase-server'
import { getAgeGroup, normalizeRegion } from '@/utils/privacy'
import type { BenchmarkData } from '@/types'

interface UserExpenseData {
  user_id: string
  month: string
  region: string | null
  child_age_months: number | null
}

/**
 * ユーザーの支出とベンチマークデータを比較
 */
export async function getBenchmarkData(
  userId: string,
  month: string
): Promise<BenchmarkData | null> {
  try {
    const supabase = await createServerClient()

    // ユーザーの基本情報を取得
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('area, child_birth_year_month')
      .eq('id', userId)
      .single()

    if (userError || !user) {
      console.error('ユーザー情報取得エラー:', userError)
      return null
    }

    // ユーザーの月間支出を取得
    const { data: userExpenses, error: expenseError } = await supabase
      .from('expense_records')
      .select(`
        amount,
        category_id,
        child_age_months,
        expense_categories (
          id,
          name
        )
      `)
      .eq('user_id', userId)
      .gte('expense_date', `${month}-01`)
      .lt('expense_date', getNextMonth(month))

    if (expenseError) {
      console.error('ユーザー支出取得エラー:', expenseError)
      return null
    }

    // ユーザーの総支出を計算
    const userTotal = userExpenses?.reduce((sum, expense) => sum + expense.amount, 0) || 0

    // 地域の平均支出を取得
    const region = normalizeRegion(user.area)
    const regionAvg = await getRegionalAverage(month, region)

    // 年齢グループの平均支出を取得
    const ageGroup = user.child_birth_year_month ? 
      getAgeGroup(calculateCurrentChildAge(user.child_birth_year_month)) : null
    const ageGroupAvg = await getAgeGroupAverage(month, ageGroup)

    // カテゴリ別の比較データを作成
    const categoryBreakdown = await getCategoryBreakdown(
      userExpenses || [],
      month,
      region,
      ageGroup
    )

    return {
      user_total: userTotal,
      region_avg: regionAvg,
      age_group_avg: ageGroupAvg,
      category_breakdown: categoryBreakdown,
    }

  } catch (error) {
    console.error('ベンチマークデータ取得エラー:', error)
    return null
  }
}

/**
 * 地域平均を取得
 */
async function getRegionalAverage(month: string, region: string | null): Promise<number> {
  if (!region) return 0

  const supabase = await createServerClient()
  
  const { data, error } = await supabase
    .from('aggregated_statistics')
    .select('avg_amount')
    .eq('month', month)
    .eq('region', region)
    .is('age_group', null)
    .is('category_id', null)
    .single()

  if (error || !data) {
    return 0
  }

  return data.avg_amount || 0
}

/**
 * 年齢グループ平均を取得
 */
async function getAgeGroupAverage(month: string, ageGroup: string | null): Promise<number> {
  if (!ageGroup) return 0

  const supabase = await createServerClient()
  
  const { data, error } = await supabase
    .from('aggregated_statistics')
    .select('avg_amount')
    .eq('month', month)
    .eq('age_group', ageGroup)
    .is('region', null)
    .is('category_id', null)
    .single()

  if (error || !data) {
    return 0
  }

  return data.avg_amount || 0
}

/**
 * カテゴリ別比較データを作成
 */
async function getCategoryBreakdown(
  userExpenses: any[],
  month: string,
  region: string | null,
  ageGroup: string | null
): Promise<BenchmarkData['category_breakdown']> {
  const supabase = await createServerClient()

  // ユーザーのカテゴリ別支出を集計
  const userCategoryMap = new Map<string, { name: string; amount: number }>()
  
  for (const expense of userExpenses) {
    const categoryId = expense.category_id
    const categoryName = expense.expense_categories?.name || 'その他'
    
    if (!userCategoryMap.has(categoryId)) {
      userCategoryMap.set(categoryId, { name: categoryName, amount: 0 })
    }
    
    userCategoryMap.get(categoryId)!.amount += expense.amount
  }

  // 各カテゴリの地域平均を取得
  const categoryBreakdown: BenchmarkData['category_breakdown'] = []

  for (const [categoryId, userData] of userCategoryMap) {
    // 地域平均を取得
    let regionAvg = 0
    if (region) {
      const { data: regionData } = await supabase
        .from('aggregated_statistics')
        .select('avg_amount')
        .eq('month', month)
        .eq('region', region)
        .eq('category_id', categoryId)
        .is('age_group', null)
        .single()

      regionAvg = regionData?.avg_amount || 0
    }

    // パーセンタイルを計算（簡易版）
    const percentile = regionAvg > 0 ? 
      Math.min(100, Math.max(0, (userData.amount / regionAvg) * 50)) : 50

    categoryBreakdown.push({
      category: userData.name,
      user_amount: userData.amount,
      region_avg: regionAvg,
      percentile: Math.round(percentile),
    })
  }

  return categoryBreakdown.sort((a, b) => b.user_amount - a.user_amount)
}

/**
 * 現在の子供の月齢を計算
 */
function calculateCurrentChildAge(birthYearMonth: string): number {
  try {
    const [year, month] = birthYearMonth.split('-').map(Number)
    const birthDate = new Date(year, month - 1, 1)
    const now = new Date()
    
    const diffInMonths = (now.getFullYear() - birthDate.getFullYear()) * 12 + 
                        (now.getMonth() - birthDate.getMonth())
    
    return Math.max(0, diffInMonths)
  } catch {
    return 0
  }
}

/**
 * 次月の文字列を取得
 */
function getNextMonth(month: string): string {
  const [year, monthNum] = month.split('-').map(Number)
  const nextDate = new Date(year, monthNum, 1) // monthNumは0ベースなので実際は次月
  const nextYear = nextDate.getFullYear()
  const nextMonth = String(nextDate.getMonth() + 1).padStart(2, '0')
  return `${nextYear}-${nextMonth}`
}

/**
 * 地域別のランキング位置を取得
 */
export async function getRegionalRanking(
  userId: string,
  month: string
): Promise<{ rank: number; total: number; percentile: number } | null> {
  try {
    const supabase = await createServerClient()

    // ユーザーの地域と月間支出を取得
    const userData = await getUserMonthlyData(userId, month, supabase)
    if (!userData) return null

    // 同地域のユーザーの支出データを取得（プライバシー設定を考慮）
    const { data: regionalData, error } = await supabase
      .from('expense_records')
      .select(`
        user_id,
        amount,
        users!inner (
          area,
          user_privacy_settings!inner (
            share_data,
            share_with_region
          )
        )
      `)
      .gte('expense_date', `${month}-01`)
      .lt('expense_date', getNextMonth(month))

    if (error || !regionalData) {
      return null
    }

    // 同地域でデータ共有を許可しているユーザーのみをフィルタリング
    const sameRegionUsers = regionalData
      .filter((record) => {
        const user = record.users
        const privacySettings = user?.user_privacy_settings?.[0]
        return (
          normalizeRegion(user?.area) === userData.region &&
          privacySettings?.share_data === true &&
          privacySettings?.share_with_region === true
        )
      })

    if (sameRegionUsers.length < 5) {
      return null // プライバシー保護のため、十分な人数がいない場合は返さない
    }

    // ユーザー別の月間支出を集計
    const userTotals = new Map<string, number>()
    for (const record of sameRegionUsers) {
      const userId = record.user_id
      const amount = record.amount || 0
      userTotals.set(userId, (userTotals.get(userId) || 0) + amount)
    }

    // 支出金額でソート
    const sortedTotals = Array.from(userTotals.values()).sort((a, b) => b - a)
    
    // ユーザーの順位を計算
    const userTotal = userData.userTotal
    const rank = sortedTotals.findIndex(total => total <= userTotal) + 1
    const percentile = Math.round(((sortedTotals.length - rank + 1) / sortedTotals.length) * 100)

    return {
      rank,
      total: sortedTotals.length,
      percentile,
    }

  } catch (error) {
    console.error('地域ランキング取得エラー:', error)
    return null
  }
}

/**
 * ユーザーの月間データを取得
 */
async function getUserMonthlyData(
  userId: string,
  month: string,
  supabase: ReturnType<typeof createServerClient>
): Promise<{ region: string | null; userTotal: number } | null> {
  // ユーザーの地域情報を取得
  const { data: user, error: userError } = await supabase
    .from('users')
    .select('area')
    .eq('id', userId)
    .single()

  if (userError || !user) {
    return null
  }

  // ユーザーの月間支出を取得
  const { data: expenses, error: expenseError } = await supabase
    .from('expense_records')
    .select('amount')
    .eq('user_id', userId)
    .gte('expense_date', `${month}-01`)
    .lt('expense_date', getNextMonth(month))

  if (expenseError) {
    return null
  }

  const userTotal = expenses?.reduce((sum, expense) => sum + expense.amount, 0) || 0
  const region = normalizeRegion(user.area)

  return { region, userTotal }
}