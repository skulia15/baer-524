import type { Metadata } from 'next'
import Link from 'next/link'
import { authLinkClass } from '../auth-card'

export const metadata: Metadata = { title: 'Persónuvernd' }

const SECTIONS = [
  {
    title: 'Hvað er geymt',
    items: [
      'Nafn, netfang og fjölskylda, og símanúmer ef þú skráir það.',
      'Það sem þú gerir í appinu: dagar, beiðnir, skipti, skilaboð og innkaupalisti.',
      'Ef þú notar Google til að skrá þig inn fáum við nafn, netfang, prófílmynd og auðkenni Google-reikningsins. Við fáum hvorki lykilorðið þitt né aðgang að pósti, dagatali eða öðru hjá Google.',
    ],
  },
  {
    title: 'Til hvers',
    items: [
      'Eingöngu til að halda utan um bústaðinn: innskráningu, dagatal, beiðnir og tilkynningar í appinu og tölvupósti.',
      'Engar auglýsingar og engin vefmæling. Upplýsingar eru aldrei seldar.',
      'Vafrakökur eru aðeins notaðar til að halda þér innskráðum og muna stillingar.',
    ],
  },
  {
    title: 'Hverjir sjá upplýsingarnar',
    items: [
      'Aðeins þeir sem eru skráðir í appið, það er fjölskyldurnar sem eiga bústaðinn saman.',
      'Þjónustur sem appið keyrir á vinna með gögnin fyrir okkur: Supabase (gagnagrunnur og innskráning), Vercel (hýsing) og Resend (tölvupóstur).',
    ],
  },
  {
    title: 'Að breyta eða eyða',
    items: [
      'Þú breytir símanúmeri og lykilorði sjálf(ur) undir Stillingar.',
      'Umsjónarmaður appsins eyðir aðgangi þínum ef þú biður um það. Þá hverfa nafn, netfang og símanúmer, en bókanir fjölskyldunnar standa áfram án nafns þíns.',
      'Þú getur líka tekið aðgang appsins af Google-reikningnum þínum í stillingum hjá Google.',
    ],
  },
]

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-stone-100 px-6 py-8">
      <div className="mx-auto w-full max-w-lg">
        <p className="mb-1 text-sm font-medium text-stone-600">Bær 524</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-900">
          Persónuvernd
        </h1>
        <p className="mt-2 text-base text-stone-700">
          Bær 524 er lokað dagatal fyrir fjölskyldur sem deila sumarbústað. Aðeins þeir sem fá boð
          geta notað það.
        </p>
        <div className="mt-6 space-y-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
          {SECTIONS.map(({ title, items }) => (
            <section key={title}>
              <h2 className="mb-2 font-semibold text-stone-900">{title}</h2>
              <ul className="list-disc space-y-2 pl-5 text-base text-stone-700">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <section>
            <h2 className="mb-2 font-semibold text-stone-900">Spurningar</h2>
            <p className="text-base text-stone-700">
              Hafðu samband við umsjónarmann appsins. Netfangið birtist þegar þú skráir þig inn með
              Google og smellir á nafn appsins.
            </p>
          </section>
          <p className="text-sm text-stone-600">Síðast uppfært 22. desember 2026</p>
        </div>
        <Link href="/login" className={`mt-4 ${authLinkClass}`}>
          Opna Bæ 524
        </Link>
      </div>
    </div>
  )
}
