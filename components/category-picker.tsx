'use client'
import { useState } from 'react'
import { categoryIcons, categoryColors } from '@/components/ui'
import { JOB_CATEGORIES } from '@/lib/categories'

interface Props {
  name: string
  defaultValue?: string
}

export function CategoryPicker({ name, defaultValue = 'pet_care' }: Props) {
  const [selected, setSelected] = useState(defaultValue)

  return (
    <fieldset className="category-picker">
      <legend className="sr-only">Choose one job category</legend>
      <input type="hidden" name={name} value={selected} />
      <div className="category-picker-options">
        {JOB_CATEGORIES.map((opt) => {
          const color = categoryColors[opt.value] || 'muted'
          const icon = categoryIcons[opt.value] || opt.icon || '⚡'
          const active = selected === opt.value
          return (
            <button
              type="button"
              key={opt.value}
              onClick={() => setSelected(opt.value)}
              className={`category-tile ${active ? 'active' : ''}`}
              aria-pressed={active}
              aria-label={opt.label}
              title={opt.label}
            >
              <span className={`category-tile-icon ${color}`} aria-hidden="true">{icon}</span>
              <span className="category-picker-label">{opt.short}</span>
              {active && <span className="category-picker-selected">Selected</span>}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
