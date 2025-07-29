// Supabase Database型定義
export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          display_name: string | null
          child_birth_year_month: string | null
          area: string | null
          invitation_code_used: string | null
          invited_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          display_name?: string | null
          child_birth_year_month?: string | null
          area?: string | null
          invitation_code_used?: string | null
          invited_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          display_name?: string | null
          child_birth_year_month?: string | null
          area?: string | null
          invitation_code_used?: string | null
          invited_by?: string | null
          updated_at?: string
        }
      }
      invitation_codes: {
        Row: {
          id: string
          code: string
          type: string
          owner_name: string
          description: string | null
          usage_count: number
          is_active: boolean
          created_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          code: string
          type: string
          owner_name: string
          description?: string | null
          usage_count?: number
          is_active?: boolean
          created_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          code?: string
          type?: string
          owner_name?: string
          description?: string | null
          usage_count?: number
          is_active?: boolean
          created_at?: string
          created_by?: string | null
        }
      }
      expense_records: {
        Row: {
          id: string
          user_id: string
          category_id: string
          amount: number
          title: string | null
          description: string | null
          child_age_months: number | null
          expense_date: string | null
          location: string | null
          is_anonymous: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          category_id: string
          amount: number
          title?: string | null
          description?: string | null
          child_age_months?: number | null
          expense_date?: string | null
          location?: string | null
          is_anonymous?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          category_id?: string
          amount?: number
          title?: string | null
          description?: string | null
          child_age_months?: number | null
          expense_date?: string | null
          location?: string | null
          is_anonymous?: boolean
          updated_at?: string
        }
      }
      expense_categories: {
        Row: {
          id: string
          name: string
          parent_category_id: string | null
          sort_order: number
          is_active: boolean
        }
        Insert: {
          id?: string
          name: string
          parent_category_id?: string | null
          sort_order?: number
          is_active?: boolean
        }
        Update: {
          id?: string
          name?: string
          parent_category_id?: string | null
          sort_order?: number
          is_active?: boolean
        }
      }
      user_privacy_settings: {
        Row: {
          id: string
          user_id: string
          share_data: boolean
          share_with_region: boolean
          share_with_age_group: boolean
          share_amount_range: boolean
          anonymization_level: 'none' | 'partial' | 'full'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          share_data?: boolean
          share_with_region?: boolean
          share_with_age_group?: boolean
          share_amount_range?: boolean
          anonymization_level?: 'none' | 'partial' | 'full'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          share_data?: boolean
          share_with_region?: boolean
          share_with_age_group?: boolean
          share_amount_range?: boolean
          anonymization_level?: 'none' | 'partial' | 'full'
          updated_at?: string
        }
      }
      aggregated_statistics: {
        Row: {
          id: string
          region: string | null
          age_group: string | null
          category_id: string | null
          month: string
          total_amount: number
          avg_amount: number
          count: number
          created_at: string
        }
        Insert: {
          id?: string
          region?: string | null
          age_group?: string | null
          category_id?: string | null
          month: string
          total_amount: number
          avg_amount: number
          count: number
          created_at?: string
        }
        Update: {
          id?: string
          region?: string | null
          age_group?: string | null
          category_id?: string | null
          month?: string
          total_amount?: number
          avg_amount?: number
          count?: number
        }
      }
    }
  }
}

// ユーザー関連の型定義
export interface User {
  id: string
  display_name: string | null
  child_birth_year_month: string | null
  area: string | null
  invitation_code_used: string | null
  invited_by: string | null
  created_at: string
  updated_at: string
}

// 招待コード関連の型定義
export interface InvitationCode {
  id: string
  code: string
  type: string
  owner_name: string
  description: string | null
  usage_count: number
  is_active: boolean
  created_at: string
  created_by: string | null
}

