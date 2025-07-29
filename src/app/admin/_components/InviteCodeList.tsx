'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import type { InvitationCode } from '@/types'
import { formatDate } from '@/utils/date'

interface InviteCodeListProps {
  initialCodes: InvitationCode[]
  shouldRefresh: boolean
  onRefreshComplete: () => void
}

export function InviteCodeList({
  initialCodes,
  shouldRefresh,
  onRefreshComplete,
}: InviteCodeListProps) {
  const [inviteCodes, setInviteCodes] = useState<InvitationCode[]>(initialCodes)
  const [loading, setLoading] = useState(false)

  const fetchInviteCodes = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/admin/invite-codes')
      const result = await response.json()

      if (response.ok) {
        setInviteCodes(result.data || [])
      } else {
        console.error('招待コード取得エラー:', result.error)
      }
    } catch (error) {
      console.error('招待コード取得エラー:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (shouldRefresh) {
      fetchInviteCodes().then(() => {
        onRefreshComplete()
      })
    }
  }, [shouldRefresh, onRefreshComplete, fetchInviteCodes])

  return (
    <Card>
      <CardHeader>
        <CardTitle>招待コード一覧</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" />
            <p className="text-gray-600 mt-2">読み込み中...</p>
          </div>
        ) : inviteCodes.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">招待コードがありません</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    コード
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    発行者
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    説明
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    使用回数
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    状態
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    作成日
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {inviteCodes.map((code) => (
                  <tr key={code.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-mono font-medium text-gray-900 bg-gray-100 px-2 py-1 rounded">
                        {code.code}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {code.owner_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {code.description || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {code.usage_count}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          code.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {code.is_active ? '有効' : '無効'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(code.created_at, 'yyyy/MM/dd HH:mm')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
