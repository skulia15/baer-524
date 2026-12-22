import { BackLink } from '@/components/ui/back-link'

/** Shown when a notification points to something that was removed with its year's weeks */
export function Gone() {
  return (
    <div className="px-4 py-1">
      <div className="mb-2 flex items-center gap-1">
        <BackLink href="/tilkynningar" />
        <h1 className="font-semibold text-stone-900">Ekki lengur til</h1>
      </div>
      <p className="text-sm text-stone-700">
        Þetta var fjarlægt, líklega þegar vikum ársins var raðað upp á nýtt.
      </p>
    </div>
  )
}
