import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'
import { formatBirthYearMonthForDB } from '@/utils/database'

export async function POST(request: NextRequest) {
  try {
    const {
      displayName,
      childBirthYearMonth,
      area,
      inviteCode,
      email,
      password,
    } = await request.json()

    if (
      !displayName ||
      !childBirthYearMonth ||
      !inviteCode ||
      !email ||
      !password
    ) {
      return NextResponse.json(
        { error: '必須項目が入力されていません' },
        { status: 400 },
      )
    }

    // 生年月のフォーマットをチェック
    const birthYearMonthRegex = /^\d{4}-\d{2}$/
    if (!birthYearMonthRegex.test(childBirthYearMonth)) {
      return NextResponse.json(
        { error: '生年月の形式が正しくありません（YYYY-MM）' },
        { status: 400 },
      )
    }

    // YYYY-MM形式をYYYY-MM-01形式に変換（データベースのdate型対応）
    const birthDate = formatBirthYearMonthForDB(childBirthYearMonth)

    const supabase = await createServerClient()

    const { data: inviteCodeData, error: inviteError } = await supabase
      .from('invitation_codes')
      .select('*')
      .eq('code', inviteCode)
      .eq('is_active', true)
      .single()

    if (inviteError || !inviteCodeData) {
      return NextResponse.json(
        { error: '無効な招待コードです' },
        { status: 400 },
      )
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
      console.error('認証ユーザー作成エラー:', authError)
      return NextResponse.json({ error: authError.message }, { status: 400 })
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'ユーザー作成に失敗しました' },
        { status: 500 },
      )
    }

    const now = new Date().toISOString()

    // プロフィール情報をusersテーブルに保存
    const { data: user, error: userError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        display_name: displayName,
        child_birth_year_month: birthDate,
        area: area || null,
        invitation_code_used: inviteCode,
        invited_by: inviteCodeData.created_by,
        created_at: now,
        updated_at: now,
      })
      .select()
      .single()

    if (userError) {
      console.error('ユーザープロフィール作成エラー:', userError)
      // 認証ユーザーが作成されているので、削除するか適切に処理
      return NextResponse.json(
        { error: 'ユーザー登録に失敗しました' },
        { status: 500 },
      )
    }

    const { error: updateError } = await supabase
      .from('invitation_codes')
      .update({
        usage_count: inviteCodeData.usage_count + 1,
      })
      .eq('id', inviteCodeData.id)

    if (updateError) {
      console.error('招待コード使用回数更新エラー:', updateError)
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        display_name: user.display_name,
        child_birth_year_month: user.child_birth_year_month,
        area: user.area,
      },
    })
  } catch (error) {
    console.error('ユーザー登録エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 },
    )
  }
}
