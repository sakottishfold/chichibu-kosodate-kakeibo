import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase-server'

export async function GET() {
  try {
    const supabase = await createServerClient()

    const { data: categories, error } = await supabase
      .from('expense_categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })

    if (error) {
      console.error('カテゴリ取得エラー:', error)
      return NextResponse.json(
        { error: 'カテゴリの取得に失敗しました' },
        { status: 500 },
      )
    }

    // 階層構造に変換
    const categoryMap = new Map()
    const rootCategories: any[] = []

    // まずすべてのカテゴリをマップに登録
    categories.forEach((category) => {
      categoryMap.set(category.id, { ...category, children: [] })
    })

    // 親子関係を構築
    categories.forEach((category) => {
      if (category.parent_category_id) {
        const parent = categoryMap.get(category.parent_category_id)
        if (parent) {
          parent.children.push(categoryMap.get(category.id))
        }
      } else {
        rootCategories.push(categoryMap.get(category.id))
      }
    })

    return NextResponse.json({
      success: true,
      data: rootCategories,
    })
  } catch (error) {
    console.error('カテゴリ取得エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 },
    )
  }
}

// カテゴリの初期データを作成
export async function POST() {
  try {
    const supabase = await createServerClient()

    // 既存のカテゴリをチェック
    const { data: existingCategories } = await supabase
      .from('expense_categories')
      .select('id')
      .limit(1)

    if (existingCategories && existingCategories.length > 0) {
      return NextResponse.json({
        success: true,
        message: 'カテゴリは既に存在しています',
      })
    }

    // 基本カテゴリの定義
    const categories = [
      // 食費
      { name: '食費', parent_category_id: null, sort_order: 1 },
      {
        name: '離乳食・ベビーフード',
        parent_category_id: null,
        sort_order: 11,
      },
      { name: '外食', parent_category_id: null, sort_order: 12 },

      // 衣服・身の回り品
      { name: '衣服・身の回り品', parent_category_id: null, sort_order: 2 },
      { name: 'ベビー服・子供服', parent_category_id: null, sort_order: 21 },
      { name: 'おむつ・ベビー用品', parent_category_id: null, sort_order: 22 },

      // 医療・健康
      { name: '医療・健康', parent_category_id: null, sort_order: 3 },
      { name: '病院・薬代', parent_category_id: null, sort_order: 31 },
      { name: '予防接種・健診', parent_category_id: null, sort_order: 32 },

      // 教育・習い事
      { name: '教育・習い事', parent_category_id: null, sort_order: 4 },
      { name: '保育園・幼稚園', parent_category_id: null, sort_order: 41 },
      { name: '習い事・教材', parent_category_id: null, sort_order: 42 },

      // 交通費
      { name: '交通費', parent_category_id: null, sort_order: 5 },
      { name: 'ガソリン・車関連', parent_category_id: null, sort_order: 51 },
      { name: '公共交通機関', parent_category_id: null, sort_order: 52 },

      // 娯楽・レジャー
      { name: '娯楽・レジャー', parent_category_id: null, sort_order: 6 },
      { name: 'おもちゃ・絵本', parent_category_id: null, sort_order: 61 },
      { name: 'お出かけ・旅行', parent_category_id: null, sort_order: 62 },

      // その他
      { name: 'その他', parent_category_id: null, sort_order: 9 },
    ]

    const { error } = await supabase.from('expense_categories').insert(
      categories.map((category) => ({
        ...category,
        is_active: true,
      })),
    )

    if (error) {
      console.error('カテゴリ作成エラー:', error)
      return NextResponse.json(
        { error: 'カテゴリの作成に失敗しました' },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      message: 'カテゴリを作成しました',
    })
  } catch (error) {
    console.error('カテゴリ作成エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 },
    )
  }
}
