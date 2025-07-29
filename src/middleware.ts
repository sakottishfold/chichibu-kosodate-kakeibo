import { createServerClient } from '@supabase/ssr'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

// 認証が必要なパス
const protectedPaths = [
  '/dashboard',
  '/expense',
  '/expenses',
  '/stats',
  '/profile',
  '/privacy',
  '/benchmark',
  '/reports',
  '/admin',
]

// 認証済みユーザーがアクセスできないパス
const authPaths = ['/login', '/register', '/invite']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 静的ファイルとAPI routesは除外
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value)
            response.cookies.set(name, value, options)
          })
        },
      },
    },
  )

  // ユーザー認証確認（サーバー側で検証）
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const hasSession = !!user

  // デバッグ用ログ（一時的）
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/register')) {
    console.log('Middleware debug:', {
      pathname,
      hasSession,
      userId: user?.id || 'none',
    })
  }

  // 認証が必要なパスの処理
  if (protectedPaths.some((path) => pathname.startsWith(path))) {
    if (!hasSession) {
      const redirectUrl = new URL('/invite', request.url)
      return NextResponse.redirect(redirectUrl)
    }
  }

  // 認証済みユーザーが認証ページにアクセスした場合
  if (authPaths.some((path) => pathname.startsWith(path))) {
    if (hasSession) {
      const redirectUrl = new URL('/dashboard', request.url)
      return NextResponse.redirect(redirectUrl)
    }
  }

  // ルートパスの処理
  if (pathname === '/') {
    const redirectUrl = hasSession
      ? new URL('/dashboard', request.url)
      : new URL('/invite', request.url)
    return NextResponse.redirect(redirectUrl)
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}
