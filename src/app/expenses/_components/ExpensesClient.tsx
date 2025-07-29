'use client'

import { PlusIcon } from '@heroicons/react/24/outline'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Layout, PageContent, PageHeader } from '@/components/ui/Layout'
import { Select } from '@/components/ui/Select'
import { useAuth } from '@/contexts/AuthContext'
import { useExpenses } from '@/hooks/useExpenses'
import { ExpenseList } from './ExpenseList'

export function ExpensesClient() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()

  const [filters, setFilters] = useState({
    category: '',
    startDate: '',
    endDate: '',
  })

  const { expenses, loading, pagination, refetch } = useExpenses({
    category: filters.category || undefined,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
  })

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/invite')
    }
  }, [authLoading, user, router])

  if (authLoading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
        </div>
      </Layout>
    )
  }

  if (!user) {
    return null
  }

  const handleFilterChange = (name: string, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const clearFilters = () => {
    setFilters({
      category: '',
      startDate: '',
      endDate: '',
    })
  }

  return (
    <Layout>
      <PageHeader
        title="支出履歴"
        description="これまでの支出記録を確認できます"
        action={
          <Link href="/expense/new">
            <Button>
              <PlusIcon className="h-5 w-5 mr-2" />
              新しい支出を記録
            </Button>
          </Link>
        }
      />

      <PageContent>
        {/* フィルタ */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">絞り込み</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Select
              label="カテゴリ"
              name="category"
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              options={[
                { value: '', label: '全てのカテゴリ' },
                // TODO: カテゴリ一覧を動的に取得
              ]}
            />

            <Input
              label="開始日"
              name="startDate"
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
            />

            <Input
              label="終了日"
              name="endDate"
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
            />

            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={clearFilters}
                className="w-full"
              >
                フィルタをクリア
              </Button>
            </div>
          </div>
        </div>

        {/* 集計情報 */}
        {pagination && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-gray-900">
                  {pagination.total}
                </div>
                <div className="text-sm text-gray-600">件の記録</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-indigo-600">
                  {expenses
                    .reduce((sum, expense) => sum + expense.amount, 0)
                    .toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">円の支出</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {expenses.length > 0
                    ? Math.round(
                        expenses.reduce(
                          (sum, expense) => sum + expense.amount,
                          0,
                        ) / expenses.length,
                      ).toLocaleString()
                    : 0}
                </div>
                <div className="text-sm text-gray-600">円の平均</div>
              </div>
            </div>
          </div>
        )}

        {/* 支出リスト */}
        <ExpenseList
          expenses={expenses}
          loading={loading}
          emptyMessage="条件に一致する支出記録がありません"
          onExpenseDeleted={refetch}
        />

        {/* TODO: ページネーション */}
        {pagination && pagination.totalPages > 1 && (
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-600">
              {pagination.page} / {pagination.totalPages} ページ
            </p>
          </div>
        )}
      </PageContent>
    </Layout>
  )
}
