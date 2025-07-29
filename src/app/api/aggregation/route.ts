import { type NextRequest, NextResponse } from 'next/server'
import { calculateAndSaveAggregations } from '@/lib/aggregation'
import { createServerClient } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  try {
    // 管理者権限のチェック（今後実装）
    const { searchParams } = new URL(request.url)
    const month = searchParams.get('month')
    const force = searchParams.get('force') === 'true'

    // 認証チェック（開発中はスキップ、本番では管理者認証が必要）
    const supabase = await createServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    // 集約統計を計算
    await calculateAndSaveAggregations({
      month: month || undefined,
      forceRecalculate: force,
    })

    return NextResponse.json({
      success: true,
      message: '集約統計の計算が完了しました',
      month: month || 'current',
    })

  } catch (error) {
    console.error('集約統計計算エラー:', error)
    return NextResponse.json(
      { error: '集約統計の計算に失敗しました' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const month = searchParams.get('month')
    const region = searchParams.get('region')
    const ageGroup = searchParams.get('age_group')
    const categoryId = searchParams.get('category_id')

    if (!month) {
      return NextResponse.json(
        { error: '月の指定が必要です' },
        { status: 400 }
      )
    }

    // 認証チェック
    const supabase = await createServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: '認証が必要です' },
        { status: 401 }
      )
    }

    // 集約統計を取得
    let query = supabase
      .from('aggregated_statistics')
      .select('*')
      .eq('month', month)

    if (region) {
      query = query.eq('region', region)
    }
    
    if (ageGroup) {
      query = query.eq('age_group', ageGroup)
    }
    
    if (categoryId) {
      query = query.eq('category_id', categoryId)
    }

    const { data, error } = await query

    if (error) {
      console.error('集約統計取得エラー:', error)
      return NextResponse.json(
        { error: '集約統計の取得に失敗しました' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: data || [],
    })

  } catch (error) {
    console.error('集約統計取得エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    )
  }
}