/**
 * 数値を日本円の形式でフォーマット
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
  }).format(amount)
}

/**
 * 数値をカンマ区切りの文字列に変換
 */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat('ja-JP').format(num)
}

/**
 * 文字列から数値を抽出（カンマや円マーク除去）
 */
export function parseAmount(value: string): number {
  const cleaned = value.replace(/[^\d.-]/g, '')
  const parsed = Number.parseFloat(cleaned)
  return Number.isNaN(parsed) ? 0 : parsed
}

/**
 * 金額の妥当性をチェック
 */
export function isValidAmount(amount: number): boolean {
  return amount >= 0 && amount <= 9999999 && Number.isFinite(amount)
}

/**
 * 金額を入力用の文字列にフォーマット
 */
export function formatAmountForInput(amount: number): string {
  return amount === 0 ? '' : amount.toString()
}
