'use client'

import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import Link from 'next/link'
import { useActionState, useState } from 'react'
import { deleteExpenseAction } from '@/actions/expenses'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import type { ExpenseRecord } from '@/types'
import { formatCurrency } from '@/utils/currency'
import { formatDate, formatDateJa } from '@/utils/date'

interface ExpenseListProps {
  expenses: ExpenseRecord[]
  loading?: boolean
  emptyMessage?: string
  onExpenseDeleted?: () => void
}

export function ExpenseList({
  expenses,
  loading = false,
  emptyMessage = '支出記録がありません',
  onExpenseDeleted,
}: ExpenseListProps) {
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [deleteState, deleteFormAction, deletePending] = useActionState(
    deleteExpenseAction,
    null,
  )
  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={`skeleton-${i}`} className="animate-pulse">
            <CardContent className="p-4">
              <div className="flex justify-between items-start">
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                  <div className="h-3 bg-gray-200 rounded w-1/3" />
                </div>
                <div className="h-6 bg-gray-200 rounded w-20" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (expenses.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 text-lg">{emptyMessage}</div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {expenses.map((expense) => (
        <Card key={expense.id} className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <h3 className="font-semibold text-gray-900">
                    {expense.title}
                  </h3>
                  {expense.category && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                      {expense.category.name}
                    </span>
                  )}
                </div>

                <div className="space-y-1 text-sm text-gray-600">
                  <div className="flex items-center space-x-4">
                    <span>
                      📅{' '}
                      {expense.expense_date
                        ? formatDateJa(expense.expense_date)
                        : '日付不明'}
                    </span>
                    {expense.location && <span>📍 {expense.location}</span>}
                  </div>

                  {expense.child_age_months !== null && (
                    <div className="text-xs text-gray-500">
                      子供の月齢: {expense.child_age_months}ヶ月
                    </div>
                  )}

                  {expense.description && (
                    <div className="text-sm text-gray-700 mt-2">
                      {expense.description}
                    </div>
                  )}
                </div>
              </div>

              <div className="text-right ml-4 space-y-2">
                <div className="text-lg font-bold text-indigo-600">
                  {formatCurrency(expense.amount)}
                </div>
                <div className="text-xs text-gray-500">
                  {formatDate(expense.created_at, 'M/d H:mm')}
                </div>

                {/* 編集・削除ボタン */}
                <div className="flex gap-1">
                  <Link href={`/expense/${expense.id}`}>
                    <Button variant="secondary" size="sm">
                      <PencilIcon className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setDeleteConfirmId(expense.id)}
                    disabled={deletePending}
                  >
                    <TrashIcon className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* 削除確認ダイアログ */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              支出を削除
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              この支出を削除してもよろしいですか？この操作は取り消せません。
            </p>
            <div className="flex gap-3">
              <Button
                variant="destructive"
                onClick={() => {
                  const formData = new FormData()
                  formData.append('id', deleteConfirmId)
                  deleteFormAction(formData)
                  setDeleteConfirmId(null)
                  if (onExpenseDeleted) {
                    onExpenseDeleted()
                  }
                }}
                disabled={deletePending}
                className="flex-1"
              >
                {deletePending ? '削除中...' : '削除する'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => setDeleteConfirmId(null)}
                disabled={deletePending}
                className="flex-1"
              >
                キャンセル
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
