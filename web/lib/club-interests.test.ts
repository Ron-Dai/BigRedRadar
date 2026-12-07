import assert from 'node:assert/strict'
import test from 'node:test'
import { clubTopics, matchesClub, interestSummary, type ClubFilters } from './club-interests'
import { APPROVED_CLASSIFICATIONS } from './approved-club-classifications'

const filters = (overrides: Partial<ClubFilters> = {}): ClubFilters => ({
  topics: new Set(), tags: new Set(), types: new Set(), followingOnly: false, query: '', ...overrides,
})
const club = { slug: 'sample', name: 'Example club', category: 'project-team',
  tags: ['technology:ai-data', 'arts:music'], topic_ids: ['science', 'invalid'] }

test('a club can belong to several survey topics, without duplicate counts or invented IDs', () => {
  assert.deepEqual(clubTopics(club), ['technology', 'science', 'arts'])
  assert.deepEqual(clubTopics({ tags: ['technology:ai-data', 'technology:software', 'science:invented'] }), ['technology'])
  assert.equal(interestSummary({ tags: ['arts:music'] }), 'Art, music & design')
})

test('legacy category alone never assigns an interest; unclassified clubs remain accessible', () => {
  const unknown = { slug: 'unknown', name: 'Unknown', category: 'project-team', tags: [] }
  assert.deepEqual(clubTopics(unknown), [])
  assert.equal(matchesClub(unknown, filters({ topics: new Set(['technology']) }), new Set()), false)
  assert.equal(matchesClub(unknown, filters({ topics: new Set(['unclassified']) }), new Set()), true)
  assert.equal(matchesClub(unknown, filters(), new Set()), true)
})

test('search, topic, fine interest, organization type and following filters intersect', () => {
  const selected = filters({ topics: new Set(['technology', 'business']), tags: new Set(['technology:ai-data']),
    types: new Set(['project-team']), followingOnly: true, query: 'AI & data' })
  assert.equal(matchesClub(club, selected, new Set(['sample'])), true)
  assert.equal(matchesClub(club, selected, new Set()), false)
  assert.equal(matchesClub(club, { ...selected, types: new Set(['greek']) }, new Set(['sample'])), false)
  assert.equal(matchesClub(club, { ...selected, topics: new Set(['business']) }, new Set(['sample'])), false)
  assert.equal(matchesClub(club, { ...selected, tags: new Set(['arts:dance']) }, new Set(['sample'])), false)
  assert.equal(matchesClub(club, filters({ query: 'Science & research' }), new Set()), true)
})

test('all 386 approved records use valid survey topics; empty tags remain empty', () => {
  assert.equal(APPROVED_CLASSIFICATIONS.length, 386)
  assert.equal(APPROVED_CLASSIFICATIONS.filter(row => row.tags.length > 0).length, 312)
  for (const approved of APPROVED_CLASSIFICATIONS) {
    assert.deepEqual(new Set(clubTopics({ topic_ids: approved.topics, tags: approved.tags })), new Set(approved.topics), approved.slug)
  }
})
