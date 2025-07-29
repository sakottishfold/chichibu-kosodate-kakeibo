'use client'

import {
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  CalendarIcon,
  ChartBarIcon,
  CurrencyYenIcon,
  DocumentArrowDownIcon,
} from '@heroicons/react/24/outline'
import Link from 'next/link'
import React, { useState } from 'react'
import {
  Bar,
  BarChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '@/components/ui/Button'
import { Layout, PageContent, PageHeader } from '@/components/ui/Layout'
import { Select } from '@/components/ui/Select'
import type { User } from '@/types'
import { formatCurrency } from '@/utils/currency'

interface MonthlyReport {
  month: string
  monthName: string
  total: number
  count: number
  categories: Array<{
    name: string
    amount: number
    count: number
  }>
  avgChildAge: number
}

interface CategoryReport {
  name: string
  total: number
  count: number
  avgAmount: number
  monthlyData: Array<{
    month: string
    amount: number
  }>
  avgChildAge: number
}

interface YearSummary {
  thisYear: number
  lastYear: number
  thisYearCount: number
  lastYearCount: number
  yearOverYearChange: number
}

interface ReportsPresentationProps {
  user: User
  monthlyReports: MonthlyReport[]
  categoryReports: CategoryReport[]
  yearSummary: YearSummary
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

export function ReportsPresentation({
  user,
  monthlyReports,
  categoryReports,
  yearSummary,
}: ReportsPresentationProps) {
  const [selectedPeriod, setSelectedPeriod] = useState('12')
  const [selectedCategory, setSelectedCategory] = useState('')

  const isPositiveChange = yearSummary.yearOverYearChange >= 0
  const changeIcon = isPositiveChange ? ArrowTrendingUpIcon : ArrowTrendingDownIcon
  const changeColor = isPositiveChange ? 'text-red-600' : 'text-green-600'

  // 期間フィルタリング
  const filteredMonthlyReports = monthlyReports.slice(0, Number.parseInt(selectedPeriod))

  // カテゴリフィルタリング
  const filteredCategoryData = selectedCategory
    ? categoryReports.find(cat => cat.name === selectedCategory)?.monthlyData || []
    : []

  // CSV出力用データの準備
  const generateCSVData = () => {
    const headers = ['年月', '合計金額', '件数', '平均金額']
    const rows = monthlyReports.map(report => [
      report.monthName,
      report.total.toString(),
      report.count.toString(),
      Math.round(report.total / report.count).toString()
    ])
    
    return [headers, ...rows].map(row => row.join(',')).join('\n')
  }

  const downloadCSV = () => {
    const csvData = generateCSVData()
    const blob = new Blob(['\uFEFF' + csvData], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `支出レポート_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <Layout>
      <PageHeader
        title="レポート"
        description="月別・カテゴリ別の詳細な支出分析"
        action={
          <div className="flex space-x-3">
            <Button variant="outline" onClick={downloadCSV}>
              <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
              CSV出力
            </Button>
            <Link href="/dashboard">
              <Button variant="secondary">ダッシュボードに戻る</Button>
            </Link>
          </div>
        }
      />

      <PageContent>
        {/* 年間サマリー */}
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
                      今年の支出
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {formatCurrency(yearSummary.thisYear)}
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
                      今年の記録数
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {yearSummary.thisYearCount}件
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
                      昨年の支出
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {formatCurrency(yearSummary.lastYear)}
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
                      前年比
                    </dt>
                    <dd className={`text-lg font-medium ${changeColor}`}>
                      {yearSummary.yearOverYearChange > 0 ? '+' : ''}
                      {yearSummary.yearOverYearChange.toFixed(1)}%
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* フィルタコントロール */}
        <div className="bg-white overflow-hidden shadow rounded-lg mb-8">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
              表示期間とカテゴリの選択
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="表示期間"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                options={[
                  { value: '6', label: '過去6ヶ月' },
                  { value: '12', label: '過去12ヶ月' },
                  { value: '24', label: '過去24ヶ月' },
                ]}
              />
              <Select
                label="カテゴリ詳細表示"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                options={[
                  { value: '', label: '選択してください' },
                  ...categoryReports.map(cat => ({
                    value: cat.name,
                    label: `${cat.name} (${formatCurrency(cat.total)})`
                  }))
                ]}
              />
            </div>
          </div>
        </div>

        {/* チャートエリア */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* 月別支出推移 */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                月別支出推移（過去{selectedPeriod}ヶ月）
              </h3>
              {filteredMonthlyReports.length === 0 ? (
                <div className="text-center py-8">
                  <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500">
                    データがありません
                  </p>
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={filteredMonthlyReports.reverse()}>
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
                        tickFormatter={(value) => `¥${(value / 1000).toFixed(0)}K`}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar
                        dataKey="total"
                        fill="#6366F1"
                        name="支出額"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* カテゴリ別月次推移 */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                カテゴリ別月次推移
                {selectedCategory && ` - ${selectedCategory}`}
              </h3>
              {!selectedCategory ? (
                <div className="text-center py-8">
                  <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500">
                    カテゴリを選択してください
                  </p>
                </div>
              ) : filteredCategoryData.length === 0 ? (
                <div className="text-center py-8">
                  <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500">
                    データがありません
                  </p>
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={filteredCategoryData}>
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(value) => {
                          const date = new Date(value + '-01')
                          return date.toLocaleDateString('ja-JP', { month: 'short' })
                        }}
                      />
                      <YAxis
                        tick={{ fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(value) => `¥${(value / 1000).toFixed(0)}K`}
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
        </div>

        {/* 詳細テーブル */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 月別詳細 */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                月別詳細
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        年月
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        金額
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        件数
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredMonthlyReports.slice(0, 10).map((report) => (
                      <tr key={report.month}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {report.monthName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatCurrency(report.total)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {report.count}件
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* カテゴリ別詳細 */}
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                カテゴリ別詳細（今年）
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        カテゴリ
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        合計
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        平均
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {categoryReports.slice(0, 10).map((category) => (
                      <tr key={category.name}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {category.name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatCurrency(category.total)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatCurrency(category.avgAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </PageContent>
    </Layout>
  )
}