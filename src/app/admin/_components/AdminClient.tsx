'use client'

import { useState } from 'react'
import type { InvitationCode } from '@/types'
import { InviteCodeForm } from './InviteCodeForm'
import { InviteCodeList } from './InviteCodeList'

interface AdminClientProps {
  initialInviteCodes: InvitationCode[]
}

export function AdminClient({ initialInviteCodes }: AdminClientProps) {
  const [shouldRefresh, setShouldRefresh] = useState(false)

  const handleCodeCreated = () => {
    setShouldRefresh(true)
  }

  const handleRefreshComplete = () => {
    setShouldRefresh(false)
  }

  return (
    <>
      <InviteCodeForm onCodeCreated={handleCodeCreated} />
      <InviteCodeList
        initialCodes={initialInviteCodes}
        shouldRefresh={shouldRefresh}
        onRefreshComplete={handleRefreshComplete}
      />
    </>
  )
}
