'use client'

import { useRouter } from 'next/navigation'
import { useActionState, useEffect, useState } from 'react'
import { registerAction } from '@/actions/auth'

export function RegisterClient() {
  const [state, formAction, pending] = useActionState(registerAction, null)
  const [formData, setFormData] = useState({
    displayName: '',
    childBirthYearMonth: '',
    area: '',
    email: '',
    password: '',
  })
  const [inviteCode, setInviteCode] = useState('')
  const router = useRouter()

  useEffect(() => {
    const verifiedCode = sessionStorage.getItem('verified_invite_code')
    if (!verifiedCode) {
      router.push('/invite')
      return
    }
    setInviteCode(verifiedCode)
  }, [router])

  const _handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleFormAction = (formData: FormData) => {
    // 招待コードを追加
    formData.append('inviteCode', inviteCode)
    return formAction(formData)
  }

  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 10 }, (_, i) => currentYear - i)
  const months = Array.from({ length: 12 }, (_, i) => i + 1)

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            ユーザー登録
          </h1>
          <p className="text-gray-600">アカウント情報を入力してください</p>
        </div>

        <form action={handleFormAction} className="space-y-6">
          <div>
            <label
              htmlFor="displayName"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              表示名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="displayName"
              name="displayName"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="例: 山田太郎"
              required
              disabled={pending}
            />
          </div>

          <div>
            <label
              htmlFor="childBirthYearMonth"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              お子様の生年月 <span className="text-red-500">*</span>
            </label>
            <div className="flex space-x-2">
              <select
                name="childBirthYear"
                value={formData.childBirthYearMonth.split('-')[0] || ''}
                onChange={(e) => {
                  const year = e.target.value
                  const month = formData.childBirthYearMonth.split('-')[1] || ''
                  const newValue = month ? `${year}-${month}` : year
                  setFormData((prev) => ({
                    ...prev,
                    childBirthYearMonth: newValue,
                  }))
                }}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                required
                disabled={pending}
              >
                <option value="">年</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}年
                  </option>
                ))}
              </select>
              <select
                name="childBirthMonth"
                value={formData.childBirthYearMonth.split('-')[1] || ''}
                onChange={(e) => {
                  const month = e.target.value
                  const year = formData.childBirthYearMonth.split('-')[0] || ''
                  const newValue = year && month ? `${year}-${month}` : ''
                  setFormData((prev) => ({
                    ...prev,
                    childBirthYearMonth: newValue,
                  }))
                }}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                required
                disabled={pending}
              >
                <option value="">月</option>
                {months.map((month) => (
                  <option key={month} value={month.toString().padStart(2, '0')}>
                    {month}月
                  </option>
                ))}
              </select>
            </div>
            <input
              type="hidden"
              name="childBirthYearMonth"
              value={formData.childBirthYearMonth}
            />
          </div>

          <div>
            <label
              htmlFor="area"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              お住まいの地域
            </label>
            <select
              id="area"
              name="area"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              disabled={pending}
            >
              <option value="">選択してください</option>
              <option value="chichibu-city">秩父市</option>
              <option value="yokoze-town">横瀬町</option>
              <option value="minano-town">皆野町</option>
              <option value="nagatoro-town">長瀞町</option>
              <option value="ogano-town">小鹿野町</option>
              <option value="other">その他</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              メールアドレス <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              id="email"
              name="email"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="例: user@example.com"
              required
              disabled={pending}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              パスワード <span className="text-red-500">*</span>
            </label>
            <input
              type="password"
              id="password"
              name="password"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="8文字以上のパスワード"
              required
              disabled={pending}
              minLength={8}
            />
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
            {pending ? '登録中...' : '登録する'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => router.push('/invite')}
            className="text-sm text-indigo-600 hover:text-indigo-500"
          >
            招待コード入力に戻る
          </button>
        </div>
      </div>
    </div>
  )
}
