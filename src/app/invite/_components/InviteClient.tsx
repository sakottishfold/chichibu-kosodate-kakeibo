'use client'

import { useRouter } from 'next/navigation'
import { useActionState, useEffect } from 'react'
import { verifyInviteAction } from '@/actions/auth'

export function InviteClient() {
  const [state, formAction, pending] = useActionState(verifyInviteAction, null)
  const router = useRouter()

  useEffect(() => {
    if (state?.success && state?.code) {
      sessionStorage.setItem('verified_invite_code', state.code)
      router.push('/register')
    }
  }, [state, router])

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            秩父子育て家計簿
          </h1>
          <p className="text-gray-600">招待コードを入力してください</p>
        </div>

        <form action={formAction} className="space-y-6">
          <div>
            <label
              htmlFor="code"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              招待コード
            </label>
            <input
              type="text"
              id="code"
              name="code"
              className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 ${
                state?.fieldErrors?.code
                  ? 'border-red-300 text-red-900 placeholder-red-300 focus:ring-red-500 focus:border-red-500'
                  : 'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500'
              }`}
              placeholder="招待コードを入力"
              required
              disabled={pending}
            />
            {state?.fieldErrors?.code && (
              <div className="mt-1">
                {state.fieldErrors.code.map((error) => (
                  <p key={error} className="text-sm text-red-600">
                    {error}
                  </p>
                ))}
              </div>
            )}
          </div>

          {state?.error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-sm text-red-600">{state.error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {pending ? '確認中...' : '確認'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
            招待コードをお持ちでない方は、管理者にお問い合わせください。
          </p>
        </div>
      </div>
    </div>
  )
}
