# Claude Code Project Settings

## Language Settings
- Think in English, output in Japanese
- 思考は英語で行い、出力は日本語で行う

## Development Guidelines
- Implement features directly in the main project structure
- 機能は直接メインプロジェクト構造に実装する
- Follow existing code patterns and conventions
- 既存のコードパターンと規約に従う
- **開発の区切りでlintと型チェックを実施し、型エラーやlintエラーがある場合は解消する**

## Project Structure
- `src/types/`: TypeScript type definitions
- `src/components/`: Reusable UI components
- `src/contexts/`: React contexts for state management
- `src/hooks/`: Custom React hooks
- `src/utils/`: Utility functions
- `src/app/`: Next.js App Router pages and layouts

### Component Co-location Strategy
**基本方針**: コンポーネントは使用する場所に近い場所に配置する（co-location）

#### 配置ルール
1. **ドメイン特有のコンポーネント**: `page.tsx`があるディレクトリに`_components`フォルダを作成して配置
   ```
   src/app/dashboard/
   ├── page.tsx
   └── _components/
       ├── DashboardContainer.tsx
       ├── DashboardPresentation.tsx
       └── StatsCard.tsx
   ```

2. **3回ルール**: 同じコンポーネントが3回以上使用される場合は`src/components/`に移動して共通化

3. **汎用的なUIコンポーネント**: 最初から`src/components/ui/`に配置
   - Button, Input, Card, Modal等の基本的なUIコンポーネント
   - デザインシステムの一部となる再利用可能なコンポーネント

#### 例
```
src/
├── app/
│   ├── dashboard/
│   │   ├── page.tsx
│   │   └── _components/
│   │       ├── DashboardContainer.tsx    # Server Component
│   │       ├── DashboardPresentation.tsx # Client Component
│   │       └── StatsCard.tsx            # ドメイン特有
│   └── expenses/
│       ├── page.tsx
│       └── _components/
│           ├── ExpenseContainer.tsx
│           └── ExpenseForm.tsx
├── components/
│   ├── ui/                              # 汎用UIコンポーネント
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   └── Card.tsx
│   └── shared/                          # 3回以上使用される共通コンポーネント
│       ├── UserProfile.tsx
│       └── DataTable.tsx
```

## Code Standards
- Use Biome for formatting and linting
- Follow TypeScript strict mode
- Use Tailwind CSS for styling
- Implement proper error handling
- Add proper type definitions

## Supabase Client Usage
### クライアントサイド（ブラウザ）
```typescript
import { createClient } from '@/lib/supabase'

// React コンポーネント内で使用
const supabase = createClient()
```

### サーバーサイド（API Routes, Server Components）
```typescript
import { createServerClient } from '@/lib/supabase'

// API Routes で使用（async 関数内）
export async function POST(request: NextRequest) {
  const supabase = await createServerClient()
  // ...
}
```

### 重要な注意点
- `createClient()`: クライアントコンポーネント、カスタムフックで使用
- `createServerClient()`: API Routes、Server Components で使用（await必須）
- `cookies`はサーバーサイドでのみ利用可能
- 境界を正しく分離してクライアント・サーバーエラーを防ぐ

## React Server Components (RSC) 優先ガイドライン
### 基本方針
- **page.tsxは常にServer Componentとして実装する**
- サーバーでfetch可能な場合は積極的にServer Componentsを使用する
- pageコンポーネントで`'use client'`を使用している箇所は直ちに修正を検討する
- Client Componentsは以下の場合のみ使用：
  - ユーザーインタラクション（onClick, onChange, onSubmitなど）
  - ブラウザAPI（localStorage, sessionStorage, navigator等）
  - useState, useEffect等のReact Hooks
  - 動的なフォーム処理

### Container/Presentationパターンの採用
- **Containerコンポーネント**: データフェッチングとビジネスロジックを担当（Server Component）
- **Presentationコンポーネント**: UI表示とインタラクションを担当（Client Component）

#### 実装パターン
```typescript
// pages/example/page.tsx (Server Component)
import { ExampleContainer } from '@/components/example/ExampleContainer'

export default async function ExamplePage() {
  return <ExampleContainer />
}

// components/example/ExampleContainer.tsx (Server Component)
import { createServerClient } from '@/lib/supabase'
import { ExamplePresentation } from './ExamplePresentation'

export async function ExampleContainer() {
  const supabase = await createServerClient()
  const { data } = await supabase.from('table').select('*')
  
  return <ExamplePresentation data={data} />
}

// components/example/ExamplePresentation.tsx (Client Component)
'use client'
import { useState } from 'react'

interface Props {
  data: any[]
}

export function ExamplePresentation({ data }: Props) {
  const [selected, setSelected] = useState(null)
  // インタラクティブなUIロジック
  return <div>...</div>
}
```

### 実装指針
- **初期データ取得**: Server Component（Container）
- **データ表示**: Server Component（Container）
- **フォーム送信**: Client Component（Presentation）
- **インタラクティブUI**: Client Component（Presentation）
- **状態管理**: Client Component（Presentation）

## Server Actions 活用ガイドライン
### 基本方針
- **CRUD操作のうちR（Read）以外の処理はServer Actionsを使用する**
- **フォーム処理は積極的に`useActionState`を使用して通信状態を管理する**
- API Routesは外部システム連携やRESTful APIが必要な場合のみ使用