// 支出記録関連の型定義
export interface ExpenseRecord {
  id: string
  user_id: string
  category_id: string
  amount: number
  title: string | null
  description: string | null
  child_age_months: number | null
  expense_date: string | null
  location: string | null
  is_anonymous: boolean
  created_at: string
  updated_at: string
  category?: ExpenseCategory
  // Supabaseの関連データ取得用
  expense_categories?: {
    id: string
    name: string
  } | null
}

// 支出カテゴリ関連の型定義
export interface ExpenseCategory {
  id: string
  name: string
  parent_category_id: string | null
  sort_order: number
  is_active: boolean
  children?: ExpenseCategory[]
}

// フォーム関連の型定義
export interface ExpenseFormData {
  category_id: string
  amount: number | null
  title: string
  description: string
  expense_date: string
  location: string
}

export interface UserFormData {
  displayName: string
  childBirthYearMonth: string
  area: string
}

// API レスポンス関連の型定義
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// 認証関連の型定義
export interface AuthUser {
  id: string
  email?: string
  user_metadata?: {
    display_name?: string
    child_birth_year_month?: string
    area?: string
  }
}

export interface AuthSession {
  access_token: string
  refresh_token: string
  expires_at?: number
  expires_in: number
  token_type: string
  user: AuthUser
}

// 分析・統計関連の型定義
export interface ExpenseSummary {
  total_amount: number
  transaction_count: number
  average_amount: number
  period: string
}

export interface CategorySummary {
  category_id: string
  category_name: string
  total_amount: number
  transaction_count: number
  percentage: number
}

export interface MonthlyExpense {
  year: number
  month: number
  total_amount: number
  transaction_count: number
  categories: CategorySummary[]
}

// 地域関連の型定義
export interface Area {
  value: string
  label: string
}

export const AREAS: Area[] = [
  { value: 'chichibu-city', label: '秩父市' },
  { value: 'yokoze-town', label: '横瀬町' },
  { value: 'minano-town', label: '皆野町' },
  { value: 'nagatoro-town', label: '長瀞町' },
  { value: 'ogano-town', label: '小鹿野町' },
  { value: 'other', label: 'その他' },
]

// 子供の年齢計算関連の型定義
export interface ChildAge {
  years: number
  months: number
  totalMonths: number
}

// プライバシー設定関連の型定義
export interface UserPrivacySettings {
  id: string
  user_id: string
  share_data: boolean
  share_with_region: boolean
  share_with_age_group: boolean
  share_amount_range: boolean
  anonymization_level: 'none' | 'partial' | 'full'
  created_at: string
  updated_at: string
}

export interface PrivacyFormData {
  share_data: boolean
  share_with_region: boolean
  share_with_age_group: boolean
  share_amount_range: boolean
  anonymization_level: 'none' | 'partial' | 'full'
}

// 集約統計関連の型定義
export interface AggregatedStatistics {
  id: string
  region: string | null
  age_group: string | null
  category_id: string | null
  month: string
  total_amount: number
  avg_amount: number
  count: number
  created_at: string
}

export interface BenchmarkData {
  user_total: number
  region_avg: number
  age_group_avg: number
  category_breakdown: Array<{
    category: string
    user_amount: number
    region_avg: number
    percentile: number
  }>
}

export interface CommunityInsight {
  region: string
  month: string
  popular_categories: Array<{
    category: string
    percentage: number
    avg_amount: number
  }>
  spending_trend: 'increasing' | 'decreasing' | 'stable'
  age_group_comparison: Array<{
    age_group: string
    avg_spending: number
  }>
}

// エラー関連の型定義
export interface AppError extends Error {
  code?: string
  statusCode?: number
}

// 汎用的な型定義
export type SortOrder = 'asc' | 'desc'

export interface SortOption {
  field: string
  order: SortOrder
}

export interface FilterOption {
  field: string
  value: any
  operator?:
    | 'eq'
    | 'neq'
    | 'gt'
    | 'gte'
    | 'lt'
    | 'lte'
    | 'like'
    | 'ilike'
    | 'in'
}
