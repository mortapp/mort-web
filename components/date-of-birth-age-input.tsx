'use client'

import { useState } from 'react'
import { calculateAgeFromDateOfBirth } from '@/lib/age'

type Props = {
  name: string
  max?: string
  autoComplete?: string
  defaultValue?: string
  label?: string
}

export function DateOfBirthAgeInput({
  name,
  max,
  autoComplete = 'bday',
  defaultValue = '',
  label = 'Date of birth',
}: Props) {
  const [value, setValue] = useState(defaultValue)
  // Derived during render; an effect that mirrors state into state triggers
  // a second render and fails react-hooks/set-state-in-effect.
  const age = calculateAgeFromDateOfBirth(value)

  return (
    <label>
      {label}
      <input
        name={name}
        type="date"
        autoComplete={autoComplete}
        value={value}
        max={max}
        required
        onChange={(event) => setValue(event.target.value)}
      />
      <span className="field-hint" aria-live="polite">
        {age === null ? 'Your age will appear here.' : `Your calculated age: ${age}`}
      </span>
      <span className="field-hint">MORT uses your birth date for age eligibility; the exact date is not shown on job listings.</span>
    </label>
  )
}
