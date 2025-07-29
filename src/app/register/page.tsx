import { redirectIfAuthenticated } from '@/lib/auth-server'
import { RegisterClient } from './_components/RegisterClient'

export default async function RegisterPage() {
  // 認証済みユーザーをダッシュボードにリダイレクト
  await redirectIfAuthenticated()

  return <RegisterClient />
}
