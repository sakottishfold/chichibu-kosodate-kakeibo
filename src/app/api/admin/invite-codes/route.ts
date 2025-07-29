import { type NextRequest, NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { createServerClient } from '@/lib/supabase-server'

// 招待コードを生成
function generateInviteCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

// 招待コードを作成
export async function POST(request: NextRequest) {
  try {
    const { type = 'general', owner_name, description } = await request.json()

    if (!owner_name) {
      return NextResponse.json({ error: '発行者名は必須です' }, { status: 400 })
    }

    const supabase = await createServerClient()

    // ユニークな招待コードを生成
    let inviteCode: string
    let isUnique = false
    let attempts = 0

    do {
      inviteCode = generateInviteCode()
      attempts++

      if (attempts > 10) {
        return NextResponse.json(
          { error: '招待コード生成に失敗しました' },
          { status: 500 },
        )
      }

      const { data: existing } = await supabase
        .from('invitation_codes')
        .select('id')
        .eq('code', inviteCode)
        .single()

      isUnique = !existing
    } while (!isUnique)

    const now = new Date().toISOString()
    const id = uuidv4()

    // 招待コードを作成
    const { data: newInviteCode, error } = await supabase
      .from('invitation_codes')
      .insert({
        id,
        code: inviteCode,
        type,
        owner_name: owner_name.trim(),
        description: description?.trim() || null,
        usage_count: 0,
        is_active: true,
        created_at: now,
        created_by: null, // 管理者機能のため
      })
      .select()
      .single()

    if (error) {
      console.error('招待コード作成エラー:', error)
      return NextResponse.json(
        { error: '招待コードの作成に失敗しました' },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: newInviteCode,
    })
  } catch (error) {
    console.error('招待コード作成エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 },
    )
  }
}

// 招待コード一覧を取得
export async function GET() {
  try {
    const supabase = await createServerClient()

    const { data: inviteCodes, error } = await supabase
      .from('invitation_codes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('招待コード取得エラー:', error)
      return NextResponse.json(
        { error: '招待コードの取得に失敗しました' },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      data: inviteCodes || [],
    })
  } catch (error) {
    console.error('招待コード取得エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 },
    )
  }
}
