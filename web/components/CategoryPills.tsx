'use client'

import { CATEGORIES } from '@/lib/categories'

type Props = {
  counts: Map<string, number>
  picks: Set<string>
  onToggle: (key: string) => void
  allCount?: number
  extra?: { key: string; label: string; count: number }[]
  options?: readonly (readonly [string, string])[]
  showEmpty?: boolean
  label?: string
}

export default function CategoryPills({ counts, picks, onToggle, allCount, extra = [], options = CATEGORIES, showEmpty = false, label = 'Categories' }: Props) {
  return (
    <div className="pills" role="group" aria-label={label}>
      <button className={`pill ${picks.size ? '' : 'on'}`} aria-pressed={!picks.size} onClick={() => onToggle('all')}>
        All{allCount !== undefined && <span className="n">{allCount}</span>}
      </button>

      {extra.map((x) => (
        <button
          key={x.key}
          className={`pill ${picks.has(x.key) ? 'on' : ''}`}
          aria-pressed={picks.has(x.key)}
          onClick={() => onToggle(x.key)}
        >
          {x.label}<span className="n">{x.count}</span>
        </button>
      ))}

      {options.map(([key, label]) => {
        const n = counts.get(key) ?? 0
        if (!n && !showEmpty) return null

        return (
          <button
            key={key}
            className={`pill ${picks.has(key) ? 'on' : ''}`}
            aria-pressed={picks.has(key)}
            disabled={!n && !picks.has(key)}
            onClick={() => onToggle(key)}
          >
            {label}{allCount !== undefined && <span className="n">{n}</span>}
          </button>
        )
      })}
    </div>
  )
}
