import assert from 'node:assert/strict'
import test from 'node:test'
import { APPROVED_CLASSIFICATIONS, applyApprovedClassification, approvedClassification } from './approved-club-classifications'
import { CLUB_INTEREST_LABELS, CLUB_TOPIC_LABELS } from './club-interest-labels'
import { CATEGORIES } from './categories'
import { TOPICS, SUBTOPICS } from './survey'

test('released labels exactly match the live survey option IDs and text', () => {
  assert.deepEqual(CLUB_TOPIC_LABELS, Object.fromEntries(TOPICS))
  const labels = Object.fromEntries(TOPICS.flatMap(([topic]) => SUBTOPICS[topic].map(([id, label]) => [`${topic}:${id}`, label])))
  assert.deepEqual(CLUB_INTEREST_LABELS, labels)
})

test('release contains exactly 386 unique approved records and valid survey tags', () => {
  assert.equal(APPROVED_CLASSIFICATIONS.length, 386)
  assert.equal(new Set(APPROVED_CLASSIFICATIONS.map(row => row.slug)).size, 386)
  const categories = new Set(CATEGORIES.map(([key]) => key))
  for (const row of APPROVED_CLASSIFICATIONS) {
    assert.ok(categories.has(row.category))
    assert.equal(typeof row.is_student_org, 'boolean')
    assert.ok(row.source_url.startsWith('https://'))
    assert.ok(row.tags.every(tag => Object.hasOwn(CLUB_INTEREST_LABELS, tag)))
    assert.ok(row.topics.every(topic => Object.hasOwn(CLUB_TOPIC_LABELS, topic)))
    assert.ok(row.tags.every(tag => row.topics.includes(tag.split(':')[0])))
  }
})

test('a matching approved club receives categories and questionnaire tags', () => {
  const row = APPROVED_CLASSIFICATIONS.find(row => row.tags.length)!
  const actual = applyApprovedClassification({ slug: row.slug, name: row.name, category: null, is_student_org: true, upcoming: 7 })
  assert.equal(actual.category, row.category)
  assert.deepEqual(actual.tags, row.tags)
  assert.deepEqual(actual.topic_ids, row.topics)
  assert.equal(actual.upcoming, 7)
})

test('pending, renamed and newly conflicting records remain untouched', () => {
  const pending = ['cheme-car-at-cornell', 'hack4impact', 'nexus-at-cornell', 'hellenic-students-association', 'cornell-entertainment-engineering-design-club']
  for (const slug of pending) assert.equal(APPROVED_CLASSIFICATIONS.some(row => row.slug === slug), false)
  const row = APPROVED_CLASSIFICATIONS[0]
  const renamed = { slug: row.slug, name: 'Different organization', category: null }
  assert.strictEqual(applyApprovedClassification(renamed), renamed)
  const updated = { slug: row.slug, name: row.name, category: 'new-manual-category' }
  assert.strictEqual(applyApprovedClassification(updated), updated)
  assert.equal(approvedClassification(row.slug, row.name, row.category)?.category, row.category)
})

test('empty tags stay empty and authoritative school-unit identity is respected', () => {
  const blank = APPROVED_CLASSIFICATIONS.find(row => !row.tags.length)!
  const actual = applyApprovedClassification({ slug: blank.slug, name: blank.name, category: null })
  assert.deepEqual(actual.tags, [])
  const school = APPROVED_CLASSIFICATIONS.find(row => row.is_student_org === false)!
  const classified = applyApprovedClassification({ slug: school.slug, name: school.name, category: null, is_student_org: true })
  assert.equal(classified.is_student_org, false)
})
