'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import CategoryPills from './CategoryPills'
import { useFollows } from '@/lib/follows'
import { TOPICS, SUBTOPICS } from '@/lib/survey'
import { clubTopics, matchesClub, ORGANIZATION_TYPES, UNCLASSIFIED } from '@/lib/club-interests'

export default function ClubPicker() {
  const router = useRouter()
  const { ready, orgs, follows, followedCount, toggle, setMany, clearAll } = useFollows()
  const [q, setQ] = useState('')
  const [picks, setPicks] = useState<Set<string>>(new Set())
  const [tagPicks, setTagPicks] = useState<Set<string>>(new Set())
  const [typePicks, setTypePicks] = useState<Set<string>>(new Set())
  const [followingOnly, setFollowingOnly] = useState(false)

  if (!ready) return <p className="status">Loading…</p>

  if (orgs.length === 0) {
    return <div className="status">No clubs in the database yet.<br /><code>npm run ingest</code></div>
  }

  const n = followedCount()
  const first = n === 0
  const query = q.trim().toLowerCase()
  const everything = !picks.size && !tagPicks.size && !typePicks.size && !followingOnly && !query
  const filters = { topics: picks, tags: tagPicks, types: typePicks, followingOnly, query }
  const list = orgs.filter(o => matchesClub(o, filters, follows)).sort((a, b) => {
    const fa = follows.has(a.slug) ? 1 : 0
    const fb = follows.has(b.slug) ? 1 : 0
    return (fb - fa) || (b.upcoming - a.upcoming) || a.name.localeCompare(b.name)
  })

  const counts = new Map<string, number>()
  const typeCounts = new Map<string, number>()
  const tagCounts = new Map<string, number>()
  for (const o of orgs) {
    const topics = clubTopics(o)
    for (const id of topics.length ? topics : [UNCLASSIFIED]) counts.set(id, (counts.get(id) ?? 0) + 1)
    if (o.category) typeCounts.set(o.category, (typeCounts.get(o.category) ?? 0) + 1)
    for (const id of new Set(o.tags ?? [])) tagCounts.set(id, (tagCounts.get(id) ?? 0) + 1)
  }

  function togglePick(k: string) {
    setPicks(prev => toggleSelection(prev, k))
    // A detail filter must always belong to a selected parent topic.
    setTagPicks(new Set())
  }

  function resetFilters() {
    setPicks(new Set()); setTagPicks(new Set()); setTypePicks(new Set())
    setFollowingOnly(false); setQ('')
  }

  const word = everything ? 'All' : 'These'

  return (
    <>
      <div className="head">
        <div>
          <h2>{first ? 'Pick Your Clubs' : 'My Clubs'}</h2>
          <p className="sub">{first
            ? 'Your feed shows only these. Change it whenever.'
            : 'Tap to follow or unfollow.'}</p>
        </div>
      </div>

      <input
        className="field"
        type="search"
        placeholder={`Search ${orgs.length} clubs`}
        value={q}
        onChange={(ev) => setQ(ev.target.value)}
      />
      <p className="sub">All active clubs are listed, including those with no upcoming events. Numbers beside club names count upcoming events.</p>

      <section className="club-filters" aria-label="Filter clubs">
        <h3 className="filter-title">Interests</h3>
        <p className="sub">The same interests as your survey. Clubs can appear in more than one topic.</p>
        <CategoryPills
          options={TOPICS}
          showEmpty
          label="Interest topics"
          counts={counts}
          picks={picks}
          onToggle={togglePick}
          allCount={orgs.length}
          extra={counts.get(UNCLASSIFIED) ? [{ key: UNCLASSIFIED, label: 'Not yet categorized', count: counts.get(UNCLASSIFIED)! }] : []}
        />
        <details className="filter-details">
          <summary>Specific interests{tagPicks.size ? ` (${tagPicks.size})` : ''}</summary>
          {TOPICS.filter(([id]) => !picks.size || picks.has(id)).map(([topic, label]) => (
            <fieldset key={topic} className="interest-group">
              <legend>{label}</legend>
              <div className="chips">{SUBTOPICS[topic].map(([id, detail]) => {
                const tag = `${topic}:${id}`
                const count = tagCounts.get(tag) ?? 0
                return <button key={tag} className={`chip ${tagPicks.has(tag) ? 'on' : ''}`}
                  aria-pressed={tagPicks.has(tag)} disabled={!count}
                  onClick={() => setTagPicks(prev => toggleSelection(prev, tag))}>
                  {detail}<span className="n">{count}</span>
                </button>
              })}</div>
            </fieldset>
          ))}
          {tagPicks.size ? <button className="bulkbtn" onClick={() => setTagPicks(new Set())}>Clear specific interests</button> : null}
        </details>
        <details className="filter-details">
          <summary>Organization type{typePicks.size ? ` (${typePicks.size})` : ''}</summary>
          <CategoryPills options={ORGANIZATION_TYPES} label="Organization types"
            counts={typeCounts} picks={typePicks} allCount={orgs.length}
            onToggle={key => setTypePicks(prev => toggleSelection(prev, key))} />
        </details>
        <div className="filter-actions">
          <label><input type="checkbox" checked={followingOnly} onChange={ev => setFollowingOnly(ev.target.checked)} /> Following only ({n})</label>
          {!everything && <button className="bulkbtn" onClick={resetFilters}>Reset filters</button>}
        </div>
        <p className="sub" role="status">{list.length} of {orgs.length} clubs</p>
      </section>

      <div className="bulk">
        <button className="bulkbtn" onClick={() => setMany(list.map((o) => o.slug), true)}>Select {word}</button>
        <button
          className="bulkbtn"
          onClick={() => everything ? clearAll() : setMany(list.map((o) => o.slug), false)}
        >
          Clear {word}
        </button>
      </div>

      <div className="chips">
        {list.length
          ? list.map((o) => (
              <button
                key={o.slug}
                className={`chip ${follows.has(o.slug) ? 'on' : ''}`}
                onClick={() => toggle(o.slug)}
              >
                {o.name}<span className="n">{o.upcoming ? `${o.upcoming} upcoming` : 'No upcoming events'}</span>
              </button>
            ))
          : <p className="sub">Nothing here.</p>}
      </div>

      <div className="bar">
        <button className="primary" disabled={n === 0} onClick={() => router.push('/')}>
          {n ? `See My Feed (${n})` : 'Pick At Least One'}
        </button>
      </div>
    </>
  )
}

function toggleSelection(previous: Set<string>, key: string) {
  const next = new Set(previous)
  if (key === 'all') next.clear()
  else if (next.has(key)) next.delete(key)
  else next.add(key)
  return next
}
