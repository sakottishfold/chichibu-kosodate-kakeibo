'use client'

import {
  CalendarIcon,
  ChartBarIcon,
  MapPinIcon,
  PlusIcon,
} from '@heroicons/react/24/outline'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { Layout, PageContent } from '@/components/ui/Layout'
import type { ExpenseRecord, User } from '@/types'
import { AREAS } from '@/types'
import { formatCurrency } from '@/utils/currency'
import { formatChildAge } from '@/utils/date'

interface DashboardPresentationProps {
  user: User
  recentExpenses: ExpenseRecord[]
  monthlyTotal: number
  categoryStats: { category: string; amount: number }[]
}

export function DashboardPresentation({
  user,
  recentExpenses,
  monthlyTotal,
  categoryStats,
}: DashboardPresentationProps) {
  const getAreaName = (areaValue: string) => {
    const area = AREAS.find((a) => a.value === areaValue)
    return area?.label || areaValue
  }

  return (
    <Layout>
      <PageContent>
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                ダッシュボード
              </h1>
              <p className="text-gray-600 mt-1">
                ようこそ、{user.display_name}さん
              </p>
            </div>
            <Link href="/expense/new">
              <Button>
                <PlusIcon className="h-5 w-5 mr-2" />
                支出を記録
              </Button>
            </Link>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg mb-8">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              プロフィール情報
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                      {getAreaName(user.area)}
                    </p>
                  </div>
                </div>
              )}
              <div className="flex items-center">
                <ChartBarIcon className="h-5 w-5 text-gray-400 mr-2" />
                <div>
                  <p className="text-sm text-gray-500">今月の支出</p>
                  <p className="text-lg font-semibold">
                    {formatCurrency(monthlyTotal)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                最近の支出
              </h3>
              {recentExpenses.length === 0 ? (
                <div className="text-center py-8">
                  <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">
                    支出記録がありません
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    最初の支出を記録してみましょう
                  </p>
                  <div className="mt-6">
                    <Link href="/expense/new">
                      <Button variant="secondary">
                        <PlusIcon className="h-5 w-5 mr-2" />
                        支出を記録
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentExpenses.map((expense) => (
                    <div
                      key={expense.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold bg-indigo-600">
                          💰
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {expense.title}
                          </p>
                          <p className="text-xs text-gray-500">
                            {expense.expense_categories?.name || 'その他'} •{' '}
                            {expense.expense_date
                              ? new Date(
                                  expense.expense_date,
                                ).toLocaleDateString('ja-JP', {
                                  month: 'short',
                                  day: 'numeric',
                                })
                              : '日付未設定'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-gray-900">
                          {formatCurrency(expense.amount)}
                        </p>
                        {expense.location && (
                          <p className="text-xs text-gray-500">
                            {expense.location}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-gray-200">
                    <Link href="/expenses">
                      <Button variant="secondary" className="w-full">
                        すべての支出を見る
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                カテゴリ別支出（今月）
              </h3>
              {categoryStats.length === 0 ? (
                <div className="text-center py-8">
                  <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">
                    データがありません
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    支出を記録するとグラフが表示されます
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {categoryStats.map((stat, index) => {
                    const percentage =
                      monthlyTotal > 0 ? (stat.amount / monthlyTotal) * 100 : 0
                    // 色をハッシュ値で生成
                    const colors = [
                      '#6366F1',
                      '#8B5CF6',
                      '#EC4899',
                      '#EF4444',
                      '#F59E0B',
                      '#10B981',
                      '#06B6D4',
                    ]
                    const color = colors[index % colors.length]
                    return (
                      <div key={stat.category} className="flex items-center">
                        <div className="flex items-center flex-1 min-w-0">
                          <div
                            className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs mr-3"
                            style={{ backgroundColor: color }}
                          >
                            💰
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {stat.category}
                            </p>
                            <div className="mt-1">
                              <div className="bg-gray-200 rounded-full h-2">
                                <div
                                  className="h-2 rounded-full"
                                  style={{
                                    backgroundColor: color,
                                    width: `${Math.max(percentage, 5)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="ml-4 text-right">
                          <p className="text-sm font-semibold text-gray-900">
                            {formatCurrency(stat.amount)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {percentage.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <PlusIcon className="h-6 w-6 text-indigo-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      支出を記録
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      新しい支出を追加
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <Link href="/benchmark" className="block">
            <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow cursor-pointer">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <ChartBarIcon className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        比較
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        他の世帯と比較
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </Link>

          <Link href="/reports" className="block">
            <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow cursor-pointer">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <CalendarIcon className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        レポート
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        詳細分析を見る
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </Link>

          <Link href="/profile" className="block">
            <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow cursor-pointer">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <MapPinIcon className="h-6 w-6 text-purple-600" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        設定
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        プロフィール設定
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </Link>

          <Link href="/stats" className="block">
            <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow cursor-pointer">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <ChartBarIcon className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        統計
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        詳細な分析
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </Link>
        </div>
      </PageContent>
    </Layout>
  )
}
