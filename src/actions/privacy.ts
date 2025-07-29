'use server'

import { redirect } from 'next/navigation'
import { v4 as uuidv4 } from 'uuid'
import * as v from 'valibot'
import { createServerClient } from '@/lib/supabase-server'
import { formDataToObject } from '@/lib/validations'
import type { UserPrivacySettings } from '@/types'

const PrivacySettingsSchema = v.object({
  share_data: v.boolean(),
  share_with_region: v.boolean(),
  share_with_age_group: v.boolean(), 
  share_amount_range: v.boolean(),
  anonymization_level: v.picklist(['none', 'partial', 'full'])
})

interface UpdatePrivacySettingsState {
  error?: string
  success?: boolean
  fieldErrors?: Record<string, string[]>
}

export async function getPrivacySettings(): Promise<UserPrivacySettings | null> {
  try {
    const supabase = await createServerClient()

    // 現在のユーザーを取得
    const {
      data: { user: authUser },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !authUser) {
      return null
    }

    // プライバシー設定を取得
    const { data, error } = await supabase
      .from('user_privacy_settings')
      .select('*')
      .eq('user_id', authUser.id)
      .single()

    if (error) {
      // 設定が存在しない場合はデフォルト値を返す
      if (error.code === 'PGRST116') {
        return createDefaultPrivacySettings(authUser.id)
      }
      console.error('プライバシー設定取得エラー:', error)
      return null
    }

    return data as UserPrivacySettings
  } catch (error) {
    console.error('プライバシー設定取得エラー:', error)
    return null
  }
}

async function createDefaultPrivacySettings(userId: string): Promise<UserPrivacySettings | null> {
  try {
    const supabase = await createServerClient()
    const now = new Date().toISOString()
    const settingsId = uuidv4()

    const defaultSettings = {
      id: settingsId,
      user_id: userId,
      share_data: false,
      share_with_region: false,
      share_with_age_group: false,
      share_amount_range: false,
      anonymization_level: 'full' as const,
      created_at: now,
      updated_at: now,
    }

    const { data, error } = await supabase
      .from('user_privacy_settings')
      .insert(defaultSettings)
      .select()
      .single()

    if (error) {
      console.error('デフォルトプライバシー設定作成エラー:', error)
      return null
    }

    return data as UserPrivacySettings
  } catch (error) {
    console.error('デフォルトプライバシー設定作成エラー:', error)
    return null
  }
}

export async function updatePrivacySettingsAction(
  _prevState: UpdatePrivacySettingsState | null,
  formData: FormData,
): Promise<UpdatePrivacySettingsState> {
  // FormDataを変換（boolean値を適切に処理）
  const rawData = {
    share_data: formData.get('share_data') === 'on',
    share_with_region: formData.get('share_with_region') === 'on',
    share_with_age_group: formData.get('share_with_age_group') === 'on',
    share_amount_range: formData.get('share_amount_range') === 'on',
    anonymization_level: formData.get('anonymization_level') as string,
  }

  // バリデーション
  const result = v.safeParse(PrivacySettingsSchema, rawData)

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

  const { share_data, share_with_region, share_with_age_group, share_amount_range, anonymization_level } = result.output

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

    const now = new Date().toISOString()

    // 既存の設定を確認
    const { data: existingSettings } = await supabase
      .from('user_privacy_settings')
      .select('id')
      .eq('user_id', authUser.id)
      .single()

    if (existingSettings) {
      // 既存設定を更新
      const { error: updateError } = await supabase
        .from('user_privacy_settings')
        .update({
          share_data,
          share_with_region,
          share_with_age_group,
          share_amount_range,
          anonymization_level,
          updated_at: now,
        })
        .eq('user_id', authUser.id)

      if (updateError) {
        console.error('プライバシー設定更新エラー:', updateError)
        return { error: 'プライバシー設定の更新に失敗しました' }
      }
    } else {
      // 新規設定を作成
      const settingsId = uuidv4()
      const { error: insertError } = await supabase
        .from('user_privacy_settings')
        .insert({
          id: settingsId,
          user_id: authUser.id,
          share_data,
          share_with_region,
          share_with_age_group,
          share_amount_range,
          anonymization_level,
          created_at: now,
          updated_at: now,
        })

      if (insertError) {
        console.error('プライバシー設定作成エラー:', insertError)
        return { error: 'プライバシー設定の作成に失敗しました' }
      }
    }

    // データ共有設定が変更された場合、集約統計を再計算する必要がある
    // TODO: バックグラウンドで集約統計を更新する処理を実装

    return { success: true }
  } catch (error) {
    console.error('プライバシー設定更新エラー:', error)
    // redirectエラーは正常なので再throw
    if (error instanceof Error && error.message.includes('NEXT_REDIRECT')) {
      throw error
    }
    return { error: 'サーバーエラーが発生しました' }
  }
}