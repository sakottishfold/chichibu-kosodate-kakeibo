import { type NextRequest, NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { createServerClient } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  try {
    const {
      user_id,
      category_id,
      amount,
      title,
      description,
      expense_date,
      location,
      child_age_months,
    } = await request.json()

    // バリデーション
    if (!user_id || !category_id || !amount || !title || !expense_date) {
      return NextResponse.json(
        { error: '必須項目が入力されていません' },
        { status: 400 },
      )
    }

    if (amount < 0 || amount > 9999999) {
      return NextResponse.json(
        { error: '金額は0円以上999万円以下で入力してください' },
        { status: 400 },
      )
    }

    const supabase = await createServerClient()

    // ユーザーの存在確認
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id')
      .eq('id', user_id)
      .single()

    if (userError || !user) {
      return NextResponse.json({ error: '無効なユーザーです' }, { status: 400 })
    }

    // カテゴリの存在確認
    const { data: category, error: categoryError } = await supabase
      .from('expense_categories')
      .select('id')
      .eq('id', category_id)
      .eq('is_active', true)
      .single()

    if (categoryError || !category) {
      return NextResponse.json({ error: '無効なカテゴリです' }, { status: 400 })
    }

    const expenseId = uuidv4()
    const now = new Date().toISOString()

    // 支出記録を作成
    const { data: expense, error: expenseError } = await supabase
      .from('expense_records')
      .insert({
        id: expenseId,
        user_id,
        category_id,
        amount: Number(amount),
        title: title.trim(),
        description: description?.trim() || null,
        expense_date,
        location: location?.trim() || null,
        child_age_months: child_age_months || null,
        is_anonymous: false,
        created_at: now,
        updated_at: now,
      })
      .select(`
        *,
        expense_categories (
          id,
          name
        )
      `)
      .single()

    if (expenseError) {
      console.error('支出記録作成エラー:', expenseError)
      return NextResponse.json(
        { error: '支出記録の作成に失敗しました' },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: expense,
    })
  } catch (error) {
    console.error('支出記録エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 },
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')
    const page = Number.parseInt(searchParams.get('page') || '1')
    const limit = Number.parseInt(searchParams.get('limit') || '20')
    const category = searchParams.get('category')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')

    if (!userId) {
      return NextResponse.json(
        { error: 'ユーザーIDが必要です' },
        { status: 400 },
      )
    }

    const supabase = await createServerClient()

    // クエリを構築
    let query = supabase
      .from('expense_records')
      .select(
        `
        *,
        expense_categories (
          id,
          name
        )
      `,
        { count: 'exact' },
      )
      .eq('user_id', userId)

    // フィルタを適用
    if (category) {
      query = query.eq('category_id', category)
    }

    if (startDate) {
      query = query.gte('expense_date', startDate)
    }

    if (endDate) {
      query = query.lte('expense_date', endDate)
    }

    // ページネーション
    const offset = (page - 1) * limit
    query = query
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    const { data: expenses, error, count } = await query

    if (error) {
      console.error('支出取得エラー:', error)
      return NextResponse.json(
        { error: '支出データの取得に失敗しました' },
        { status: 500 },
      )
    }

    const totalPages = Math.ceil((count || 0) / limit)

    return NextResponse.json({
      success: true,
      data: expenses || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages,
      },
    })
  } catch (error) {
    console.error('支出取得エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 },
    )
  }
}
