interface ConfirmButtonsProps {
  question: string
  confirmLabel: string
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmButtons(props: ConfirmButtonsProps) {
  return (
    <div className="space-y-2">
      <output className="block text-sm text-stone-700">{props.question}</output>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={props.onCancel}
          disabled={props.busy}
          className="flex-1 rounded-xl border border-stone-300 py-3 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50"
        >
          Nei
        </button>
        <button
          type="button"
          onClick={props.onConfirm}
          disabled={props.busy}
          className="flex-1 rounded-xl bg-red-700 py-3 text-sm font-medium text-white transition-colors hover:bg-red-800 disabled:opacity-50"
        >
          {props.busy ? 'Vistar…' : props.confirmLabel}
        </button>
      </div>
    </div>
  )
}
