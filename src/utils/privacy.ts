/**
 * プライバシー保護とデータ匿名化のためのユーティリティ関数
 */

/**
 * 子供の月齢から年齢グループを取得
 */
export function getAgeGroup(childAgeMonths: number | null): string | null {
  if (childAgeMonths === null) return null
  
  if (childAgeMonths < 12) return '0-1歳'
  if (childAgeMonths < 24) return '1-2歳'
  if (childAgeMonths < 36) return '2-3歳'
  if (childAgeMonths < 48) return '3-4歳'
  if (childAgeMonths < 60) return '4-5歳'
  if (childAgeMonths < 72) return '5-6歳'
  
  return '6歳以上'
}

/**
 * 金額を範囲に変換（匿名化のため）
 */
export function getAmountRange(amount: number): string {
  if (amount < 1000) return '1,000円未満'
  if (amount < 3000) return '1,000-3,000円'
  if (amount < 5000) return '3,000-5,000円'
  if (amount < 10000) return '5,000-10,000円'
  if (amount < 20000) return '10,000-20,000円'
  if (amount < 50000) return '20,000-50,000円'
  if (amount < 100000) return '50,000-100,000円'
  
  return '100,000円以上'
}

/**
 * 統計データに必要な最小データ数
 */
export const MIN_DATA_COUNT = 5

/**
 * データが統計表示に十分かチェック
 */
export function hasMinimumDataForStats(count: number): boolean {
  return count >= MIN_DATA_COUNT
}

/**
 * 地域名を統計用に正規化
 */
export function normalizeRegion(region: string | null): string | null {
  if (!region) return null
  
  // 既知の地域名の正規化
  const regionMap: Record<string, string> = {
    'chichibu-city': '秩父市',
    'yokoze-town': '横瀬町',
    'minano-town': '皆野町',
    'nagatoro-town': '長瀞町',
    'ogano-town': '小鹿野町',
    'other': 'その他',
  }
  
  return regionMap[region] || region
}

/**
 * 匿名化レベルに基づいて支出データをフィルタリング
 */
export interface ExpenseForAggregation {
  amount: number
  category_id: string
  child_age_months: number | null
  expense_date: string | null
  user_region: string | null
}

export function anonymizeExpenseData(
  expenses: ExpenseForAggregation[],
  anonymizationLevel: 'none' | 'partial' | 'full'
): ExpenseForAggregation[] {
  switch (anonymizationLevel) {
    case 'full':
      // 完全匿名化：地域と詳細な年齢情報を削除
      return expenses.map(expense => ({
        ...expense,
        user_region: null,
        child_age_months: expense.child_age_months ? 
          Math.floor(expense.child_age_months / 12) * 12 : null, // 年単位に丸める
      }))
    
    case 'partial':
      // 部分匿名化：地域は保持、年齢は大まかなグループに
      return expenses.map(expense => ({
        ...expense,
        child_age_months: expense.child_age_months ?
          getAgeGroupMonths(expense.child_age_months) : null,
      }))
    
    case 'none':
    default:
      // 匿名化なし：元データをそのまま使用
      return expenses
  }
}

/**
 * 年齢グループから代表月齢を取得
 */
function getAgeGroupMonths(childAgeMonths: number): number {
  if (childAgeMonths < 12) return 6   // 0-1歳 → 6ヶ月
  if (childAgeMonths < 24) return 18  // 1-2歳 → 18ヶ月
  if (childAgeMonths < 36) return 30  // 2-3歳 → 30ヶ月
  if (childAgeMonths < 48) return 42  // 3-4歳 → 42ヶ月
  if (childAgeMonths < 60) return 54  // 4-5歳 → 54ヶ月
  if (childAgeMonths < 72) return 66  // 5-6歳 → 66ヶ月
  
  return 78 // 6歳以上 → 78ヶ月
}

/**
 * 月の文字列を正規化
 */
export function normalizeMonth(date: string | null): string | null {
  if (!date) return null
  
  try {
    const parsedDate = new Date(date)
    const year = parsedDate.getFullYear()
    const month = String(parsedDate.getMonth() + 1).padStart(2, '0')
    return `${year}-${month}`
  } catch {
    return null
  }
}