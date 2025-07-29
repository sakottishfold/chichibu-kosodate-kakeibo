import type { User } from '@/types'
import { ProfilePresentation } from './ProfilePresentation'

interface ProfileContainerProps {
  user: User
}

export function ProfileContainer({ user }: ProfileContainerProps) {
  return <ProfilePresentation user={user} />
}