import assert from 'node:assert/strict'
import test from 'node:test'
import { APPROVED_CLASSIFICATIONS, APPROVED_INTEREST_SUPPLEMENT, applyApprovedClassification } from './approved-club-classifications'
import { TOPICS, SUBTOPICS } from './survey'

test('262 source-reviewed additions match the survey and do not overlap the original release', () => {
  assert.equal(APPROVED_INTEREST_SUPPLEMENT.length, 262)
  assert.equal(new Set(APPROVED_INTEREST_SUPPLEMENT.map(row => row.slug)).size, 262)
  assert.equal(APPROVED_INTEREST_SUPPLEMENT.filter(row => row.tags.length > 0).length, 242)
  const original = new Set(APPROVED_CLASSIFICATIONS.map(row => row.slug))
  const topics = new Set(TOPICS.map(([id]) => String(id)))
  const tags = new Set(TOPICS.flatMap(([topic]) => SUBTOPICS[topic].map(([id]) => `${topic}:${id}`)))
  for (const row of APPROVED_INTEREST_SUPPLEMENT) {
    assert.equal(original.has(row.slug), false)
    assert.ok(row.source_url.startsWith('https://'))
    assert.ok(row.basis.trim())
    assert.ok(row.topics.length && row.topics.every(id => topics.has(id)))
    assert.ok(row.tags.every(id => tags.has(id) && row.topics.includes(id.split(':')[0])))
    const input = { slug: row.slug, name: row.name, category: row.expected_category, is_student_org: true, upcoming: 0 }
    const result = applyApprovedClassification(input)
    assert.deepEqual(result.tags, row.tags, row.slug)
    assert.deepEqual(result.topic_ids, row.topics, row.slug)
    assert.equal(result.category, input.category)
    assert.equal(result.is_student_org, input.is_student_org)
    assert.equal(result.upcoming, 0)
  }
})

test('supplement abstains for renamed, reclassified, previously labeled and held organizations', () => {
  const row = APPROVED_INTEREST_SUPPLEMENT.find(row => row.tags.length > 0)!
  const input = { slug: row.slug, name: row.name, category: row.expected_category }
  for (const modified of [{ ...input, name: 'Different club' }, { ...input, category: 'changed-manually' },
    { ...input, tags: ['newer:manual-tag'] }, { ...input, topic_ids: ['arts'] }]) {
    assert.strictEqual(applyApprovedClassification(modified), modified)
  }
  for (const slug of ['cornell-energy-club', 'pole-posse', 'hindu-student-council', 'hack4impact', 'nexus-at-cornell', 'hellenic-students-association']) {
    const held = { slug, name: slug, category: null }
    assert.strictEqual(applyApprovedClassification(held), held)
  }
})

test('official project teams gain interests without losing their project-team type or gaining invented events', () => {
  const teams = APPROVED_INTEREST_SUPPLEMENT.filter(row => row.expected_category === 'project-team')
  assert.equal(teams.length, 36)
  const appdev = teams.find(row => row.slug === 'cornell-appdev')!
  const actual = applyApprovedClassification({ slug: appdev.slug, name: appdev.name, category: 'project-team', upcoming: 0 })
  assert.equal(actual.category, 'project-team')
  assert.equal(actual.upcoming, 0)
  assert.ok(actual.tags?.includes('technology:software'))
})
