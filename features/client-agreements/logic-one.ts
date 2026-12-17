// Turns the LOGIC ONE price list into what Agreements offers. Pure, so it is tested without a network.
// LOGIC ONE is the authority: partnership prices and monthly credits come from its retainers, the once-off fee from the matching
// implementation offering, and scope services from its projects. Nothing here sets a price.
import { offeringRandPrice, type HiveOffering } from '../../lib/integrations/hive-offerings.ts'
import { hiveOfferingDisplayName } from '../documents/hive-offerings.ts'
import type { CatalogueService, Engagement, Pricing } from './model.ts'

const TIER_ORDER = ['signature', 'growth', 'private', 'reserve']
const code = (offering: HiveOffering) => offering.key.split(':')[1] ?? offering.key

const credits = (offering: HiveOffering, field: 'amount' | 'minimum'): number | null => {
  const value = (offering.credits as Record<string, unknown> | null | undefined)?.[field]
  return typeof value === 'number' ? value : null
}

/** "Project" is the standalone option beside the partnerships. It has no retainer or credits and no price of its own: the chosen projects carry it. */
const PROJECT: Omit<Engagement, 'ruleVersion'> = {
  id: 'project', name: 'Project', short: 'Project', description: 'A standalone project-based engagement.',
  monthlyRetainer: null, monthlyCredits: null, billingCycle: 'Milestone based', implementationFee: null, implementationCredits: null,
}

export function pricingFromOfferings(offerings: HiveOffering[], revision: string): Pricing {
  const active = offerings.filter((offering) => offering.status === 'active')
  const ruleVersion = `LOGIC ONE ${revision}`

  const partnerships: Engagement[] = active
    .filter((offering) => offering.kind === 'retainer' && offeringRandPrice(offering) !== null)
    .map((offering) => {
      const implementation = active.find((other) => other.kind === 'retainer_implementation' && code(other) === code(offering))
      return {
        id: code(offering),
        name: hiveOfferingDisplayName(offering),
        short: offering.name.replace(/ partner$/i, ''),
        description: offering.description?.trim() || 'A recurring partnership.',
        monthlyRetainer: offeringRandPrice(offering),
        monthlyCredits: credits(offering, 'amount'),
        billingCycle: 'Monthly' as const,
        ruleVersion,
        implementationFee: implementation ? offeringRandPrice(implementation) : null,
        implementationCredits: implementation ? credits(implementation, 'amount') : null,
      }
    })
    .sort((a, b) => {
      const rank = (e: Engagement) => (TIER_ORDER.includes(e.id) ? TIER_ORDER.indexOf(e.id) : TIER_ORDER.length)
      return rank(a) - rank(b) || (a.monthlyRetainer ?? 0) - (b.monthlyRetainer ?? 0)
    })

  const catalogue: CatalogueService[] = active
    .filter((offering) => offering.kind === 'project')
    .map((offering) => ({
      id: offering.key,
      name: offering.name,
      category: 'Project',
      credits: credits(offering, 'minimum') ?? credits(offering, 'amount') ?? 0,
      description: offering.description?.trim() || 'A fixed-scope project.',
      owner: 'Delivery',
      price: offeringRandPrice(offering),
    }))

  return { revision, engagements: [...partnerships, { ...PROJECT, ruleVersion }], catalogue }
}
