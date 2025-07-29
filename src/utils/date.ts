import { endOfMonth, format, parseISO, startOfMonth, subMonths } from 'date-fns'
import { ja } from 'date-fns/locale'
import type { ChildAge } from '@/types'

/**
 * 日付を指定されたフォーマットで文字列に変換
 */
export function formatDate(
  date: Date | string,
  formatString: string = 'yyyy-MM-dd',
): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date
  return format(dateObj, formatString, { locale: ja })
}

/**
 * 日付を日本語表記で表示
 */
export function formatDateJa(date: Date | string): string {
  return formatDate(date, 'yyyy年M月d日')
}

/**
 * 月の初日を取得
 */
export function getStartOfMonth(date: Date | string): Date {
  const dateObj = typeof date === 'string' ? parseISO(date) : date
  return startOfMonth(dateObj)
}

/**
 * 月の最終日を取得
 */
export function getEndOfMonth(date: Date | string): Date {
  const dateObj = typeof date === 'string' ? parseISO(date) : date
  return endOfMonth(dateObj)
}

/**
 * 指定した月数前の日付を取得
 */
export function getMonthsAgo(months: number, fromDate?: Date): Date {
  const baseDate = fromDate || new Date()
  return subMonths(baseDate, months)
}

/**
 * 生年月から子供の年齢を計算
 */
export function calculateChildAge(birthYearMonth: string): ChildAge {
  if (!birthYearMonth) {
    return { years: 0, months: 0, totalMonths: 0 }
  }

  // YYYY-MM形式をYYYY-MM-01に変換して計算
  let birthDateString = birthYearMonth
  if (birthYearMonth.match(/^\d{4}-\d{2}$/)) {
    birthDateString = `${birthYearMonth}-01`
  }

  const birthDate = new Date(birthDateString)
  const now = new Date()

  const diffTime = now.getTime() - birthDate.getTime()
  const totalMonths = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 30.44))

  const years = Math.floor(totalMonths / 12)
  const months = totalMonths % 12

  return {
    years: Math.max(0, years),
    months: Math.max(0, months),
    totalMonths: Math.max(0, totalMonths),
  }
}

/**
 * 子供の年齢を日本語表記で取得
 */
export function formatChildAge(birthYearMonth: string): string {
  const age = calculateChildAge(birthYearMonth)

  if (age.years === 0) {
    return `${age.months}ヶ月`
  } else if (age.months === 0) {
    return `${age.years}歳`
  } else {
    return `${age.years}歳${age.months}ヶ月`
  }
}

/**
 * 現在の年月を YYYY-MM 形式で取得
 */
export function getCurrentYearMonth(): string {
  return format(new Date(), 'yyyy-MM')
}

/**
 * 年と月の選択肢を生成
 */
export function generateYearOptions(yearsBack: number = 10): number[] {
  const currentYear = new Date().getFullYear()
  return Array.from({ length: yearsBack }, (_, i) => currentYear - i)
}

export function generateMonthOptions(): number[] {
  return Array.from({ length: 12 }, (_, i) => i + 1)
}
