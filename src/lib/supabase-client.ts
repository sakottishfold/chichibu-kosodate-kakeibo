// lib/supabase-client.ts - クライアントサイド専用
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types'

// クライアントサイド用 - ブラウザで実行
export const createClient = () =>
  createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
