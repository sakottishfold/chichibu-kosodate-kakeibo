import { redirectIfAuthenticated } from '@/lib/auth-server'
import { InviteClient } from './_components/InviteClient'

export default async function InvitePage() {
  // 認証済みユーザーをダッシュボードにリダイレクト
  await redirectIfAuthenticated()

  return <InviteClient />
}
