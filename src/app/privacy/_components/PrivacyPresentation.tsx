'use client'

import {
  ExclamationTriangleIcon,
  EyeIcon,
  EyeSlashIcon,
  ShieldCheckIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline'
import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import { updatePrivacySettingsAction } from '@/actions/privacy'
import { Button } from '@/components/ui/Button'
import { Layout, PageContent, PageHeader } from '@/components/ui/Layout'
import type { User, UserPrivacySettings } from '@/types'

interface PrivacyPresentationProps {
  user: User
  privacySettings: UserPrivacySettings | null
}

export function PrivacyPresentation({ user, privacySettings }: PrivacyPresentationProps) {
  const [state, formAction, pending] = useActionState(updatePrivacySettingsAction, null)
  const [formData, setFormData] = useState({
    share_data: privacySettings?.share_data ?? false,
    share_with_region: privacySettings?.share_with_region ?? false,
    share_with_age_group: privacySettings?.share_with_age_group ?? false,
    share_amount_range: privacySettings?.share_amount_range ?? false,
    anonymization_level: privacySettings?.anonymization_level ?? 'full',
  })

  // プライバシー設定の変更時にフォームデータを更新
  useEffect(() => {
    if (privacySettings) {
      setFormData({
        share_data: privacySettings.share_data,
        share_with_region: privacySettings.share_with_region,
        share_with_age_group: privacySettings.share_with_age_group,
        share_amount_range: privacySettings.share_amount_range,
        anonymization_level: privacySettings.anonymization_level,
      })
    }
  }, [privacySettings])

  const handleInputChange = (name: string, value: boolean | string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  return (
    <Layout>
      <PageHeader
        title="プライバシー設定"
        description="データ共有とプライバシーレベルを設定できます"
        action={
          <Link href="/dashboard">
            <Button variant="secondary">ダッシュボードに戻る</Button>
          </Link>
        }
      />

      <PageContent>
        {/* 重要な注意事項 */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 mb-8">
          <div className="flex items-start">
            <ExclamationTriangleIcon className="h-6 w-6 text-amber-600 mr-3 flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-lg font-medium text-amber-800 mb-2">
                プライバシーについて
              </h3>
              <div className="text-sm text-amber-700 space-y-2">
                <p>
                  • あなたの個人情報や個別の支出詳細が他のユーザーに表示されることはありません
                </p>
                <p>
                  • 共有されるのは匿名化された統計データのみです
                </p>
                <p>
                  • いつでも設定を変更でき、共有を停止することができます
                </p>
                <p>
                  • データ共有により、地域の平均支出や傾向と比較できるようになります
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 現在の設定状況 */}
        <div className="bg-white overflow-hidden shadow rounded-lg mb-8">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4 flex items-center">
              <ShieldCheckIcon className="h-5 w-5 text-green-600 mr-2" />
              現在の設定状況
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center">
                {formData.share_data ? (
                  <EyeIcon className="h-5 w-5 text-green-600 mr-2" />
                ) : (
                  <EyeSlashIcon className="h-5 w-5 text-gray-400 mr-2" />
                )}
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    データ共有
                  </p>
                  <p className="text-sm text-gray-500">
                    {formData.share_data ? '有効' : '無効'}
                  </p>
                </div>
              </div>
              <div className="flex items-center">
                <UserGroupIcon className="h-5 w-5 text-blue-600 mr-2" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    匿名化レベル
                  </p>
                  <p className="text-sm text-gray-500">
                    {formData.anonymization_level === 'full' && '完全匿名'}
                    {formData.anonymization_level === 'partial' && '部分匿名'}
                    {formData.anonymization_level === 'none' && '匿名化なし'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 設定フォーム */}
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              プライバシー設定の変更
            </h3>

            {state?.success && (
              <div className="mb-4 bg-green-50 border border-green-200 rounded-md p-3">
                <p className="text-sm text-green-600">
                  プライバシー設定を更新しました
                </p>
              </div>
            )}

            {state?.error && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-md p-3">
                <p className="text-sm text-red-600">{state.error}</p>
              </div>
            )}

            <form action={formAction} className="space-y-6">
              {/* 基本データ共有設定 */}
              <div className="space-y-4">
                <h4 className="text-md font-medium text-gray-900">基本設定</h4>
                
                <div className="flex items-start">
                  <div className="flex items-center h-5">
                    <input
                      id="share_data"
                      name="share_data"
                      type="checkbox"
                      checked={formData.share_data}
                      onChange={(e) => handleInputChange('share_data', e.target.checked)}
                      disabled={pending}
                      className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded"
                    />
                  </div>
                  <div className="ml-3 text-sm">
                    <label htmlFor="share_data" className="font-medium text-gray-700">
                      匿名化統計データの共有を許可する
                    </label>
                    <p className="text-gray-500">
                      他のユーザーと地域統計を比較するために、匿名化されたデータの使用を許可します
                    </p>
                  </div>
                </div>
              </div>

              {/* 詳細共有設定 */}
              {formData.share_data && (
                <div className="space-y-4 pl-7 border-l-2 border-indigo-100">
                  <h4 className="text-md font-medium text-gray-900">詳細設定</h4>
                  
                  <div className="flex items-start">
                    <div className="flex items-center h-5">
                      <input
                        id="share_with_region"
                        name="share_with_region"
                        type="checkbox"
                        checked={formData.share_with_region}
                        onChange={(e) => handleInputChange('share_with_region', e.target.checked)}
                        disabled={pending}
                        className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded"
                      />
                    </div>
                    <div className="ml-3 text-sm">
                      <label htmlFor="share_with_region" className="font-medium text-gray-700">
                        地域別統計に参加する
                      </label>
                      <p className="text-gray-500">
                        お住まいの地域（{user.area ? `${user.area}` : '未設定'}）での平均支出比較に参加します
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <div className="flex items-center h-5">
                      <input
                        id="share_with_age_group"
                        name="share_with_age_group"
                        type="checkbox"
                        checked={formData.share_with_age_group}
                        onChange={(e) => handleInputChange('share_with_age_group', e.target.checked)}
                        disabled={pending}
                        className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded"
                      />
                    </div>
                    <div className="ml-3 text-sm">
                      <label htmlFor="share_with_age_group" className="font-medium text-gray-700">
                        年齢層別統計に参加する
                      </label>
                      <p className="text-gray-500">
                        お子様の年齢が近い世帯での支出比較に参加します
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <div className="flex items-center h-5">
                      <input
                        id="share_amount_range"
                        name="share_amount_range"
                        type="checkbox"
                        checked={formData.share_amount_range}
                        onChange={(e) => handleInputChange('share_amount_range', e.target.checked)}
                        disabled={pending}
                        className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300 rounded"
                      />
                    </div>
                    <div className="ml-3 text-sm">
                      <label htmlFor="share_amount_range" className="font-medium text-gray-700">
                        金額範囲での統計共有
                      </label>
                      <p className="text-gray-500">
                        正確な金額ではなく、金額範囲（例：3-5万円）での統計に参加します
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* 匿名化レベル */}
              <div className="space-y-4">
                <h4 className="text-md font-medium text-gray-900">匿名化レベル</h4>
                
                <div className="space-y-3">
                  <div className="flex items-center">
                    <input
                      id="anonymization_full"
                      name="anonymization_level"
                      type="radio"
                      value="full"
                      checked={formData.anonymization_level === 'full'}
                      onChange={(e) => handleInputChange('anonymization_level', e.target.value)}
                      disabled={pending}
                      className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300"
                    />
                    <label htmlFor="anonymization_full" className="ml-3 block text-sm font-medium text-gray-700">
                      完全匿名
                    </label>
                  </div>
                  <p className="ml-7 text-sm text-gray-500">
                    すべてのデータが完全に匿名化され、個人特定は不可能です（推奨）
                  </p>

                  <div className="flex items-center">
                    <input
                      id="anonymization_partial"
                      name="anonymization_level"
                      type="radio"
                      value="partial"
                      checked={formData.anonymization_level === 'partial'}
                      onChange={(e) => handleInputChange('anonymization_level', e.target.value)}
                      disabled={pending}
                      className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300"
                    />
                    <label htmlFor="anonymization_partial" className="ml-3 block text-sm font-medium text-gray-700">
                      部分匿名
                    </label>
                  </div>
                  <p className="ml-7 text-sm text-gray-500">
                    一部の情報（地域、年齢層）は保持しますが、個人特定は困難です
                  </p>

                  <div className="flex items-center">
                    <input
                      id="anonymization_none"
                      name="anonymization_level"
                      type="radio"
                      value="none"
                      checked={formData.anonymization_level === 'none'}
                      onChange={(e) => handleInputChange('anonymization_level', e.target.value)}
                      disabled={pending}
                      className="focus:ring-indigo-500 h-4 w-4 text-indigo-600 border-gray-300"
                    />
                    <label htmlFor="anonymization_none" className="ml-3 block text-sm font-medium text-gray-700">
                      匿名化なし
                    </label>
                  </div>
                  <p className="ml-7 text-sm text-gray-500">
                    統計的な集約のみ行い、詳細な属性情報を保持します
                  </p>
                </div>
              </div>

              {/* 保存ボタン */}
              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                <Link href="/dashboard">
                  <Button variant="outline" disabled={pending}>
                    キャンセル
                  </Button>
                </Link>
                <Button type="submit" disabled={pending}>
                  {pending ? '保存中...' : '設定を保存'}
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* 利用されるデータの説明 */}
        <div className="mt-8 bg-gray-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            統計に使用されるデータについて
          </h3>
          <div className="text-sm text-gray-600 space-y-2">
            <p>
              <strong>使用されるデータ：</strong>
              支出金額、カテゴリ、支出日、お子様の年齢（月齢）、お住まいの地域
            </p>
            <p>
              <strong>使用されないデータ：</strong>
              表示名、支出の詳細説明、具体的な場所、招待コード情報
            </p>
            <p>
              <strong>データの保護：</strong>
              すべてのデータは暗号化され、統計計算のためのみに使用されます
            </p>
          </div>
        </div>
      </PageContent>
    </Layout>
  )
}