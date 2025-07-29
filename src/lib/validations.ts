import * as v from 'valibot'

// 認証関連のスキーマ
export const LoginSchema = v.object({
  email: v.pipe(
    v.string('メールアドレスを入力してください'),
    v.nonEmpty('メールアドレスを入力してください'),
    v.email('有効なメールアドレスを入力してください'),
  ),
  password: v.pipe(
    v.string('パスワードを入力してください'),
    v.nonEmpty('パスワードを入力してください'),
    v.minLength(8, 'パスワードは8文字以上で入力してください'),
  ),
})

export const RegisterSchema = v.object({
  displayName: v.pipe(
    v.string('表示名を入力してください'),
    v.nonEmpty('表示名を入力してください'),
    v.maxLength(50, '表示名は50文字以内で入力してください'),
  ),
  childBirthYearMonth: v.pipe(
    v.string('生年月を入力してください'),
    v.nonEmpty('生年月を入力してください'),
    v.regex(/^\d{4}-\d{2}$/, '生年月の形式が正しくありません（YYYY-MM）'),
  ),
  area: v.optional(v.string()),
  email: v.pipe(
    v.string('メールアドレスを入力してください'),
    v.nonEmpty('メールアドレスを入力してください'),
    v.email('有効なメールアドレスを入力してください'),
  ),
  password: v.pipe(
    v.string('パスワードを入力してください'),
    v.nonEmpty('パスワードを入力してください'),
    v.minLength(8, 'パスワードは8文字以上で入力してください'),
  ),
  inviteCode: v.pipe(
    v.string('招待コードを入力してください'),
    v.nonEmpty('招待コードを入力してください'),
    v.regex(/^[A-Z0-9]{8}$/, '招待コードの形式が正しくありません'),
  ),
})

export const VerifyInviteSchema = v.object({
  code: v.pipe(
    v.string('招待コードを入力してください'),
    v.nonEmpty('招待コードを入力してください'),
    v.regex(/^[A-Z0-9]{8}$/, '招待コードの形式が正しくありません'),
  ),
})

// 管理者関連のスキーマ
export const CreateInviteCodeSchema = v.object({
  owner_name: v.pipe(
    v.string('発行者名を入力してください'),
    v.nonEmpty('発行者名を入力してください'),
    v.maxLength(100, '発行者名は100文字以内で入力してください'),
  ),
  description: v.optional(
    v.pipe(v.string(), v.maxLength(200, '説明は200文字以内で入力してください')),
  ),
  type: v.optional(v.picklist(['general', 'admin'], '無効なタイプです')),
})

// 支出関連のスキーマ
export const ExpenseSchema = v.object({
  category_id: v.pipe(
    v.string('カテゴリを選択してください'),
    v.nonEmpty('カテゴリを選択してください'),
  ),
  amount: v.pipe(
    v.number('金額を入力してください'),
    v.minValue(0, '金額は0以上で入力してください'),
    v.maxValue(9999999, '金額は999万円以下で入力してください'),
  ),
  title: v.pipe(
    v.string('タイトルを入力してください'),
    v.nonEmpty('タイトルを入力してください'),
    v.maxLength(100, 'タイトルは100文字以内で入力してください'),
  ),
  description: v.optional(
    v.pipe(v.string(), v.maxLength(500, '説明は500文字以内で入力してください')),
  ),
  expense_date: v.pipe(
    v.string('支出日を入力してください'),
    v.nonEmpty('支出日を入力してください'),
    v.regex(/^\d{4}-\d{2}-\d{2}$/, '支出日の形式が正しくありません'),
  ),
  location: v.optional(
    v.pipe(v.string(), v.maxLength(100, '場所は100文字以内で入力してください')),
  ),
})

// 型エクスポート
export type LoginInput = v.InferInput<typeof LoginSchema>
export type RegisterInput = v.InferInput<typeof RegisterSchema>
export type VerifyInviteInput = v.InferInput<typeof VerifyInviteSchema>
export type CreateInviteCodeInput = v.InferInput<typeof CreateInviteCodeSchema>
export type ExpenseInput = v.InferInput<typeof ExpenseSchema>

// FormDataから値を安全に取得するヘルパー関数
export function getFormDataValue(formData: FormData, key: string): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value : ''
}

// FormDataをオブジェクトに変換するヘルパー関数
export function formDataToObject(
  formData: FormData,
  keys: string[],
): Record<string, string> {
  const result: Record<string, string> = {}
  for (const key of keys) {
    result[key] = getFormDataValue(formData, key)
  }
  return result
}
