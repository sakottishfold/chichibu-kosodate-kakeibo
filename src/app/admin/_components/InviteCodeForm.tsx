'use client'

import { useActionState, useEffect, useRef } from 'react'
import { createInviteCodeAction } from '@/actions/admin'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'

interface InviteCodeFormProps {
  onCodeCreated: () => void
}

export function InviteCodeForm({ onCodeCreated }: InviteCodeFormProps) {
  const [state, formAction, pending] = useActionState(
    createInviteCodeAction,
    null,
  )
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state?.success && state?.code) {
      alert(`招待コードを作成しました: ${state.code}`)
      formRef.current?.reset()
      onCodeCreated() // 親コンポーネントに通知
    }
    if (state?.error) {
      alert(`エラー: ${state.error}`)
    }
  }, [state, onCodeCreated])

  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle>新しい招待コードを作成</CardTitle>
      </CardHeader>
      <CardContent>
        <form ref={formRef} action={formAction} className="space-y-4">
          <input type="hidden" name="type" value="general" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="発行者名"
              name="owner_name"
              placeholder="例: 管理者、担当者名など"
              required
              disabled={pending}
              errors={state?.fieldErrors?.owner_name}
            />
            <Input
              label="説明（任意）"
              name="description"
              placeholder="例: テスト用、体験用など"
              disabled={pending}
              errors={state?.fieldErrors?.description}
            />
          </div>
          <Button type="submit" loading={pending}>
            {pending ? '作成中...' : '招待コードを作成'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
