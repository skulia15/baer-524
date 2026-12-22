'use client'

import type { ProfileWithHousehold } from '@/actions/admin'
import {
  adminCreateUser,
  adminDeleteUser,
  adminSendTestEmail,
  adminUpdateEmail,
  adminUpdateHousehold,
  adminUpdatePassword,
  adminUpdatePhone,
  adminUpdateRole,
} from '@/actions/admin'
import { adminGenerateInviteLink } from '@/actions/invite'
import { CopyButton } from '@/components/ui/copy-button'
import {
  FormError,
  PasswordField,
  PasswordInput,
  TextField,
  inputClass,
  labelClass,
} from '@/components/ui/form-fields'
import { PageHeader } from '@/components/ui/page-header'
import { useBanner } from '@/hooks/use-banner'
import { callAction } from '@/lib/call-action'
import { MIN_PASSWORD } from '@/lib/credentials'
import type { ActionResult } from '@/lib/result'
import type { Household } from '@/types/db'
import { ChevronDown } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type ReactNode, useId, useState } from 'react'

const darkButtonClass =
  'min-h-11 shrink-0 rounded-lg bg-stone-800 px-4 text-sm font-medium text-white disabled:opacity-50'
const lightButtonClass =
  'min-h-11 shrink-0 rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 disabled:opacity-50'

const ROLES = [
  { value: 'member', label: 'Fjölskyldumeðlimur' },
  { value: 'head', label: 'Eigandi' },
]

type Option = { value: string; label: string }

export function AdminClient({
  currentUserId,
  profiles,
  households,
}: { currentUserId: string; profiles: ProfileWithHousehold[]; households: Household[] }) {
  const router = useRouter()
  const { showBanner } = useBanner()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const familyOptions = households.map((h) => ({ value: h.id, label: h.name }))

  function handleChanged(message: string) {
    showBanner(message)
    router.refresh()
  }

  return (
    <div className="px-4 py-4">
      <PageHeader title="Stjórnun" back="/stillingar">
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          aria-expanded={showCreate}
          className={`ml-auto ${darkButtonClass}`}
        >
          {showCreate ? 'Loka' : 'Nýr notandi'}
        </button>
      </PageHeader>

      {showCreate && (
        <CreateUserForm
          familyOptions={familyOptions}
          onSuccess={(name) => {
            setShowCreate(false)
            handleChanged(`Notandi búinn til: ${name}`)
          }}
        />
      )}

      <h2 className="mb-2 font-semibold text-stone-800">Notendur</h2>
      <ul className="mb-6 divide-y divide-stone-100 rounded-xl border border-stone-200">
        {profiles.map((p) => {
          const expanded = expandedId === p.id
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-expanded={expanded}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-stone-50"
                onClick={() => setExpandedId(expanded ? null : p.id)}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: p.household?.color }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block wrap-anywhere font-medium text-stone-900">{p.name}</span>
                  <span className="block wrap-anywhere text-sm text-stone-600">{p.email}</span>
                  <span className="block text-sm text-stone-600">
                    {p.household?.name} · {ROLES.find((r) => r.value === p.role)?.label}
                  </span>
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-stone-500 ${expanded ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
              {expanded && (
                <UserEditPanel
                  user={p}
                  isSelf={p.id === currentUserId}
                  familyOptions={familyOptions}
                  onChanged={handleChanged}
                />
              )}
            </li>
          )
        })}
      </ul>

      <InviteSection familyOptions={familyOptions} />
      <TestEmail />
    </div>
  )
}

function Select({
  label,
  options,
  ...select
}: { label: string; options: Option[] } & React.ComponentProps<'select'>) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select id={id} {...select} className={inputClass}>
        <Options options={options} />
      </select>
    </div>
  )
}

function Options({ options }: { options: Option[] }) {
  return options.map((o) => (
    <option key={o.value} value={o.value}>
      {o.label}
    </option>
  ))
}

