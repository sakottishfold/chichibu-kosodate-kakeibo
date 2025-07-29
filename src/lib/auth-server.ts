import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase-server'
import type { User } from '@/types'
import { formatBirthYearMonthFromDB } from '@/utils/database'

/**
 * Server Componentで使用する認証チェック関数
 * 認証されていない場合は自動でリダイレクトする
 */
export async function requireAuth(): Promise<{ user: User; session: any }> {
  const supabase = await createServerClient()

  // getUser()を使用してサーバー側で認証を確認
  const {
    data: { user: authUser },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !authUser) {
    redirect('/invite')
  }

  // セッション情報も取得（互換性のため）
  const {
    data: { session },
  } = await supabase.auth.getSession()

  // ユーザープロフィールを取得
  const { data: userProfile, error: profileError } = await supabase
    .from('users')
    .select('*')
    .eq('id', authUser.id)
    .single()

  if (profileError || !userProfile) {
    console.error('User profile not found:', profileError)
    redirect('/invite')
  }

  // データベースから取得した生年月をフロントエンド用に変換
  if (userProfile.child_birth_year_month) {
    userProfile.child_birth_year_month = formatBirthYearMonthFromDB(
      userProfile.child_birth_year_month,
    )
  }

  return {
    user: userProfile as User,
    session,
  }
}

/**
 * Server Componentで使用する認証状態チェック関数（リダイレクトなし）
 * 認証状態を確認するがリダイレクトは行わない
 */
export async function getAuthState(): Promise<{
  user: User | null
  session: any | null
}> {
  try {
    const supabase = await createServerClient()

    // getUser()を使用してサーバー側で認証を確認
    const {
      data: { user: authUser },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !authUser) {
      return { user: null, session: null }
    }

    // セッション情報も取得（互換性のため）
    const {
      data: { session },
    } = await supabase.auth.getSession()

    // ユーザープロフィールを取得
    const { data: userProfile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .single()

    if (profileError || !userProfile) {
      return { user: null, session: null }
    }

    // データベースから取得した生年月をフロントエンド用に変換
    if (userProfile.child_birth_year_month) {
      userProfile.child_birth_year_month = formatBirthYearMonthFromDB(
        userProfile.child_birth_year_month,
      )
    }

    return {
      user: userProfile as User,
      session,
    }
  } catch (error) {
    console.error('Auth state check error:', error)
    return { user: null, session: null }
  }
}

/**
 * 認証済みユーザーをリダイレクトする関数
 * ログインページなどで使用
 */
export async function redirectIfAuthenticated(
  redirectTo = '/dashboard',
): Promise<void> {
  const { user } = await getAuthState()

  if (user) {
    redirect(redirectTo)
  }
}
