'use client'

import { useRouter } from 'next/navigation'
import { useActionState, useEffect, useRef, useState } from 'react'
import { createExpenseAction } from '@/actions/expenses'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useAuth } from '@/contexts/AuthContext'
import type { ExpenseCategory } from '@/types'

interface ExpenseFormProps {
  onSuccess?: () => void
  onCancel?: () => void
}

export function ExpenseForm({ onSuccess, onCancel }: ExpenseFormProps) {
  const { user } = useAuth()
  const router = useRouter()
  const [state, formAction, pending] = useActionState(createExpenseAction, null)
  const formRef = useRef<HTMLFormElement>(null)

  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [isLoadingCategories, setIsLoadingCategories] = useState(true)

  // カテゴリを取得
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

  // 認証チェック
  useEffect(() => {
    if (!user) {
      router.push('/invite')
    }
  }, [user, router])

  // 成功時の処理
  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset()
      if (onSuccess) {
        onSuccess()
      }
    }
  }, [state?.success, onSuccess])

  // カテゴリ選択肢を平坦化
  const flattenCategories = (
    categories: ExpenseCategory[],
  ): { value: string; label: string }[] => {
    const result: { value: string; label: string }[] = []

    categories.forEach((category) => {
      result.push({ value: category.id, label: category.name })
      if (category.children) {
        category.children.forEach((child) => {
          result.push({ value: child.id, label: `　├ ${child.name}` })
        })
      }
    })

    return result
  }

  const categoryOptions = flattenCategories(categories)

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>支出を記録</CardTitle>
      </CardHeader>
      <CardContent>
        <form ref={formRef} action={formAction} className="space-y-6">
          {/* カテゴリ選択 */}
          <Select
            label="カテゴリ"
            name="category_id"
            options={categoryOptions}
            placeholder="カテゴリを選択してください"
            required
            disabled={isLoadingCategories || pending}
            error={state?.fieldErrors?.category_id?.[0]}
          />
          {state?.fieldErrors?.category_id &&
            state.fieldErrors.category_id.length > 1 && (
              <div className="mt-1">
                {state.fieldErrors.category_id.slice(1).map((error) => (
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
            placeholder="0"
            required
            disabled={pending}
            errors={state?.fieldErrors?.amount}
            helperText="半角数字で入力してください"
          />

          {/* タイトル */}
          <Input
            label="タイトル"
            name="title"
            placeholder="例: 離乳食用品、おむつ など"
            required
            disabled={pending}
            errors={state?.fieldErrors?.title}
          />

          {/* 支出日 */}
          <Input
            label="支出日"
            name="expense_date"
            type="date"
            required
            disabled={pending}
            errors={state?.fieldErrors?.expense_date}
          />

          {/* 場所 */}
          <Input
            label="場所"
            name="location"
            placeholder="例: スーパー、ドラッグストア など"
            disabled={pending}
            errors={state?.fieldErrors?.location}
          />

          {/* メモ */}
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              メモ
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="詳細なメモがあれば記入してください"
              disabled={pending}
            />
            {state?.fieldErrors?.description && (
              <div className="mt-1">
                {state.fieldErrors.description.map((error) => (
                  <p key={error} className="text-sm text-red-600">
                    {error}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* エラーメッセージ */}
          {state?.error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-sm text-red-600">{state.error}</p>
            </div>
          )}

          {/* アクションボタン */}
          <div className="flex space-x-3">
            <Button
              type="submit"
              loading={pending}
              disabled={isLoadingCategories}
              className="flex-1"
            >
              {pending ? '記録中...' : '記録する'}
            </Button>
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={pending}
              >
                キャンセル
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
