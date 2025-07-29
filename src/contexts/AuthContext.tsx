'use client'

import { useRouter } from 'next/navigation'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import { createClient } from '@/lib/supabase-client'
import type { AuthSession, AuthUser, User } from '@/types'
import { formatBirthYearMonthFromDB } from '@/utils/database'

interface AuthContextType {
  user: User | null
  session: AuthSession | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error?: string }>
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<AuthSession | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  const fetchUserProfile = useCallback(
    async (authUser: AuthUser): Promise<User | null> => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser.id)
          .single()

        if (error) {
          console.error('Error fetching user profile:', error)
          return null
        }

        // データベースから取得した生年月をフロントエンド用に変換
        if (data?.child_birth_year_month) {
          data.child_birth_year_month = formatBirthYearMonthFromDB(
            data.child_birth_year_month,
          )
        }

        return data
      } catch (error) {
        console.error('Error fetching user profile:', error)
        return null
      }
    },
    [supabase],
  )

  const refreshUser = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (session?.user) {
      const userProfile = await fetchUserProfile(session.user as AuthUser)
      setUser(userProfile)
    }
  }, [supabase, fetchUserProfile])

  const signIn = async (email: string, password: string) => {
    try {
      setLoading(true)
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        return { error: error.message }
      }

      return {}
    } catch (error) {
      console.error('Error signing in:', error)
      return { error: 'ログインに失敗しました' }
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    try {
      setLoading(true)
      await supabase.auth.signOut()
      setUser(null)
      setSession(null)
      router.push('/login')
    } catch (error) {
      console.error('Error signing out:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const fetchProfile = async (authUser: AuthUser): Promise<User | null> => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser.id)
          .single()

        if (error) {
          console.error('Error fetching user profile:', error)
          return null
        }

        // データベースから取得した生年月をフロントエンド用に変換
        if (data?.child_birth_year_month) {
          data.child_birth_year_month = formatBirthYearMonthFromDB(
            data.child_birth_year_month,
          )
        }

        return data
      } catch (error) {
        console.error('Error fetching user profile:', error)
        return null
      }
    }

    const getInitialSession = async () => {
      // より安全な認証確認のためgetUser()も使用
      const [
        {
          data: { user: authUser },
        },
        {
          data: { session },
        },
      ] = await Promise.all([
        supabase.auth.getUser(),
        supabase.auth.getSession(),
      ])

      if (authUser && session) {
        setSession(session as AuthSession)
        const userProfile = await fetchProfile(authUser as AuthUser)
        setUser(userProfile)
      }

      setLoading(false)
    }

    getInitialSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state change:', event, session?.user?.id)

      if (event === 'SIGNED_IN' && session) {
        setSession(session as AuthSession)
        const userProfile = await fetchProfile(session.user as AuthUser)
        setUser(userProfile)
      } else if (event === 'SIGNED_OUT') {
        setSession(null)
        setUser(null)
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  // ローカルストレージのクリーンアップ
  useEffect(() => {
    // 古いローカルストレージデータを削除
    localStorage.removeItem('user_data')
  }, [])

  const value = {
    user,
    session,
    loading,
    signIn,
    signOut,
    refreshUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
