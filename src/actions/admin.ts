'use server'

import { v4 as uuidv4 } from 'uuid'
import * as v from 'valibot'
import { createServerClient } from '@/lib/supabase-server'
import { CreateInviteCodeSchema, formDataToObject } from '@/lib/validations'

interface CreateInviteCodeState {
  error?: string
  success?: boolean
  code?: string
  fieldErrors?: Record<string, string[]>
}

// 招待コードを生成
function generateInviteCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

export async function createInviteCodeAction(
  _prevState: CreateInviteCodeState | null,
  formData: FormData,
): Promise<CreateInviteCodeState> {
  // FormDataを変換
  const rawData = formDataToObject(formData, [
    'owner_name',
    'description',
    'type',
  ])
  // typeのデフォルト値を設定
  if (!rawData.type) {
    rawData.type = 'general'
  }

  // バリデーション
  const result = v.safeParse(CreateInviteCodeSchema, rawData)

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

  const { owner_name, description, type } = result.output

  try {
    const supabase = await createServerClient()

    // ユニークな招待コードを生成
    let inviteCode: string
    let isUnique = false
    let attempts = 0

    do {
      inviteCode = generateInviteCode()
      attempts++

      if (attempts > 10) {
        return { error: '招待コード生成に失敗しました' }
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
      return { error: '招待コードの作成に失敗しました' }
    }

    return {
      success: true,
      code: newInviteCode.code,
    }
  } catch (error) {
    console.error('招待コード作成エラー:', error)
    return { error: 'サーバーエラーが発生しました' }
  }
}
