'use client'

import { useRouter } from 'next/navigation'
import { Layout, PageContent, PageHeader } from '@/components/ui/Layout'
import type { ExpenseRecord } from '@/types'
import { EditExpenseForm } from './EditExpenseForm'

interface EditExpenseClientProps {
  expense: ExpenseRecord
}

export function EditExpenseClient({ expense }: EditExpenseClientProps) {
  const router = useRouter()

  return (
    <Layout>
      <PageHeader title="支出を編集" description="支出情報を編集してください" />
      <PageContent>
        <EditExpenseForm
          expense={expense}
          onSuccess={() => router.push('/expenses')}
          onCancel={() => router.push('/expenses')}
        />
      </PageContent>
    </Layout>
  )
}
