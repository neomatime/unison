import 'server-only'

import { HiveOfferingsError, fetchHiveOfferings } from '@/lib/integrations/hive-offerings'
import type { Pricing } from '../model'
import { pricingFromOfferings } from '../logic-one'

export type PricingResult = { pricing: Pricing; error: null } | { pricing: null; error: string }

/** The current LOGIC ONE price list. Never throws: when LOGIC ONE is unreachable the screens say so and nothing is priced from memory. */
export async function loadPricing(): Promise<PricingResult> {
  try {
    const feed = await fetchHiveOfferings({ timeoutMs: 5000 })
    return { pricing: pricingFromOfferings(feed.offerings, feed.revision), error: null }
  } catch (error) {
    const reason = error instanceof HiveOfferingsError ? error.reason : 'unavailable'
    console.error('[agreements] LOGIC ONE pricing unavailable', { reason })
    const message = error instanceof Error && error.name === 'MissingEnvError'
      ? 'LOGIC ONE pricing is not configured for this environment.'
      : 'LOGIC ONE pricing is unavailable right now. New agreements cannot be priced until it is back.'
    return { pricing: null, error: message }
  }
}
