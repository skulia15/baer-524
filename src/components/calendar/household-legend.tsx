import type { Household } from '@/types/db'

interface HouseholdLegendProps {
  households: Household[]
  currentHouseholdId: string
}

export function HouseholdLegend({ households, currentHouseholdId }: HouseholdLegendProps) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1 px-4 py-2 text-sm text-stone-700">
      {households.map((h) => (
        <div key={h.id} className="flex min-w-0 items-center gap-2">
          <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: h.color }} />
          <span className="truncate font-medium">
            {h.name}
            {h.id === currentHouseholdId && ' (þið)'}
          </span>
        </div>
      ))}
      <div className="col-span-2 flex items-center gap-2">
        <span
          className="h-3 w-8 shrink-0 rounded-full"
          style={{
            background:
              'repeating-linear-gradient(-45deg, #9ca3af, #9ca3af 3px, rgba(255,255,255,0.5) 3px, rgba(255,255,255,0.5) 6px)',
          }}
        />
        Sameiginleg vika (versló og vinnuvika)
      </div>
    </div>
  )
}
