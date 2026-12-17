import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { authEntryPathFor, INTERNAL_HOME_PATH, INTERNAL_SIGN_IN_PATH } from '@/lib/auth/auth-entry'
import { AUTH_UNAVAILABLE_ERROR, isAuthServiceUnavailable } from '@/lib/auth/auth-unavailable'
import { readSupabasePublicEnv } from '@/lib/env'

const PUBLIC_PATHS = ['/', '/sign-in', '/forgot-password']
const AUTH_ENTRY_PATHS = ['/sign-in', '/forgot-password']
// Reachable while signed in: an existing user joining a second organization,
// and links that arrive in an already-authenticated session.
const AUTH_EXEMPT = [
  '/accept-invitation',
  '/verify-email',
  '/reset-password',
  '/auth/callback',
  // External systems have no UNISON browser session. The route performs its
  // own credential check through `ingest_integration_event`; keeping the
  // prefix this narrow prevents unrelated API routes from bypassing sign-in.
  '/api/integrations/webhook',
  // The HIMARK website signs each exact request body. This endpoint verifies
  // that signature and accepts no browser session as an alternative credential.
  '/api/integrations/website-leads',
  // The rebuilt HIMARK website contact form: same signature check, simpler payload.
  '/api/integrations/website-enquiries',
  // Public HIMARK prospect experience. These exact routes perform their own
  // source, origin, validation, abuse and service-role boundary checks.
  '/engage',
  '/api/engage',
  // Read-only client feed for HIVE. It checks its own hashed per-organisation bearer key and accepts no
  // browser session. Exact prefix only.
  '/api/v1/clients',
  // Read-only agreement status feed for HIVE: same key, same rules as the client feed. Exact prefix only.
  '/api/v1/agreements',
  // The client quote portal. The link token in the address is the credential and there is no browser session to
  // look for; the page and its PDF check the token themselves. Exact prefix only: /q and what sits under /q/.
  '/q',
  // The billing runner (accept to invoice, stage 2). The host's cron has no browser session; the route checks its own shared
  // secret and accepts nothing else. Exact prefix only.
  '/api/billing/run',
  // The scanner health check. The host's cron has no browser session; the route checks the same shared secret and answers only
  // whether the scanner is up. Exact prefix only.
  '/api/scanner/health',
]

// A plain startsWith would also match e.g. /auth/callback-admin or
// /reset-password-debug, silently granting them the same unauthenticated
// bypass the moment such a route is ever added. Require an exact match or a
// path that continues with a "/" segment boundary.
function matchesPath(path: string, entry: string): boolean {
  return path === entry || path.startsWith(`${entry}/`)
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  // Read through the env module rather than asserting non-null here. The `!`
  // this replaces claimed a guarantee nothing provided: with the variables
  // absent, undefined reached the Supabase client and every route in the app
  // returned a 500 quoting Supabase's dashboard, which names neither the
  // variable nor the fact that it is unset. readSupabasePublicEnv says which
  // one is missing and where to put it.
  const env = readSupabasePublicEnv(process.env)

  const supabase = createServerClient(
    env.SUPABASE_URL,
    env.SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
          response = NextResponse.next({ request })
          for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options)
        },
      },
    },
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname

  if (AUTH_EXEMPT.some((p) => matchesPath(path, p))) return response

  const internalSignIn = path === INTERNAL_SIGN_IN_PATH
  const publicPath = internalSignIn || PUBLIC_PATHS.some((p) => matchesPath(path, p))

  if (!user && !publicPath) {
    const url = request.nextUrl.clone()
    const requestedPath = `${path}${request.nextUrl.search}`
    url.pathname = authEntryPathFor(path)
    url.search = ''
    url.searchParams.set('next', requestedPath)
    // A caller whose session simply could not be verified is not a caller
    // without one. Their cookies are untouched and still valid, so this stays a
    // redirect rather than a sign-out — but it must not accuse them of being
    // signed out, or the sign-in they attempt next will fail for the same
    // unstated reason.
    if (isAuthServiceUnavailable(authError)) {
      console.warn('[proxy] could not reach the auth service to verify the session for', path, '—', authError?.message)
      url.searchParams.set('error', AUTH_UNAVAILABLE_ERROR)
    }
    return withRefreshedCookies(NextResponse.redirect(url), response)
  }

  if (user && (internalSignIn || AUTH_ENTRY_PATHS.some((p) => matchesPath(path, p)))) {
    const url = request.nextUrl.clone()
    url.pathname = internalSignIn ? INTERNAL_HOME_PATH : '/overview'
    url.search = ''
    return withRefreshedCookies(NextResponse.redirect(url), response)
  }

  return response
}

// A redirect response is a fresh NextResponse and does not carry the cookies `setAll` wrote
// onto `response` above. Since Supabase refresh tokens rotate, dropping those cookies here
// would leave the browser holding an already-consumed refresh token.
function withRefreshedCookies(redirectResponse: NextResponse, response: NextResponse) {
  for (const cookie of response.cookies.getAll()) redirectResponse.cookies.set(cookie)
  return redirectResponse
}

export const config = {
  // The web app manifest is read by the browser without a session, so it must not be sent to sign-in (that would break Install app).
  matcher: ['/((?!_next/static|_next/image|favicon.ico|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)'],
}
