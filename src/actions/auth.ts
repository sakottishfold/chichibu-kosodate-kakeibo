'use server'

import { redirect } from 'next/navigation'
import * as v from 'valibot'
import { createServerClient } from '@/lib/supabase-server'
import {
  formDataToObject,
  LoginSchema,
  RegisterSchema,
  VerifyInviteSchema,
} from '@/lib/validations'
import { formatBirthYearMonthForDB } from '@/utils/database'

interface LoginState {
  error?: string
  fieldErrors?: Record<string, string[]>
}

interface RegisterState {
  error?: string
  success?: boolean
  fieldErrors?: Record<string, string[]>
}

interface VerifyInviteState {
  error?: string
  success?: boolean
  code?: string
  fieldErrors?: Record<string, string[]>
}

export async function loginAction(
  _prevState: LoginState | null,
  formData: FormData,
): Promise<LoginState> {
  // FormDataを変換
  const rawData = formDataToObject(formData, ['email', 'password'])

  // バリデーション
  const result = v.safeParse(LoginSchema, rawData)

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

  const { email, password } = result.output

  try {
    const supabase = await createServerClient()
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return { error: error.message }
    }
  } catch (error) {
    console.error('Login error:', error)
    // redirectエラーは正常なので再throw
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
      throw error
    }
    return { error: 'ログインに失敗しました' }
  }

  redirect('/dashboard')
}

export async function registerAction(
  _prevState: RegisterState | null,
  formData: FormData,
): Promise<RegisterState> {
  // FormDataを変換
  const rawData = formDataToObject(formData, [
    'displayName',
    'childBirthYearMonth',
    'area',
    'email',
    'password',
    'inviteCode',
  ])

  // バリデーション
  const result = v.safeParse(RegisterSchema, rawData)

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

  const {
    displayName,
    childBirthYearMonth,
    area,
    email,
    password,
    inviteCode,
  } = result.output

  try {
    const supabase = await createServerClient()

    // 招待コードの確認
    const { data: inviteCodeData, error: inviteError } = await supabase
      .from('invitation_codes')
      .select('*')
      .eq('code', inviteCode)
      .eq('is_active', true)
      .single()

    if (inviteError || !inviteCodeData) {
      return { error: '無効な招待コードです' }
    }

    // Supabase Authでユーザーを作成
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
        },
      },
    })

    if (authError) {
      return { error: authError.message }
    }

    if (!authData.user) {
      return { error: 'ユーザー作成に失敗しました' }
    }

    const birthDate = formatBirthYearMonthForDB(childBirthYearMonth)
    const now = new Date().toISOString()

    // プロフィール情報をusersテーブルに保存
    const { error: userError } = await supabase.from('users').insert({
      id: authData.user.id,
      display_name: displayName,
      child_birth_year_month: birthDate,
      area: area || null,
      invitation_code_used: inviteCode,
      invited_by: inviteCodeData.created_by,
      created_at: now,
      updated_at: now,
    })

    if (userError) {
      console.error('ユーザープロフィール作成エラー:', userError)
      return { error: 'ユーザー登録に失敗しました' }
    }

    // 招待コード使用回数を更新
    await supabase
      .from('invitation_codes')
      .update({
        usage_count: inviteCodeData.usage_count + 1,
      })
      .eq('id', inviteCodeData.id)

    // 登録後に自動ログイン
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError) {
      console.error('Auto sign-in error:', signInError)
      // ログインエラーでも登録は成功しているので、ログインページに案内
      return {
        error:
          '登録は完了しましたが、自動ログインに失敗しました。ログインページからログインしてください。',
      }
    }
  } catch (error) {
    console.error('Registration error:', error)
    // redirectエラーは正常なので再throw
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
      throw error
    }
    return { error: 'ユーザー登録に失敗しました' }
  }

  redirect('/dashboard')
}

export async function verifyInviteAction(
  _prevState: VerifyInviteState | null,
  formData: FormData,
): Promise<VerifyInviteState> {
  // FormDataを変換
  const rawData = formDataToObject(formData, ['code'])

  // バリデーション
  const result = v.safeParse(VerifyInviteSchema, rawData)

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

  const { code } = result.output

  try {
    const supabase = await createServerClient()
    const { data, error } = await supabase
      .from('invitation_codes')
      .select('*')
      .eq('code', code)
      .eq('is_active', true)
      .single()

    if (error || !data) {
      return { error: '無効な招待コードです' }
    }

    return { success: true, code }
  } catch (error) {
    console.error('Invite verification error:', error)
    return { error: 'ネットワークエラーが発生しました' }
  }
}