function TestEmail() {
  const [result, setResult] = useState<ActionResult | null>(null)
  const [pending, setPending] = useState(false)

  async function handleClick() {
    setResult(null)
    setPending(true)
    setResult(await callAction(adminSendTestEmail))
    setPending(false)
  }

  return (
    <section className="rounded-xl border border-stone-200 p-4">
      <h2 className="mb-1 font-semibold text-stone-800">Tölvupóstur</h2>
      <p className="mb-3 text-sm text-stone-600">Sendir prófunarpóst á netfangið þitt.</p>
      <button type="button" onClick={handleClick} disabled={pending} className={lightButtonClass}>
        {pending ? 'Sendir…' : 'Prófa tölvupóst'}
      </button>
      {result?.success && <output className="block mt-2 text-sm text-green-700">Sent</output>}
      {result?.error && (
        <div className="mt-2">
          <FormError>Póstur fór ekki: {result.error}</FormError>
        </div>
      )}
    </section>
  )
}

function InviteSection({ familyOptions }: { familyOptions: Option[] }) {
  const [householdId, setHouseholdId] = useState(familyOptions[0]?.value ?? '')
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleGenerate() {
    setUrl('')
    setError('')
    setPending(true)
    const result = await callAction(() => adminGenerateInviteLink(householdId))
    setPending(false)
    if (result.error) setError(result.error)
    else if ('url' in result) setUrl(result.url ?? '')
  }

  return (
    <section className="mb-6 rounded-xl border border-stone-200 p-4">
      <h2 className="mb-1 font-semibold text-stone-800">Boðshlekkur</h2>
      <p className="mb-3 text-sm text-stone-600">Gildir í 7 daga og aðeins fyrir einn.</p>
      <div className="space-y-3">
        <Select
          label="Fjölskylda"
          options={familyOptions}
          value={householdId}
          disabled={pending}
          onChange={(e) => {
            setHouseholdId(e.target.value)
            setUrl('')
            setError('')
          }}
        />
        <button
          type="button"
          onClick={handleGenerate}
          disabled={pending}
          className="min-h-11 w-full rounded-lg bg-green-700 px-4 text-sm font-medium text-white disabled:opacity-50"
        >
          {pending ? 'Býr til…' : 'Búa til boðshlekk'}
        </button>
        <FormError>{error}</FormError>
        {url && (
          <>
            <p className="break-all rounded-lg border border-stone-200 bg-stone-50 p-3 text-sm text-stone-700">
              {url}
            </p>
            <CopyButton text={url} label="Afrita hlekk" />
          </>
        )}
      </div>
    </section>
  )
}

function CreateUserForm({
  familyOptions,
  onSuccess,
}: { familyOptions: Option[]; onSuccess: (name: string) => void }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const value = (key: string) => fd.get(key) as string
    setError('')
    setPending(true)
    const result = await callAction(() =>
      adminCreateUser(
        value('name'),
        value('email'),
        value('password'),
        value('householdId'),
        value('role') as 'head' | 'member',
      ),
    )
    setPending(false)
    if (result.error) setError(result.error)
    else onSuccess(value('name'))
  }

  return (
    <form onSubmit={handleSubmit} className="mb-6 space-y-3 rounded-xl border border-stone-200 p-4">
      <h2 className="font-semibold text-stone-800">Nýr notandi</h2>
      <TextField label="Nafn" name="name" autoComplete="off" required />
      <TextField label="Netfang" name="email" type="email" autoComplete="off" required />
      <PasswordField
        label="Lykilorð"
        name="password"
        autoComplete="new-password"
        hint
        required
        minLength={MIN_PASSWORD}
      />
      <Select label="Fjölskylda" name="householdId" options={familyOptions} />
      <Select label="Hlutverk" name="role" options={ROLES} />
      <FormError>{error}</FormError>
      <button type="submit" disabled={pending} className={`w-full ${darkButtonClass}`}>
        {pending ? 'Býr til…' : 'Búa til notanda'}
      </button>
    </form>
  )
}

