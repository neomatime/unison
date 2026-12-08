import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import test from 'node:test'

function walk(dir: string): string[] {
  // Tolerate a root that doesn't exist rather than throwing ENOENT, so a
  // directory removed later makes this test fail legibly (a root silently
  // scanning zero files, surfaced by the "roots" list itself) instead of
  // erroring out before it gets to assert anything.
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    return statSync(full).isDirectory() ? walk(full) : full.endsWith('.ts') || full.endsWith('.tsx') ? [full] : []
  })
}

// Files sitting directly in the repository root — not walked into any
// subdirectory. proxy.ts lives here: it is Next 16's middleware, runs on
// essentially every request including unauthenticated ones, and sits outside
// every root below (features/lib/app/components/config/types/hooks), which is
// exactly why it went unscanned until now and is the highest-value place to
// smuggle in a service-role client. This is a flat listing rather than a
// walk, so it never descends into node_modules, .next, .superpowers,
// supabase, scripts, tests, or docs — none of that is application request-path
// code, and tests/scripts already construct their own service-role clients
// deliberately (see the known-gaps note below).
function rootFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry)
    return !statSync(full).isDirectory() && (full.endsWith('.ts') || full.endsWith('.tsx')) ? [full] : []
  })
}

/**
 * Request paths permitted to hold the service role, and why.
 *
 * This list replaced a rule that keyed on the `features/` directory. That rule
 * did not mean what its name suggested: `lib/` already held a service-role
 * caller on a request path — create-invited-account.ts, which runs on the
 * signed-out accept-invitation request — so moving a call one directory
 * sideways would have satisfied the test while changing nothing.
 *
 * Adding an entry here is a deliberate act. Each one needs a reason that says
 * why RLS cannot express the authorisation instead.
 *
 * Known gaps this test does not close, by design rather than oversight:
 * it is a static regex over `import`/`from` text, so it cannot see a dynamic
 * `await import('@/lib/supabase/admin')`; and it only catches the shared
 * `lib/supabase/admin.ts` factory, not a file that builds its own service-role
 * client straight from `readSupabaseSecretKey` (as `tests/integration/rls/
 * helpers.ts` and `scripts/grant-owner.ts` both do deliberately, outside
 * application request paths). Recorded in docs/follow-ups.md.
 */
export const SERVICE_ROLE_REQUEST_PATHS = [
  // Creates the auth identity for an invited address. Runs signed out, so there
  // is no session for RLS to scope to; the invitation token is the credential.
  'lib/invitations/create-invited-account.ts',
  // Provisioning creates an organisation the operator is not a member of, so
  // there is no membership for a policy to check. Authorisation moved into
  // provision_organization, which checks has_role_for against a named actor.
  'features/internal-provisioning/actions/provision-organization.ts',
  // The signed website webhook has no user session. It writes only validated
  // lead fields into the fixed HIMARK tenant and is idempotent by delivery key.
  'app/api/integrations/website-leads/route.ts',
  // Same as above for the rebuilt website contact form: signed body, fixed tenant, idempotent by delivery key.
  'app/api/integrations/website-enquiries/route.ts',
  // The signed-out prospect form cannot use tenant RLS. Its DAL exposes only
  // published wording and three narrowly scoped service-role RPCs.
  'features/prospect-engagement/public-data.ts',
  // The quote portal has no session: the link token is the credential, and its functions are granted to service_role
  // only so the database API cannot be called with the public key.
  'lib/quote-portal/portal-client.ts',
  // The monthly invoice runner has no session: the host's cron calls it with a shared secret. It issues and emails only what the
  // database has already chosen, through functions granted to the service role alone, so RLS has no user to scope to.
  'features/billing-runner/run-billing.ts',
  // File records are written only here, after the upload actions have checked rights, path, type, size and content and scanned the
  // file. RLS cannot tell a server action from a browser (both are the signed-in user), so the database refuses the user's own
  // inserts and edits to the checked fields (20261205100000_documents_server_only_writes.sql).
  'features/documents/upload-checks.ts',
]

test('only allowlisted request paths import the service-role client', () => {
  const roots = ['features', 'lib', 'app', 'components', 'config', 'types', 'hooks']
  const offenders = [...roots.flatMap((root) => walk(join(process.cwd(), root))), ...rootFiles(process.cwd())]
    .filter((file) => /from ['"](@\/lib\/supabase\/admin|.*\/lib\/supabase\/admin)['"]/.test(readFileSync(file, 'utf8')))
    .map((file) => relative(process.cwd(), file).split(sep).join('/'))
    .filter((file) => !SERVICE_ROLE_REQUEST_PATHS.includes(file))
  assert.deepEqual(offenders, [], `service-role client imported outside the allowlist by: ${offenders.join(', ')}`)
})

test('the allowlist names files that exist', () => {
  // An allowlist entry for a deleted or renamed file silently widens nothing,
  // but it does rot: the next reader trusts a reason that no longer applies.
  for (const file of SERVICE_ROLE_REQUEST_PATHS) {
    assert.ok(existsSync(join(process.cwd(), file)), `${file} is allowlisted but does not exist`)
  }
})

test('the allowlist is exactly the known request-path callers', () => {
  // Pinned by value so widening it is a visible diff in this file rather than a
  // silent pass. A further service-role request path may well be legitimate; it
  // must be argued for here, next to the reasons the existing entries carry.
  assert.deepEqual([...SERVICE_ROLE_REQUEST_PATHS].sort(), [
    'app/api/integrations/website-enquiries/route.ts',
    'app/api/integrations/website-leads/route.ts',
    'features/billing-runner/run-billing.ts',
    'features/documents/upload-checks.ts',
    'features/internal-provisioning/actions/provision-organization.ts',
    'features/prospect-engagement/public-data.ts',
    'lib/invitations/create-invited-account.ts',
    'lib/quote-portal/portal-client.ts',
  ])
})

test('the admin client is marked server-only', () => {
  const source = readFileSync(join(process.cwd(), 'lib', 'supabase', 'admin.ts'), 'utf8')
  assert.match(source, /import 'server-only'/)
})
