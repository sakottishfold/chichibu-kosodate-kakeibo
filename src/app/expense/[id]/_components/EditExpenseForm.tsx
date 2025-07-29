'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { deleteExpenseAction, updateExpenseAction } from '@/actions/expenses'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import type { ExpenseCategory, ExpenseRecord } from '@/types'

interface EditExpenseFormProps {
  expense: ExpenseRecord
  onSuccess?: () => void
  onCancel?: () => void
}

export function EditExpenseForm({
  expense,
  onSuccess,
  onCancel,
}: EditExpenseFormProps) {
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [isLoadingCategories, setIsLoadingCategories] = useState(true)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  // 更新アクション
  const [updateState, updateFormAction, updatePending] = useActionState(
    updateExpenseAction,
    null,
  )

  // 削除アクション
  const [deleteState, deleteFormAction, deletePending] = useActionState(
    deleteExpenseAction,
    null,
  )

  // カテゴリ取得
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch('/api/categories')
        const result = await response.json()

        if (response.ok) {
          setCategories(result.data || [])
        } else {
          console.error('カテゴリ取得エラー:', result.error)
        }
      } catch (error) {
        console.error('カテゴリ取得エラー:', error)
      } finally {
        setIsLoadingCategories(false)
      }
    }

    fetchCategories()
  }, [])

  // 更新成功時の処理
  useEffect(() => {
    if (updateState?.success) {
      if (onSuccess) {
        onSuccess()
      }
    }
  }, [updateState?.success, onSuccess])

  // 削除成功時の処理
  useEffect(() => {
    if (deleteState?.success) {
      if (onSuccess) {
        onSuccess()
      }
    }
  }, [deleteState?.success, onSuccess])

  // カテゴリ選択肢を平坦化
  const flattenCategories = (
    categories: ExpenseCategory[],
  ): { value: string; label: string }[] => {
    const result: { value: string; label: string }[] = []

    const addCategory = (category: ExpenseCategory, prefix = '') => {
      result.push({
        value: category.id,
        label: prefix + category.name,
      })

      if (category.children) {
        category.children.forEach((child) =>
          addCategory(child, prefix + category.name + ' > '),
        )
      }
    }

    categories.forEach((category) => addCategory(category))
    return result
  }

  const categoryOptions = flattenCategories(categories)

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true)
  }

  const handleDeleteConfirm = () => {
    const deleteForm = new FormData()
    deleteForm.append('id', expense.id)
    deleteFormAction(deleteForm)
  }

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>支出を編集</CardTitle>
        </CardHeader>
        <CardContent>
          <form ref={formRef} action={updateFormAction} className="space-y-6">
            {/* 隠しフィールド：支出ID */}
            <input type="hidden" name="id" value={expense.id} />

            {/* カテゴリ選択 */}
            <Select
              label="カテゴリ"
              name="category_id"
              options={categoryOptions}
              placeholder="カテゴリを選択してください"
              required
              disabled={isLoadingCategories || updatePending}
              error={updateState?.fieldErrors?.category_id?.[0]}
              defaultValue={expense.category_id}
            />
            {updateState?.fieldErrors?.category_id &&
              updateState.fieldErrors.category_id.length > 1 && (
                <div className="mt-1">
                  {updateState.fieldErrors.category_id.slice(1).map((error) => (
                    <p key={error} className="text-sm text-red-600">
                      {error}
                    </p>
                  ))}
                </div>
              )}

            {/* 金額 */}
            <Input
              label="金額"
              name="amount"
              type="number"
              min="0"
              step="1"
              placeholder="1000"
              required
              disabled={updatePending}
              error={updateState?.fieldErrors?.amount?.[0]}
              defaultValue={expense.amount?.toString()}
            />

            {/* タイトル */}
            <Input
              label="タイトル"
              name="title"
              type="text"
              placeholder="例：オムツ購入"
              required
              disabled={updatePending}
              error={updateState?.fieldErrors?.title?.[0]}
              defaultValue={expense.title || ''}
            />

            {/* 日付 */}
            <Input
              label="支出日"
              name="expense_date"
              type="date"
              required
              disabled={updatePending}
              error={updateState?.fieldErrors?.expense_date?.[0]}
              defaultValue={expense.expense_date || ''}
            />

            {/* 場所 */}
            <Input
              label="場所（任意）"
              name="location"
              type="text"
              placeholder="例：西友、Amazon"
              disabled={updatePending}
              error={updateState?.fieldErrors?.location?.[0]}
              defaultValue={expense.location || ''}
            />

            {/* 説明 */}
            <Input
              label="説明（任意）"
              name="description"
              type="text"
              placeholder="例：新生児用Sサイズ"
              disabled={updatePending}
              error={updateState?.fieldErrors?.description?.[0]}
              defaultValue={expense.description || ''}
            />

            {/* エラーメッセージ */}
            {(updateState?.error || deleteState?.error) && (
              <div className="bg-red-50 border border-red-200 rounded-md p-3">
                <p className="text-sm text-red-600">
                  {updateState?.error || deleteState?.error}
                </p>
              </div>
            )}

            {/* アクションボタン */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                type="submit"
                disabled={updatePending || deletePending}
                className="flex-1"
              >
                {updatePending ? '更新中...' : '更新する'}
              </Button>

              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteClick}
                disabled={updatePending || deletePending}
                className="flex-1"
              >
                {deletePending ? '削除中...' : '削除する'}
              </Button>

              {onCancel && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onCancel}
                  disabled={updatePending || deletePending}
                  className="flex-1"
                >
                  キャンセル
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 削除確認ダイアログ */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              支出を削除
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              「{expense.title}
              」を削除してもよろしいですか？この操作は取り消せません。
            </p>
            <div className="flex gap-3">
              <Button
                variant="destructive"
                onClick={handleDeleteConfirm}
                disabled={deletePending}
                className="flex-1"
              >
                {deletePending ? '削除中...' : '削除する'}
              </Button>
              <Button
                variant="secondary"
                onClick={handleDeleteCancel}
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
