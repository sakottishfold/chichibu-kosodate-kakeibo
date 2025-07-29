'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { loginAction } from '@/actions/auth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export function LoginClient() {
  const [state, formAction, pending] = useActionState(loginAction, null)

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">ログイン</h1>
          <p className="text-gray-600">
            秩父子育て家計簿にログインしてください
          </p>
        </div>

        <form action={formAction} className="space-y-6">
          <Input
            label="メールアドレス"
            name="email"
            type="email"
            placeholder="例: user@example.com"
            required
            disabled={pending}
            errors={state?.fieldErrors?.email}
          />

          <Input
            label="パスワード"
            name="password"
            type="password"
            placeholder="パスワードを入力"
            required
            disabled={pending}
            errors={state?.fieldErrors?.password}
          />

          {state?.error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-sm text-red-600">{state.error}</p>
            </div>
          )}

          <Button
            type="submit"
            loading={pending}
            disabled={pending}
            className="w-full"
          >
            {pending ? 'ログイン中...' : 'ログイン'}
          </Button>
        </form>

        <div className="mt-6 text-center space-y-4">
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">または</span>
            </div>
          </div>

          <Link
            href="/invite"
            className="text-sm text-indigo-600 hover:text-indigo-500"
          >
            招待コードでユーザー登録
          </Link>
        </div>
      </div>
    </div>
  )
}
