/**
 * データベース用のユーティリティ関数
 */

/**
 * YYYY-MM形式をYYYY-MM-01形式に変換（データベース保存用）
 */
export function formatBirthYearMonthForDB(yearMonth: string): string {
  if (!yearMonth || !yearMonth.match(/^\d{4}-\d{2}$/)) {
    throw new Error('Invalid year-month format. Expected YYYY-MM')
  }
  return `${yearMonth}-01`
}

/**
 * YYYY-MM-DD形式からYYYY-MM形式に変換（フロントエンド表示用）
 */
export function formatBirthYearMonthFromDB(dateString: string): string {
  if (!dateString) {
    return ''
  }

  // YYYY-MM-DD形式からYYYY-MM部分を抽出
  const match = dateString.match(/^(\d{4}-\d{2})/)
  if (match) {
    return match[1]
  }

  return dateString
}

/**
 * 生年月から年齢（月数）を計算
 */
export function calculateAgeInMonths(birthDateString: string): number {
  if (!birthDateString) {
    return 0
  }

  const birthDate = new Date(birthDateString)
  const now = new Date()

  const diffTime = now.getTime() - birthDate.getTime()
  const diffMonths = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 30.44))

  return Math.max(0, diffMonths)
}
