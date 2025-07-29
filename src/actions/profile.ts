'use server'

import { redirect } from 'next/navigation'
import * as v from 'valibot'
import { createServerClient } from '@/lib/supabase-server'
import { formDataToObject } from '@/lib/validations'
import { formatBirthYearMonthForDB } from '@/utils/database'

const ProfileSchema = v.object({
  display_name: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, '表示名を入力してください'),
    v.maxLength(50, '表示名は50文字以内で入力してください')
  ),
  child_birth_year_month: v.optional(
    v.pipe(
      v.string(),
      v.trim(),
      v.regex(/^\d{4}-\d{2}$/, '生年月は正しい形式で入力してください')
    )
  ),
  area: v.optional(
    v.union([
      v.literal('chichibu-city'),
      v.literal('yokoze-town'),
      v.literal('minano-town'),
      v.literal('nagatoro-town'),
      v.literal('ogano-town'),
      v.literal('other'),
      v.literal('')
    ])
  )
})

interface UpdateProfileState {
  error?: string
  success?: boolean
  fieldErrors?: Record<string, string[]>
}

export async function updateProfileAction(
  _prevState: UpdateProfileState | null,
  formData: FormData,
): Promise<UpdateProfileState> {
  // FormDataを変換
  const rawData = formDataToObject(formData, [
    'display_name',
    'child_birth_year_month',
    'area',
  ])

  // バリデーション
  const result = v.safeParse(ProfileSchema, rawData)

  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {}
    for (const issue of result.issues) {
      const path = issue.path?.[0]?.key as string
      if (path) {
        fieldErrors[path] = fieldErrors[path] || []
        fieldErrors[path].push(issue.message)
      }
    }
    return {
      error: 'バリデーションエラーが発生しました',
      fieldErrors,
    }
  }

  const { display_name, child_birth_year_month, area } = result.output

  try {
    const supabase = await createServerClient()

    // 現在のユーザーを取得
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !authUser) {
      redirect('/login')
    }

    // 生年月をデータベース用に変換
    const dbBirthYearMonth = child_birth_year_month 
      ? formatBirthYearMonthForDB(child_birth_year_month)
      : null

    const now = new Date().toISOString()

    // プロフィールを更新
    const { error: updateError } = await supabase
      .from('users')
      .update({
        display_name: display_name.trim(),
        child_birth_year_month: dbBirthYearMonth,
        area: area || null,
        updated_at: now,
      })
      .eq('id', authUser.id)

    if (updateError) {
      console.error('プロフィール更新エラー:', updateError)
      return { error: 'プロフィールの更新に失敗しました' }
    }

    return { success: true }
  } catch (error) {
    console.error('プロフィール更新エラー:', error)
    // redirectエラーは正常なので再throw
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
      throw error
    }
    return { error: 'サーバーエラーが発生しました' }
  }
}