import { requireAuth } from '@/lib/auth-server'
import { createServerClient } from '@/lib/supabase-server'
import type { InvitationCode } from '@/types'
import { AdminClient } from './_components/AdminClient'

async function getInviteCodes(): Promise<InvitationCode[]> {
  try {
    const supabase = await createServerClient()
    const { data: inviteCodes, error } = await supabase
      .from('invitation_codes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('招待コード取得エラー:', error)
      return []
    }

    return inviteCodes || []
  } catch (error) {
    console.error('招待コード取得エラー:', error)
    return []
  }
}

export default async function AdminPage() {
  // Server Componentで認証チェック（自動リダイレクト）
  await requireAuth()

  const initialInviteCodes = await getInviteCodes()

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">管理画面</h1>
          <p className="text-gray-600 mt-2">招待コードの管理を行います</p>
        </div>

        <AdminClient initialInviteCodes={initialInviteCodes} />
      </div>
    </div>
  )
}
