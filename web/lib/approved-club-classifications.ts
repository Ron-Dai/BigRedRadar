import data from './data/approved-club-classifications.json'
import supplement from './data/approved-club-interest-supplement.json'

export const APPROVED_CLASSIFICATIONS = data.organizations
const bySlug = new Map(APPROVED_CLASSIFICATIONS.map(org => [org.slug, org]))
export const APPROVED_INTEREST_SUPPLEMENT = supplement.organizations
const interestsBySlug = new Map(APPROVED_INTEREST_SUPPLEMENT.map(org => [org.slug, org]))

function normalizeName(name: string) {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/@/g, ' at ').toLowerCase().replace(/[^a-z0-9]+/g, '')
}

export function approvedClassification(slug: unknown, name: unknown, category: unknown) {
  if (typeof slug !== 'string' || typeof name !== 'string') return null
  const approved = bySlug.get(slug)
  if (!approved || normalizeName(name) !== normalizeName(approved.name)) return null
  // Preserve any classification added since the reviewed snapshot if it differs.
  if (category != null && category !== approved.category) return null
  return approved
}

export function approvedInterestSupplement(slug: unknown, name: unknown, category: unknown) {
  if (typeof slug !== 'string' || typeof name !== 'string') return null
  const approved = interestsBySlug.get(slug)
  if (!approved || normalizeName(name) !== normalizeName(approved.name)) return null
  // The supplement only reviewed interests, never a new legacy category or identity.
  if (category !== approved.expected_category) return null
  return approved
}

export function applyApprovedClassification<T extends Record<string, unknown>>(org: T): T & {
  tags?: string[]; topic_ids?: string[]
} {
  const approved = approvedClassification(org.slug, org.name, org.category)
  const base = approved ? {
    ...org,
    category: approved.category,
    is_student_org: approved.is_student_org,
    tags: [...approved.tags],
    topic_ids: [...approved.topics],
  } : org
  const interests = approvedInterestSupplement(base.slug, base.name, base.category)
  if (!interests || (Array.isArray(base.tags) && base.tags.length)
    || (Array.isArray(base.topic_ids) && base.topic_ids.length)) return base
  return { ...base, tags: [...interests.tags], topic_ids: [...interests.topics] }
}
