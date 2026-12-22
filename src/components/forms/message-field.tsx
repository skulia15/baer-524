interface MessageFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
}

export function MessageField({ id, label, value, onChange }: MessageFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-stone-700">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        className="w-full rounded-xl border border-stone-300 px-3 py-2 text-stone-900 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
      />
    </div>
  )
}