### Server Actions実装パターン
```typescript
// actions/auth.ts (Server Action)
'use server'

import { createServerClient } from '@/lib/supabase'
import { redirect } from 'next/navigation'

export async function loginAction(prevState: any, formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: 'メールアドレスとパスワードを入力してください' }
  }

  const supabase = await createServerClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return { error: error.message }
  }

  redirect('/dashboard')
}

// components/LoginForm.tsx (Client Component)
'use client'

import { useActionState } from 'react'
import { loginAction } from '@/actions/auth'

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, null)

  return (
    <form action={formAction}>
      <input name="email" type="email" disabled={pending} />
      <input name="password" type="password" disabled={pending} />
      {state?.error && <p>{state.error}</p>}
      <button type="submit" disabled={pending}>
        {pending ? 'ログイン中...' : 'ログイン'}
      </button>
    </form>
  )
}
```

### 使い分けルール
- **Create/Update/Delete**: Server Actions
- **認証処理**: Server Actions
- **フォーム送信**: Server Actions + useActionState
- **Read操作**: Server Component（データフェッチ）
- **リアルタイム更新**: Client Component + API Routes（必要に応じて）

### メリット
- **型安全性**: TypeScriptの恩恵を受けやすい
- **パフォーマンス**: サーバーサイドで処理完結
- **セキュリティ**: クライアントサイドでのデータ露出を防止
- **UX**: useActionStateによる自然な読み込み状態管理

## Valibot バリデーション
### 基本方針
- **全てのServer ActionsでValibotを使用してバリデーションを実装する**
- **型安全性を確保し、フィールドレベルのエラーメッセージを提供する**
- **スキーマ定義はlib/validations.tsに集約する**

### 実装パターン
```typescript
// lib/validations.ts
import * as v from 'valibot'

export const LoginSchema = v.object({
  email: v.pipe(
    v.string('メールアドレスを入力してください'),
    v.nonEmpty('メールアドレスを入力してください'),
    v.email('有効なメールアドレスを入力してください')
  ),
  password: v.pipe(
    v.string('パスワードを入力してください'),
    v.nonEmpty('パスワードを入力してください'),
    v.minLength(8, 'パスワードは8文字以上で入力してください')
  ),
})

export type LoginInput = v.InferInput<typeof LoginSchema>

// Server Action
export async function loginAction(prevState: any, formData: FormData) {
  const rawData = formDataToObject(formData, ['email', 'password'])
  const result = v.safeParse(LoginSchema, rawData)
  
  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {}
    for (const issue of result.issues) {
      const path = issue.path?.[0]?.key as string
      if (path) {
        fieldErrors[path] = fieldErrors[path] || []
        fieldErrors[path].push(issue.message)
      }
    }
    return { error: 'バリデーションエラーが発生しました', fieldErrors }
  }
  
  const { email, password } = result.output
  // 処理続行...
}

// Client Component
<Input
  name="email"
  errors={state?.fieldErrors?.email}
  disabled={pending}
/>
```

## Redirect実装ガイドライン
### 基本方針
- **表示時のリダイレクト**: Server Component（RSC）で実装する
- **イベントドリブンのリダイレクト**: Client Componentでも可（ボタンクリック、フォーム送信等）
- **useEffectによるリダイレクトは使用しない**（認証状態変更時等）

### 実装パターン
#### ✅ 推奨: Server Componentでのリダイレクト
```typescript
// pages/protected/page.tsx (Server Component)
import { createServerClient } from '@/lib/supabase'
import { redirect } from 'next/navigation'

export default async function ProtectedPage() {
  const supabase = await createServerClient()
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    redirect('/login')
  }

  return <div>保護されたページ</div>
}
```

#### ✅ 許可: Client Componentでのイベントドリブンリダイレクト
```typescript
// components/LoginForm.tsx (Client Component)
'use client'

import { useRouter } from 'next/navigation'

export function LoginForm() {
  const router = useRouter()

  const handleSubmit = async (e) => {
    e.preventDefault()
    // ログイン処理
    const success = await login()
    if (success) {
      router.push('/dashboard') // イベント駆動のリダイレクト
    }
  }

  return <form onSubmit={handleSubmit}>...</form>
}
```

#### ❌ 禁止: useEffectでのリダイレクト
```typescript
// ❌ このパターンは使用しない
'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export function SomeComponent() {
  const { user, loading } = useAuth()
  const router = useRouter()

  // ❌ useEffectでのリダイレクトは避ける
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login')
    }
  }, [loading, user, router])

  return <div>...</div>
}
```

### 使い分けルール
- **認証チェック**: Server Componentで事前にリダイレクト
- **ページアクセス制御**: Server Componentで実装
- **フォーム送信後**: Server Actions内でredirect()を使用
- **ユーザーアクション後**: Client ComponentでuseRouterを使用
- **条件分岐表示**: Server Componentでの事前判定を優先

### メリット
- **Server Component**: SEO対応、初期レンダリング高速化、サーバーサイドで完結
- **パフォーマンス**: ハイドレーション前に適切なページを表示
- **UX**: フラッシュ防止、スムーズなナビゲーション

## セキュリティ注意事項
### Row Level Security (RLS) について
- Supabaseテーブルでの認証・認可は慎重に検討する
- 管理者権限（service_role）の使用は最小限に留める
- RLSポリシーを勝手に迂回せず、適切なポリシー設定を優先する
- セキュリティに関わる変更は必ずユーザーに確認を取る

### 禁止事項
- 管理者クライアント（createAdminClient）の無断使用
- RLSポリシーの無断迂回
- セキュリティ設定の勝手な変更
- 権限昇格を伴う実装の無断実行

## Development Precautions
- **無限レンダリングにならないように気をつけて**

## Code Style and Safety Guidelines
- anyや型アサーションの使用は原則禁止して