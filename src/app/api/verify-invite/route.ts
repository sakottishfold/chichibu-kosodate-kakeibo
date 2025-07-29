import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json()

    if (!code) {
      return NextResponse.json(
        { error: '招待コードが入力されていません' },
        { status: 400 },
      )
    }

    const supabase = await createServerClient()

    const { data: inviteCode, error } = await supabase
      .from('invitation_codes')
      .select('*')
      .eq('code', code)
      .eq('is_active', true)
      .single()

    if (error || !inviteCode) {
      return NextResponse.json(
        { error: '無効な招待コードです' },
        { status: 400 },
      )
    }

    return NextResponse.json({
      success: true,
      inviteCode: {
        id: inviteCode.id,
        type: inviteCode.type,
        owner_name: inviteCode.owner_name,
        description: inviteCode.description,
      },
    })
  } catch (error) {
    console.error('招待コード検証エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 },
    )
  }
}
