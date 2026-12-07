import { SUBTOPICS, TOPICS } from './survey'
import { CATEGORIES } from './categories'

export const INTEREST_LABELS: Record<string, string> = Object.fromEntries(TOPICS.flatMap(([topic]) =>
  SUBTOPICS[topic].map(([id, label]) => [`${topic}:${id}`, label])))
export const TOPIC_LABELS: Record<string, string> = Object.fromEntries(TOPICS)
export const UNCLASSIFIED = 'unclassified'
export const ORGANIZATION_TYPES = CATEGORIES.filter(([id]) =>
  ['project-team', 'pre-professional', 'greek', 'campus', 'residential', 'graduate'].includes(id))

type Interests = { tags?: string[]; topic_ids?: string[]; topics?: string[] }

// Only explicit reviewed topics and valid survey tags count. Legacy categories
// describe different dimensions and are never converted into interests.
export function clubTopics(club: Interests): string[] {
  const ids = new Set([...(club.topic_ids ?? club.topics ?? []),
    ...(club.tags ?? []).filter(tag => Object.hasOwn(INTEREST_LABELS, tag)).map(tag => tag.split(':')[0])])
  return TOPICS.map(([id]) => id).filter(id => ids.has(id))
}

export function interestSummary(club: Interests): string {
  return clubTopics(club).map(id => TOPIC_LABELS[id]).join(' · ') || 'Interests not yet categorized'
}

export type ClubFilters = {
  topics: Set<string>; tags: Set<string>; types: Set<string>; followingOnly: boolean; query: string
}

export function matchesClub(club: Interests & { slug: string; name: string; category: string | null },
  filters: ClubFilters, follows: Set<string>): boolean {
  const topics = clubTopics(club)
  const inTopics = !filters.topics.size || topics.some(id => filters.topics.has(id))
    || (!topics.length && filters.topics.has(UNCLASSIFIED))
  const query = filters.query.trim().toLowerCase()
  const searchText = [club.name, ...topics.map(id => TOPIC_LABELS[id]),
    ...(club.tags ?? []).map(tag => INTEREST_LABELS[tag] ?? '')].join(' ').toLowerCase()
  return inTopics && (!filters.tags.size || (club.tags ?? []).some(id => filters.tags.has(id)))
    && (!filters.types.size || filters.types.has(club.category ?? ''))
    && (!filters.followingOnly || follows.has(club.slug)) && (!query || searchText.includes(query))
}
