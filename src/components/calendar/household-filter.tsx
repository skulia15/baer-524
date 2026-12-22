import { plural } from '@/lib/booking-text'
import { FREE_CLASS } from '@/lib/colors'
import type { Household } from '@/types/db'
import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

interface HouseholdFilterProps {
  households: Household[]
  currentHouseholdId: string
  /** Free days the reader could ask for */
  openDayCount: number
  value: string | null
  onChange: (householdId: string | null) => void
}

/** Shows whose colour is whose, and picks one household to look at */
export function HouseholdFilter({
  households,
  currentHouseholdId,
  openDayCount,
  value,
  onChange,
}: HouseholdFilterProps) {
  const ownFirst = [...households].sort(
    (a, b) => Number(b.id === currentHouseholdId) - Number(a.id === currentHouseholdId),
  )

  return (
    <div className="mt-1 flex items-center gap-2 overflow-x-auto px-3 [scrollbar-width:none] md:flex-wrap md:px-6 xl:mt-3 xl:flex-col xl:items-start xl:gap-0 xl:px-0">
      {openDayCount > 0 && (
        <Link
          href="/dagatal/laust"
          className="flex min-h-11 shrink-0 items-center text-sm font-semibold"
        >
          <span className={`flex items-center gap-1 rounded-full py-1.5 pl-3 pr-2 ${FREE_CLASS}`}>
            {plural(openDayCount, 'laus dagur', 'lausir dagar')}
            <ChevronRight className="h-4 w-4" />
          </span>
        </Link>
      )}
      <fieldset className="flex gap-2 xl:flex-col xl:gap-0">
        <legend className="sr-only">Sýna fjölskyldu</legend>
        <Chip pressed={value === null} onClick={() => onChange(null)}>
          Allir
        </Chip>
        {ownFirst.map((h) => (
          <Chip
            key={h.id}
            pressed={value === h.id}
            onClick={() => onChange(value === h.id ? null : h.id)}
          >
            <span
              className="h-2.5 w-2.5 rounded-full ring-1 ring-white"
              style={{ backgroundColor: h.color }}
            />
            {h.name}
            {h.id === currentHouseholdId && ' (þið)'}
          </Chip>
        ))}
      </fieldset>
    </div>
  )
}

function Chip({
  pressed,
  onClick,
  children,
}: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className="flex min-h-11 shrink-0 items-center text-sm font-medium"
    >
      <span
        className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 ${
          pressed ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-300 text-stone-800'
        }`}
      >
        {children}
      </span>
    </button>
  )
}
