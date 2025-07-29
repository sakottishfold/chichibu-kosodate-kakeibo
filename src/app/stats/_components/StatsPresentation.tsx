'use client'

import {
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  CalendarIcon,
  ChartBarIcon,
  CurrencyYenIcon,
} from '@heroicons/react/24/outline'
import Link from 'next/link'
import React from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '@/components/ui/Button'
import { Layout, PageContent } from '@/components/ui/Layout'
import type { User } from '@/types'
import { formatCurrency } from '@/utils/currency'

interface StatsData {
  monthlyExpenses: Array<{
    month: string
    monthName: string
    total: number
    count: number
  }>
  categoryExpenses: Array<{
    category: string
    amount: number
    count: number
  }>
  weeklyTrend: Array<{
    week: string
    weekStart: string
    amount: number
    count: number
  }>
  summary: {
    thisMonth: number
    lastMonth: number
    yearTotal: number
    thisMonthCount: number
    changeFromLastMonth: number
  }
}

interface StatsPresentationProps {
  user: User
}

const COLORS = [
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#EF4444',
  '#F59E0B',
  '#10B981',
  '#06B6D4',
  '#84CC16',
]

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 border border-gray-300 rounded-lg shadow-lg">
        <p className="text-sm font-medium text-gray-900">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}: {formatCurrency(entry.value)}
          </p>
        ))}
      </div>
    )
  }
  return null
}

export function StatsPresentation({
  user,
  monthlyExpenses,
  categoryExpenses,
  weeklyTrend,
  summary,
}: StatsPresentationProps & StatsData) {
  const isPositiveChange = summary.changeFromLastMonth >= 0
  const changeIcon = isPositiveChange
    ? ArrowTrendingUpIcon
    : ArrowTrendingDownIcon
  const changeColor = isPositiveChange ? 'text-red-600' : 'text-green-600'

  // パイチャート用のデータ準備
  const pieData = categoryExpenses.map((item, index) => ({
    ...item,
    fill: COLORS[index % COLORS.length],
  }))

  return (
    <Layout>
      <PageContent>
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">支出統計</h1>
              <p className="text-gray-600 mt-1">
                あなたの支出パターンを詳しく分析
              </p>
            </div>
            <Link href="/dashboard">
              <Button variant="secondary">ダッシュボードに戻る</Button>
            </Link>
          </div>
        </div>

        {/* サマリーカード */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CurrencyYenIcon className="h-6 w-6 text-indigo-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      今月の支出
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {formatCurrency(summary.thisMonth)}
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
                  <CalendarIcon className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      今月の記録数
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {summary.thisMonthCount}件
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
                  <ChartBarIcon className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      年間総支出
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {formatCurrency(summary.yearTotal)}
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
                  {React.createElement(changeIcon, {
                    className: `h-6 w-6 ${changeColor}`,
                  })}
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      先月からの変化
                    </dt>
                    <dd className={`text-lg font-medium ${changeColor}`}>
                      {summary.changeFromLastMonth > 0 ? '+' : ''}
                      {summary.changeFromLastMonth.toFixed(1)}%
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* チャートエリア */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* 月別支出トレンド */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                月別支出トレンド（今年）
              </h3>
              {monthlyExpenses.length === 0 ? (
                <div className="text-center py-8">
                  <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500">
                    データがありません
                  </p>
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyExpenses}>
                      <XAxis
                        dataKey="monthName"
                        tick={{ fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(value) =>
                          `¥${(value / 1000).toFixed(0)}K`
                        }
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="total"
                        stroke="#6366F1"
                        fill="#6366F1"
                        fillOpacity={0.1}
                        strokeWidth={2}
                        name="支出額"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* カテゴリ別支出（今月） */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                カテゴリ別支出（今月）
              </h3>
              {categoryExpenses.length === 0 ? (
                <div className="text-center py-8">
                  <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500">
                    データがありません
                  </p>
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="amount"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => [
                          formatCurrency(value),
                          '支出額',
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 週別トレンドと詳細データ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 週別トレンド */}
          <div className="lg:col-span-2 bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                週別支出トレンド（過去1ヶ月）
              </h3>
              {weeklyTrend.length === 0 ? (
                <div className="text-center py-8">
                  <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500">
                    データがありません
                  </p>
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weeklyTrend}>
                      <XAxis
                        dataKey="week"
                        tick={{ fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(value) =>
                          `¥${(value / 1000).toFixed(0)}K`
                        }
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Line
                        type="monotone"
                        dataKey="amount"
                        stroke="#10B981"
                        strokeWidth={3}
                        dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                        name="支出額"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* カテゴリ詳細リスト */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                カテゴリ詳細（今月）
              </h3>
              {categoryExpenses.length === 0 ? (
                <div className="text-center py-8">
                  <ChartBarIcon className="mx-auto h-8 w-8 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500">
                    データがありません
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {categoryExpenses.slice(0, 6).map((category, index) => (
                    <div
                      key={category.category}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center">
                        <div
                          className="w-4 h-4 rounded-full mr-3"
                          style={{
                            backgroundColor: COLORS[index % COLORS.length],
                          }}
                        />
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {category.category}
                          </p>
                          <p className="text-xs text-gray-500">
                            {category.count}件
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-gray-900">
                          {formatCurrency(category.amount)}
                        </p>
                      </div>
                    </div>
                  ))}
                  {categoryExpenses.length > 6 && (
                    <div className="pt-3 border-t border-gray-200">
                      <p className="text-sm text-gray-500 text-center">
                        他 {categoryExpenses.length - 6} カテゴリ
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* アクションボタン */}
        <div className="mt-8 flex justify-center space-x-4">
          <Link href="/expense/new">
            <Button>支出を記録</Button>
          </Link>
          <Link href="/expenses">
            <Button variant="secondary">支出履歴を見る</Button>
          </Link>
        </div>
      </PageContent>
    </Layout>
  )
}
