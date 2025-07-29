'use client'

import {
  CalendarIcon,
  MapPinIcon,
  UserIcon,
} from '@heroicons/react/24/outline'
import Link from 'next/link'
import { useActionState, useEffect } from 'react'
import { updateProfileAction } from '@/actions/profile'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Layout, PageContent, PageHeader } from '@/components/ui/Layout'
import { Select } from '@/components/ui/Select'
import { useAuth } from '@/contexts/AuthContext'
import type { User } from '@/types'
import { AREAS } from '@/types'
import { formatChildAge } from '@/utils/date'

interface ProfilePresentationProps {
  user: User
}

export function ProfilePresentation({ user }: ProfilePresentationProps) {
  const [state, formAction, pending] = useActionState(updateProfileAction, null)
  const { refreshUser } = useAuth()

  // 更新成功時にユーザー情報を再取得
  useEffect(() => {
    if (state?.success) {
      refreshUser()
    }
  }, [state?.success, refreshUser])

  return (
    <Layout>
      <PageHeader
        title="プロフィール設定"
        description="アカウント情報を編集できます"
        action={
          <Link href="/dashboard">
            <Button variant="secondary">ダッシュボードに戻る</Button>
          </Link>
        }
      />

      <PageContent>
        {/* 現在の情報表示 */}
        <div className="bg-white overflow-hidden shadow rounded-lg mb-8">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              現在の設定
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center">
                <UserIcon className="h-5 w-5 text-gray-400 mr-2" />
                <div>
                  <p className="text-sm text-gray-500">表示名</p>
                  <p className="text-lg font-semibold">
                    {user.display_name || '未設定'}
                  </p>
                </div>
              </div>
              <div className="flex items-center">
                <CalendarIcon className="h-5 w-5 text-gray-400 mr-2" />
                <div>
                  <p className="text-sm text-gray-500">お子様の年齢</p>
                  <p className="text-lg font-semibold">
                    {user.child_birth_year_month
                      ? formatChildAge(user.child_birth_year_month)
                      : '未設定'}
                  </p>
                </div>
              </div>
              {user.area && (
                <div className="flex items-center">
                  <MapPinIcon className="h-5 w-5 text-gray-400 mr-2" />
                  <div>
                    <p className="text-sm text-gray-500">お住まいの地域</p>
                    <p className="text-lg font-semibold">
                      {AREAS.find((area) => area.value === user.area)?.label || user.area}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 編集フォーム */}
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              プロフィール編集
            </h3>

            {state?.success && (
              <div className="mb-4 bg-green-50 border border-green-200 rounded-md p-3">
                <p className="text-sm text-green-600">
                  プロフィールを更新しました
                </p>
              </div>
            )}

            {state?.error && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-3">
                <p className="text-sm text-red-600">{state.error}</p>
              </div>
            )}

            <form action={formAction} className="space-y-6">
              {/* 表示名 */}
              <Input
                label="表示名"
                name="display_name"
                type="text"
                defaultValue={user.display_name || ''}
                placeholder="例: 山田太郎"
                required
                disabled={pending}
                error={state?.fieldErrors?.display_name?.[0]}
              />
              {state?.fieldErrors?.display_name && state.fieldErrors.display_name.length > 1 && (
                <div className="mt-1">
                  {state.fieldErrors.display_name.slice(1).map((error) => (
                    <p key={error} className="text-sm text-red-600">
                      {error}
                    </p>
                  ))}
                </div>
              )}

              {/* お子様の生年月 */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  お子様の生年月
                </label>
                <Input
                  name="child_birth_year_month"
                  type="month"
                  defaultValue={user.child_birth_year_month || ''}
                  disabled={pending}
                  error={state?.fieldErrors?.child_birth_year_month?.[0]}
                />
                {state?.fieldErrors?.child_birth_year_month && state.fieldErrors.child_birth_year_month.length > 1 && (
                  <div className="mt-1">
                    {state.fieldErrors.child_birth_year_month.slice(1).map((error) => (
                      <p key={error} className="text-sm text-red-600">
                        {error}
                      </p>
                    ))}
                  </div>
                )}
                <p className="text-sm text-gray-500">
                  年齢に応じた支出分析に使用されます
                </p>
              </div>

              {/* 地域 */}
              <Select
                label="お住まいの地域"
                name="area"
                defaultValue={user.area || ''}
                disabled={pending}
                options={[
                  { value: '', label: '選択してください' },
                  ...AREAS,
                ]}
                error={state?.fieldErrors?.area?.[0]}
              />
              {state?.fieldErrors?.area && state.fieldErrors.area.length > 1 && (
                <div className="mt-1">
                  {state.fieldErrors.area.slice(1).map((error) => (
                    <p key={error} className="text-sm text-red-600">
                      {error}
                    </p>
                  ))}
                </div>
              )}

              {/* 保存ボタン */}
              <div className="flex justify-end space-x-3">
                <Link href="/dashboard">
                  <Button variant="outline" disabled={pending}>
                    キャンセル
                  </Button>
                </Link>
                <Button type="submit" disabled={pending}>
                  {pending ? '保存中...' : '保存する'}
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* プライバシー設定へのリンク */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-medium text-blue-900 mb-2">
                プライバシー設定
              </h3>
              <p className="text-sm text-blue-700 mb-4">
                データ共有の設定や匿名化レベルを管理できます。地域の他の子育て世帯との支出比較機能をご利用いただけます。
              </p>
            </div>
            <Link href="/privacy">
              <Button variant="outline" className="ml-4">
                設定する
              </Button>
            </Link>
          </div>
        </div>

        {/* アカウント情報 */}
        <div className="mt-8 bg-white overflow-hidden shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              アカウント情報
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2">
                <div>
                  <p className="text-sm font-medium text-gray-900">ユーザーID</p>
                  <p className="text-sm text-gray-500">
                    {user.id}
                  </p>
                </div>
              </div>
              <div className="flex justify-between items-center py-2">
                <div>
                  <p className="text-sm font-medium text-gray-900">登録日</p>
                  <p className="text-sm text-gray-500">
                    {new Date(user.created_at).toLocaleDateString('ja-JP', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>
              <div className="flex justify-between items-center py-2">
                <div>
                  <p className="text-sm font-medium text-gray-900">最終更新</p>
                  <p className="text-sm text-gray-500">
                    {new Date(user.updated_at).toLocaleDateString('ja-JP', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>
              {user.invitation_code_used && (
                <div className="flex justify-between items-center py-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">使用した招待コード</p>
                    <p className="text-sm text-gray-500">
                      {user.invitation_code_used}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </PageContent>
    </Layout>
  )
}