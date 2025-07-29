'use client'

import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import type { ExpenseRecord, PaginatedResponse } from '@/types'

interface UseExpensesOptions {
  page?: number
  limit?: number
  category?: string
  startDate?: string
  endDate?: string
}

interface UseExpensesReturn {
  expenses: ExpenseRecord[]
  loading: boolean
  error: string | null
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  } | null
  refetch: () => Promise<void>
}

export function useExpenses(
  options: UseExpensesOptions = {},
): UseExpensesReturn {
  const { user } = useAuth()
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState<{
    page: number
    limit: number
    total: number
    totalPages: number
  } | null>(null)

  const { page = 1, limit = 20, category, startDate, endDate } = options

  const fetchExpenses = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)

      const searchParams = new URLSearchParams({
        user_id: user.id,
        page: page.toString(),
        limit: limit.toString(),
      })

      if (category) {
        searchParams.append('category', category)
      }

      if (startDate) {
        searchParams.append('start_date', startDate)
      }

      if (endDate) {
        searchParams.append('end_date', endDate)
      }

      const response = await fetch(`/api/expenses?${searchParams}`)
      const result: PaginatedResponse<ExpenseRecord> = await response.json()

      if (response.ok) {
        setExpenses(result.data || [])
        setPagination(result.pagination)
      } else {
        setError(result.error || '支出データの取得に失敗しました')
      }
    } catch (_err) {
      setError('ネットワークエラーが発生しました')
    } finally {
      setLoading(false)
    }
  }, [user, page, limit, category, startDate, endDate])

  useEffect(() => {
    fetchExpenses()
  }, [fetchExpenses])

  return {
    expenses,
    loading,
    error,
    pagination,
    refetch: fetchExpenses,
  }
}
