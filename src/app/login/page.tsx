import { redirectIfAuthenticated } from '@/lib/auth-server'
import { LoginClient } from './_components/LoginClient'

export default async function LoginPage() {
  // 認証済みユーザーをダッシュボードにリダイレクト
  await redirectIfAuthenticated()

  return <LoginClient />
}
