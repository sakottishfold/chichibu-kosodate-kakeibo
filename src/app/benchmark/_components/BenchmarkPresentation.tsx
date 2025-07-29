'use client'

import {
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  ChartBarIcon,
  ExclamationTriangleIcon,
  MapPinIcon,
  TrophyIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline'
import Link from 'next/link'
import React from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/Button'
import { Layout, PageContent, PageHeader } from '@/components/ui/Layout'
import type { User, BenchmarkData } from '@/types'
import { AREAS } from '@/types'
import { formatCurrency } from '@/utils/currency'

interface BenchmarkPresentationProps {
  user: User
  benchmarkData: BenchmarkData | null
  regionalRanking: { rank: number; total: number; percentile: number } | null
  month: string
}

const CustomTooltip = ({ active, payload, label }: unknown) => {
  const typedPayload = payload as Array<{ value: number; name: string; color: string }> | undefined
  
  if (active && typedPayload && typedPayload.length) {
    return (
      <div className="bg-white p-3 border border-gray-300 rounded-lg shadow-lg">
        <p className="text-sm font-medium text-gray-900">{label}</p>
        {typedPayload.map((entry, index) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {formatCurrency(entry.value)}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export function BenchmarkPresentation({
  user,
  benchmarkData,
  regionalRanking,
  month,
}: BenchmarkPresentationProps) {
  const monthName = new Date(month + '-01').toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
  })

  const userRegion = user.area ? 
    AREAS.find(area => area.value === user.area)?.label : '未設定'

  // データが不十分な場合の表示
  if (!benchmarkData || benchmarkData.user_total === 0) {
    return (
      <Layout>
        <PageHeader
          title="支出比較"
          description="地域や年齢層との支出比較"
          action={
            <Link href="/dashboard">
              <Button variant="secondary">ダッシュボードに戻る</Button>
            </Link>
          }
        />

        <PageContent>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-8 text-center">
            <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-amber-600 mb-4" />
            <h3 className="text-lg font-medium text-amber-800 mb-2">
              比較データが不足しています
            </h3>
            <div className="text-sm text-amber-700 space-y-2 max-w-md mx-auto">
              <p>支出比較を利用するには以下が必要です：</p>
              <ul className="list-disc list-inside space-y-1">
                <li>今月の支出記録</li>
                <li>プライバシー設定でデータ共有を有効化</li>
                <li>同地域・同年齢層に十分な参加者</li>
              </ul>
            </div>
            <div className="mt-6 space-x-4">
              <Link href="/expense/new">
                <Button>支出を記録する</Button>
              </Link>
              <Link href="/privacy">
                <Button variant="outline">プライバシー設定</Button>
              </Link>
            </div>
          </div>
        </PageContent>
      </Layout>
    )
  }

  // 比較データの計算
  const regionComparison = benchmarkData.region_avg > 0 ? 
    ((benchmarkData.user_total - benchmarkData.region_avg) / benchmarkData.region_avg) * 100 : 0
  const ageGroupComparison = benchmarkData.age_group_avg > 0 ? 
    ((benchmarkData.user_total - benchmarkData.age_group_avg) / benchmarkData.age_group_avg) * 100 : 0

  // チャート用データの準備
  const comparisonData = [
    {
      name: 'あなた',
      amount: benchmarkData.user_total,
      fill: '#6366F1',
    },
    {
      name: '地域平均',
      amount: benchmarkData.region_avg,
      fill: '#10B981',
    },
    {
      name: '年齢層平均',
      amount: benchmarkData.age_group_avg,
      fill: '#F59E0B',
    },
  ].filter(item => item.amount > 0)

  return (
    <Layout>
      <PageHeader
        title="支出比較"
        description={`${monthName}の支出を他の世帯と比較`}
        action={
          <Link href="/dashboard">
            <Button variant="secondary">ダッシュボードに戻る</Button>
          </Link>
        }
      />

      <PageContent>
        {/* サマリーカード */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <UserGroupIcon className="h-6 w-6 text-indigo-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      あなたの支出
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {formatCurrency(benchmarkData.user_total)}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <MapPinIcon className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      地域平均（{userRegion}）
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {formatCurrency(benchmarkData.region_avg)}
                    </dd>
                    {benchmarkData.region_avg > 0 && (
                      <dd className={`text-sm flex items-center ${
                        regionComparison > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {regionComparison > 0 ? (
                          <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                        ) : (
                          <ArrowTrendingDownIcon className="h-4 w-4 mr-1" />
                        )}
                        {Math.abs(regionComparison).toFixed(1)}%
                      </dd>
                    )}
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <ChartBarIcon className="h-6 w-6 text-amber-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      同年齢層平均
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {formatCurrency(benchmarkData.age_group_avg)}
                    </dd>
                    {benchmarkData.age_group_avg > 0 && (
                      <dd className={`text-sm flex items-center ${
                        ageGroupComparison > 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {ageGroupComparison > 0 ? (
                          <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                        ) : (
                          <ArrowTrendingDownIcon className="h-4 w-4 mr-1" />
                        )}
                        {Math.abs(ageGroupComparison).toFixed(1)}%
                      </dd>
                    )}
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 地域ランキング */}
        {regionalRanking && (
          <div className="bg-white overflow-hidden shadow rounded-lg mb-8">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4 flex items-center">
                <TrophyIcon className="h-5 w-5 text-yellow-600 mr-2" />
                地域内ランキング
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-indigo-600">
                    {regionalRanking.rank}位
                  </div>
                  <div className="text-sm text-gray-600">
                    {regionalRanking.total}世帯中
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {regionalRanking.percentile}%
                  </div>
                  <div className="text-sm text-gray-600">
                    上位パーセンタイル
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-semibold text-gray-700">
                    {regionalRanking.percentile > 75 ? '節約上手' :
                     regionalRanking.percentile > 50 ? '標準的' :
                     regionalRanking.percentile > 25 ? '平均的' : '支出多め'}
                  </div>
                  <div className="text-sm text-gray-600">
                    支出レベル
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 比較チャート */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                支出額比較
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData}>
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value) => `¥${(value / 1000).toFixed(0)}K`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar
                      dataKey="amount"
                      fill="#6366F1"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* カテゴリ別比較 */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                カテゴリ別比較（上位5位）
              </h3>
              <div className="space-y-4">
                {benchmarkData.category_breakdown.slice(0, 5).map((category, index) => (
                  <div key={category.category} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-900">
                        {category.category}
                      </span>
                      <span className="text-sm text-gray-600">
                        {formatCurrency(category.user_amount)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div
                          className="h-2 rounded-full bg-indigo-600"
                          style={{
                            width: `${Math.min(
                              100,
                              category.region_avg > 0 
                                ? (category.user_amount / category.region_avg) * 50
                                : 50
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="text-xs text-gray-500 w-12">
                        {category.percentile}%
                      </span>
                    </div>
                    {category.region_avg > 0 && (
                      <div className="text-xs text-gray-500">
                        地域平均: {formatCurrency(category.region_avg)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 注意事項 */}
        <div className="bg-gray-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            ご利用に際して
          </h3>
          <div className="text-sm text-gray-600 space-y-2">
            <p>
              • 比較データは匿名化された統計情報に基づいています
            </p>
            <p>
              • 家庭の事情は異なるため、参考程度にご覧ください
            </p>
            <p>
              • 十分な参加者がいる場合のみ統計を表示しています
            </p>
            <p>
              • データは月次で更新されます
            </p>
          </div>
        </div>

        {/* アクションボタン */}
        <div className="mt-8 flex justify-center space-x-4">
          <Link href="/expense/new">
            <Button>支出を記録</Button>
          </Link>
          <Link href="/privacy">
            <Button variant="outline">プライバシー設定</Button>
          </Link>
        </div>
      </PageContent>
    </Layout>
  )
}