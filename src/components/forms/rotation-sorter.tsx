'use client'

import type { Household } from '@/types/db'
import {
  type Announcements,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  type UniqueIdentifier,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'

interface RotationSorterProps {
  households: Household[]
  order: string[]
  onChange: (order: string[]) => void
}

function SortableItem({ household, index }: { household: Household; index: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: household.id,
    attributes: { roleDescription: 'raðanlegt atriði' },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    // Stops iOS from popping the link/copy menu on the long-press that starts a touch drag
    WebkitTouchCallout: 'none' as const,
  }

  // The whole row is the drag target: a tiny grip icon is too small to hit with a finger.
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`flex cursor-grab touch-manipulation select-none items-center gap-3 rounded-xl border bg-white px-3 py-3.5 active:cursor-grabbing ${
        isDragging ? 'relative z-10 border-green-600 shadow-lg' : 'border-stone-200 shadow-sm'
      }`}
    >
      <GripVertical className="h-5 w-5 shrink-0 text-stone-500" aria-hidden="true" />
      <span
        className="h-4 w-4 flex-shrink-0 rounded-full"
        style={{ backgroundColor: household.color }}
      />
      <span className="text-sm font-medium text-stone-800">
        {index + 1}. {household.name}
      </span>
    </div>
  )
}

export function RotationSorter({ households, order, onChange }: RotationSorterProps) {
  const sensors = useSensors(
    // Mouse + Touch rather than PointerSensor: on phones a pointer drag competes with page
    // scrolling and gets cancelled. A short press-and-hold starts the drag; a swipe still scrolls.
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const orderedHouseholds = order
    .map((id) => households.find((h) => h.id === id))
    .filter((h): h is Household => !!h)

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      const oldIndex = order.indexOf(active.id as string)
      const newIndex = order.indexOf(over.id as string)
      onChange(arrayMove(order, oldIndex, newIndex))
    }
  }

  const name = (id: UniqueIdentifier) => households.find((h) => h.id === id)?.name ?? ''
  const place = (id: UniqueIdentifier) => `sæti ${order.indexOf(id as string) + 1}`
  const announcements: Announcements = {
    onDragStart: ({ active }) => `${name(active.id)}: byrjað að færa, ${place(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${name(active.id)}: yfir ${place(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) => `${name(active.id)}: nú í ${place(over?.id ?? active.id)}.`,
    onDragCancel: ({ active }) => `Hætt við. ${name(active.id)}: áfram í ${place(active.id)}.`,
  }

  return (
    <DndContext
      id="rotation"
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'Ýttu á bilslá til að taka fjölskyldu upp, örvatakka til að færa hana og aftur á bilslá til að sleppa. Escape hættir við.',
        },
      }}
    >
      <SortableContext items={order} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2">
          {orderedHouseholds.map((household, index) => (
            <SortableItem key={household.id} household={household} index={index} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
