'use client'

import {
  addShoppingItem,
  deleteShoppingItem,
  markAsBought,
  unmarkAsBought,
} from '@/actions/shopping'
import { FormError, inputClass } from '@/components/ui/form-fields'
import { callAction } from '@/lib/call-action'
import { formatRelativeTime } from '@/lib/dates'
import type { ActionResult } from '@/lib/result'
import { Check, Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'

type ItemWithJoins = {
  id: string
  name: string
  bought_at: string | null
  reported_by_name: string | null
  bought_by_name: string | null
}

type LogEntry = {
  id: string
  action: 'added' | 'bought' | 'deleted'
  item_name: string
  created_at: string
  user_name: string | null
}

type Toast = {
  name: string
  text: string
  undoLabel: string
  undo: () => Promise<ActionResult>
}

const ACTION_LABEL: Record<LogEntry['action'], string> = {
  added: 'bætti við',
  bought: 'keypti',
  deleted: 'eyddi',
}

const TOAST_MS = 7000

const sectionTitleClass =
  'px-4 pt-3 pb-1 text-xs font-semibold uppercase tracking-wide text-stone-600'

/**
 * Runs an action and then reloads the list. `pending` lasts until the new list is on
 * screen, so a button cannot be pressed again on a row that is about to change.
 */
function useListAction(onError: (message: string) => void) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function run(action: () => Promise<ActionResult>, onSuccess?: () => void) {
    if (pending) return
    onError('')
    startTransition(async () => {
      const result = await callAction(action)
      // Updates after an await need their own transition to count towards `pending`
      startTransition(() => {
        if (result.error) return onError(result.error)
        onSuccess?.()
        router.refresh()
      })
    })
  }

  return [pending, run] as const
}

export function ShoppingListClient({ items, log }: { items: ItemWithJoins[]; log: LogEntry[] }) {
  const [newItem, setNewItem] = useState('')
  const [error, setError] = useState('')
  const [toast, setToast] = useState<Toast | null>(null)
  const [adding, runAdd] = useListAction(setError)
  const [undoing, runUndo] = useListAction(setError)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  const pending = items.filter((i) => !i.bought_at)
  const bought = items.filter((i) => i.bought_at)

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (newItem.trim())
      runAdd(
        () => addShoppingItem(newItem),
        () => setNewItem(''),
      )
  }

  function handleUndo() {
    if (!toast) return
    setToast(null)
    runUndo(toast.undo)
  }

  return (
    <div className={toast ? 'pb-20' : undefined}>
      <form onSubmit={handleAdd} className="flex gap-2 border-b border-stone-100 px-4 py-3">
        <input
          type="text"
          aria-label="Hvað vantar?"
          placeholder="Hvað vantar?"
          enterKeyHint="done"
          autoComplete="off"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          className={inputClass}
        />
        <button
          type="submit"
          disabled={adding || !newItem.trim()}
          className="min-h-11 shrink-0 rounded-lg bg-green-700 px-4 text-sm font-medium text-white transition-colors hover:bg-green-800 disabled:opacity-50"
        >
          {adding ? 'Bætir við…' : 'Bæta við'}
        </button>
      </form>

      {error && (
        <div className="mx-4 mt-2">
          <FormError>{error}</FormError>
        </div>
      )}

      {items.length === 0 && (
        <p className="px-4 py-8 text-center text-sm text-stone-600">Ekkert á listanum</p>
      )}

      {pending.length > 0 && (
        <section>
          <h2 className={sectionTitleClass}>Vantar</h2>
          <ul className="divide-y divide-stone-100">
            {pending.map((item) => (
              <ItemRow key={item.id} item={item} onError={setError} onDone={setToast} />
            ))}
          </ul>
        </section>
      )}

      {bought.length > 0 && (
        <section className="mt-2">
          <h2 className={sectionTitleClass}>Keypt</h2>
          <ul className="divide-y divide-stone-100">
            {bought.map((item) => (
              <ItemRow key={item.id} item={item} onError={setError} onDone={setToast} />
            ))}
          </ul>
        </section>
      )}

      {log.length > 0 && (
        <section className="mt-4 border-t border-stone-100">
          <h2 className={sectionTitleClass}>Saga</h2>
          <ul className="divide-y divide-stone-50">
            {log.map((entry) => (
              <li key={entry.id} className="flex items-baseline justify-between gap-3 px-4 py-2">
                <p className="min-w-0 wrap-anywhere text-sm text-stone-700">
                  <span className="font-medium">{entry.user_name ?? 'Fyrrverandi notandi'}</span>{' '}
                  {ACTION_LABEL[entry.action]} <span className="italic">{entry.item_name}</span>
                </p>
                <p className="shrink-0 text-xs text-stone-600" suppressHydrationWarning>
                  {formatRelativeTime(entry.created_at)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Always in the page: a live region added together with its text is often not read out */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 mx-auto max-w-[430px] px-4 md:bottom-6 md:left-52"
      >
        {toast && (
          <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-lg bg-stone-800 py-1 pl-4 pr-1 text-sm text-white shadow-lg">
            <p className="line-clamp-2 min-w-0 wrap-anywhere">
              <span className="font-medium">{toast.name}</span> {toast.text}
            </p>
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoing}
              className="min-h-11 shrink-0 rounded-md px-3 font-semibold text-green-300 hover:text-green-200"
            >
              {toast.undoLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function ItemRow({
  item,
  onError,
  onDone,
}: {
  item: ItemWithJoins
  onError: (message: string) => void
  onDone: (toast: Toast) => void
}) {
  const [pending, run] = useListAction(onError)
  const { id, name, bought_at, bought_by_name, reported_by_name } = item

  function handleBought() {
    run(
      () => markAsBought(id),
      () =>
        onDone({ name, text: 'keypt', undoLabel: 'Afturkalla', undo: () => unmarkAsBought(id) }),
    )
  }

  // Deleted right away, so it holds even if the page is closed; undoing adds it again
  function handleDelete() {
    run(
      () => deleteShoppingItem(id),
      () =>
        onDone({
          name,
          text: 'eytt',
          undoLabel: 'Setja aftur á listann',
          undo: () => addShoppingItem(name),
        }),
    )
  }

  return (
    <li className={`flex items-center gap-2 py-2 pl-4 pr-2 ${pending ? 'opacity-50' : ''}`}>
      <div className="min-w-0 flex-1 wrap-anywhere">
        <p
          className={`text-sm ${bought_at ? 'text-stone-600 line-through' : 'font-medium text-stone-900'}`}
        >
          {name}
        </p>
        {bought_at ? (
          <p className="text-xs text-stone-600" suppressHydrationWarning>
            {bought_by_name && `Keypt af: ${bought_by_name} · `}
            {formatRelativeTime(bought_at)}
          </p>
        ) : (
          reported_by_name && (
            <p className="text-xs text-stone-600">Tilkynnt af: {reported_by_name}</p>
          )
        )}
      </div>
      {!bought_at && (
        <button
          type="button"
          onClick={handleBought}
          disabled={pending}
          aria-label={`Merkja keypt: ${name}`}
          title="Merkja keypt"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 transition-colors hover:border-green-700 hover:text-green-700"
        >
          <Check className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        aria-label={`Eyða: ${name}`}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-stone-600 transition-colors hover:bg-stone-100"
      >
        <Trash2 className="h-5 w-5" aria-hidden="true" />
      </button>
    </li>
  )
}