function UserEditPanel({
  user,
  isSelf,
  familyOptions,
  onChanged,
}: {
  user: ProfileWithHousehold
  isSelf: boolean
  familyOptions: Option[]
  onChanged: (message: string) => void
}) {
  const saved = () => onChanged(`Vistað: ${user.name}`)

  return (
    <div className="space-y-4 border-t border-stone-100 bg-stone-50 px-4 py-5">
      <EditRow
        label="Netfang"
        initialValue={user.email}
        onSave={(v) => adminUpdateEmail(user.id, v)}
        onSaved={saved}
      >
        {(field) => <input type="email" autoComplete="off" {...field} className={inputClass} />}
      </EditRow>
      <EditRow
        label={`Nýtt lykilorð (minnst ${MIN_PASSWORD} stafir)`}
        initialValue=""
        clearAfterSave
        onSave={(v) => adminUpdatePassword(user.id, v)}
        onSaved={saved}
      >
        {(field) => <PasswordInput autoComplete="new-password" {...field} />}
      </EditRow>
      <EditRow
        label="Símanúmer"
        initialValue={user.phone ?? ''}
        onSave={(v) => adminUpdatePhone(user.id, v)}
        onSaved={saved}
      >
        {(field) => (
          <input
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="555 1234"
            {...field}
            className={inputClass}
          />
        )}
      </EditRow>
      <EditRow
        label="Fjölskylda"
        initialValue={user.household_id}
        onSave={(v) => adminUpdateHousehold(user.id, v)}
        onSaved={saved}
      >
        {(field) => (
          <select {...field} className={inputClass}>
            <Options options={familyOptions} />
          </select>
        )}
      </EditRow>
      <EditRow
        label="Hlutverk"
        initialValue={user.role}
        onSave={(v) => adminUpdateRole(user.id, v as 'head' | 'member')}
        onSaved={saved}
      >
        {(field) => (
          <select {...field} className={inputClass}>
            <Options options={ROLES} />
          </select>
        )}
      </EditRow>
      {!isSelf && <DeleteUser user={user} onDeleted={() => onChanged(`Eytt: ${user.name}`)} />}
    </div>
  )
}

function DeleteUser({ user, onDeleted }: { user: ProfileWithHousehold; onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setError('')
    setPending(true)
    const result = await callAction(() => adminDeleteUser(user.id))
    setPending(false)
    if (result.error) setError(result.error)
    else onDeleted()
  }

  return (
    <div className="space-y-3 border-t border-stone-200 pt-4">
      {confirming ? (
        <>
          <p className="font-medium text-stone-900">Eyða {user.name}?</p>
          <p className="text-sm text-stone-600">
            Aðgangurinn hverfur strax. Beiðnir og skipti sem notandinn sendi haldast.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={handleDelete}
              className="min-h-11 rounded-lg bg-red-700 px-4 text-sm font-medium text-white disabled:opacity-50"
            >
              {pending ? 'Eyðir…' : 'Já, eyða'}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirming(false)}
              className={lightButtonClass}
            >
              Hætta við
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="min-h-11 rounded-lg border border-red-200 bg-white px-4 text-sm font-medium text-red-700 hover:bg-red-50"
        >
          Eyða notanda
        </button>
      )}
      <FormError>{error}</FormError>
    </div>
  )
}

/** One setting with its own save button */
function EditRow({
  label,
  initialValue,
  clearAfterSave,
  onSave,
  onSaved,
  children,
}: {
  label: string
  initialValue: string
  clearAfterSave?: boolean
  onSave: (value: string) => Promise<ActionResult>
  onSaved: () => void
  children: (field: {
    id: string
    value: string
    onChange: (e: { target: { value: string } }) => void
  }) => ReactNode
}) {
  const id = useId()
  const [value, setValue] = useState(initialValue)
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<ActionResult | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setResult(null)
    setPending(true)
    const res = await callAction(() => onSave(value))
    setPending(false)
    setResult(res)
    if (res.error) return
    if (clearAfterSave) setValue('')
    onSaved()
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="flex gap-2">
        {children({
          id,
          value,
          onChange: (e) => {
            setValue(e.target.value)
            setResult(null)
          },
        })}
        <button
          type="submit"
          disabled={pending || value === initialValue}
          aria-label={`Vista: ${label}`}
          className={darkButtonClass}
        >
          {pending ? 'Vistar…' : 'Vista'}
        </button>
      </div>
      {result?.success && <output className="block mt-1 text-sm text-green-700">Vistað</output>}
      {result?.error && (
        <div className="mt-2">
          <FormError>{result.error}</FormError>
        </div>
      )}
    </form>
  )
}
