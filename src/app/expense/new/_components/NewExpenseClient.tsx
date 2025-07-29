'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Layout, PageContent, PageHeader } from '@/components/ui/Layout'
import { useAuth } from '@/contexts/AuthContext'
import { ExpenseForm } from './ExpenseForm'

export function NewExpenseClient() {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/invite')
    }
  }, [loading, user, router])

  if (loading) {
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

  return (
    <Layout>
      <PageHeader
        title="新しい支出を記録"
        description="子育てに関する支出を記録してください"
      />
      <PageContent>
        <ExpenseForm
          onSuccess={() => router.push('/dashboard')}
          onCancel={() => router.push('/dashboard')}
        />
      </PageContent>
    </Layout>
  )
}
