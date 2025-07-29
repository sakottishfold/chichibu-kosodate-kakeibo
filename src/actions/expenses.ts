'use server'

import { redirect } from 'next/navigation'
import { v4 as uuidv4 } from 'uuid'
import * as v from 'valibot'
import { createServerClient } from '@/lib/supabase-server'
import { ExpenseSchema, formDataToObject } from '@/lib/validations'
import { calculateChildAge } from '@/utils/date'

interface CreateExpenseState {
  error?: string
  success?: boolean
  fieldErrors?: Record<string, string[]>
}

interface UpdateExpenseState {
  error?: string
  success?: boolean
  fieldErrors?: Record<string, string[]>
}

interface DeleteExpenseState {
  error?: string
  success?: boolean
}

export async function createExpenseAction(
  _prevState: CreateExpenseState | null,
  formData: FormData,
): Promise<CreateExpenseState> {
  // FormDataを変換（amountは数値に変換）
  const rawData = formDataToObject(formData, [
    'category_id',
    'amount',
    'title',
    'description',
    'expense_date',
    'location',
  ])

  // amountを数値に変換
  const dataWithAmount = {
    ...rawData,
    amount: rawData.amount ? Number(rawData.amount) : undefined,
  }

  // バリデーション
  const result = v.safeParse(ExpenseSchema, dataWithAmount)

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

  const { category_id, amount, title, description, expense_date, location } =
    result.output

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

    // ユーザープロフィールを取得
    const { data: userProfile, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .single()

    if (userError || !userProfile) {
      return { error: 'ユーザー情報の取得に失敗しました' }
    }

    // 子供の月齢を計算
    const childAge = userProfile.child_birth_year_month
      ? calculateChildAge(userProfile.child_birth_year_month)
      : null

    const now = new Date().toISOString()
    const expenseId = uuidv4()

    // 支出を作成
    const { error: createError } = await supabase
      .from('expense_records')
      .insert({
        id: expenseId,
        user_id: authUser.id,
        category_id,
        amount,
        title,
        description: description || null,
        expense_date,
        location: location || null,
        child_age_months: childAge?.totalMonths || null,
        created_at: now,
        updated_at: now,
      })

    if (createError) {
      console.error('支出作成エラー:', createError)
      return { error: '支出の記録に失敗しました' }
    }

    // 成功を返してからリダイレクト
    return { success: true }
  } catch (error) {
    console.error('支出作成エラー:', error)
    // redirectエラーは正常なので再throw
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
      throw error
    }
    return { error: 'サーバーエラーが発生しました' }
  }
}

export async function updateExpenseAction(
  _prevState: UpdateExpenseState | null,
  formData: FormData,
): Promise<UpdateExpenseState> {
  // FormDataを変換（amountは数値に変換）
  const rawData = formDataToObject(formData, [
    'id',
    'category_id',
    'amount',
    'title',
    'description',
    'expense_date',
    'location',
  ])

  if (!rawData.id) {
    return { error: '支出IDが指定されていません' }
  }

  // IDを保持
  const expenseId = rawData.id as string

  // amountを数値に変換
  const dataWithAmount = {
    ...rawData,
    amount: rawData.amount ? Number(rawData.amount) : undefined,
  } as any

  // バリデーション（idを除く）
  const { id, ...validationData } = dataWithAmount
  const result = v.safeParse(ExpenseSchema, validationData)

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

  const { category_id, amount, title, description, expense_date, location } =
    result.output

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

    // 支出が存在し、ユーザーのものかチェック
    const { data: existingExpense, error: fetchError } = await supabase
      .from('expense_records')
      .select('user_id')
      .eq('id', expenseId)
      .single()

    if (fetchError || !existingExpense) {
      return { error: '支出が見つかりません' }
    }

    if (existingExpense.user_id !== authUser.id) {
      return { error: '他のユーザーの支出は編集できません' }
    }

    // ユーザープロフィールを取得
    const { data: userProfile, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .single()

    if (userError || !userProfile) {
      return { error: 'ユーザー情報の取得に失敗しました' }
    }

    // 子供の月齢を計算
    const childAge = userProfile.child_birth_year_month
      ? calculateChildAge(userProfile.child_birth_year_month)
      : null

    const now = new Date().toISOString()

    // 支出を更新
    const { error: updateError } = await supabase
      .from('expense_records')
      .update({
        category_id,
        amount,
        title,
        description: description || null,
        expense_date,
        location: location || null,
        child_age_months: childAge?.totalMonths || null,
        updated_at: now,
      })
      .eq('id', expenseId)

    if (updateError) {
      console.error('支出更新エラー:', updateError)
      return { error: '支出の更新に失敗しました' }
    }

    // 成功を返す
    return { success: true }
  } catch (error) {
    console.error('支出更新エラー:', error)
    // redirectエラーは正常なので再throw
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
      throw error
    }
    return { error: 'サーバーエラーが発生しました' }
  }
}

export async function deleteExpenseAction(
  _prevState: DeleteExpenseState | null,
  formData: FormData,
): Promise<DeleteExpenseState> {
  const expenseId = formData.get('id') as string

  if (!expenseId) {
    return { error: '支出IDが指定されていません' }
  }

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

    // 支出が存在し、ユーザーのものかチェック
    const { data: existingExpense, error: fetchError } = await supabase
      .from('expense_records')
      .select('user_id')
      .eq('id', expenseId)
      .single()

    if (fetchError || !existingExpense) {
      return { error: '支出が見つかりません' }
    }

    if (existingExpense.user_id !== authUser.id) {
      return { error: '他のユーザーの支出は削除できません' }
    }

    // 支出を削除
    const { error: deleteError } = await supabase
      .from('expense_records')
      .delete()
      .eq('id', expenseId)

    if (deleteError) {
      console.error('支出削除エラー:', deleteError)
      return { error: '支出の削除に失敗しました' }
    }

    return { success: true }
  } catch (error) {
    console.error('支出削除エラー:', error)
    // redirectエラーは正常なので再throw
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
      throw error
    }
    return { error: 'サーバーエラーが発生しました' }
  }
}
