import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { CalendarGridView } from './calendar-grid-view'

const sigurjon = { id: 'S', house_id: 'H', name: 'Sigurjón', color: '#d82828' }

it('on 2 January shows today inside the last week of the previous rotation year', () => {
  const html = renderToStaticMarkup(
    <CalendarGridView
      year={2027}
      today="2027-01-02"
      weeks={[
        {
          id: 'w53',
          year_id: 'y26',
          year: 2026,
          week_number: 53,
          week_start: '2026-12-31',
          week_end: '2027-01-06',
          type: 'household',
          household_id: 'S',
        },
      ]}
      releases={[
        {
          id: 'r',
          week_allocation_id: 'w53',
          date: '2027-01-03',
          status: 'released',
          claimed_by_household_id: null,
        },
      ]}
      households={[sigurjon]}
      currentHouseholdId="S"
      plans={[]}
      approvedSwaps={[]}
      filter={null}
    />,
  )

  const today = html.match(/<a[^>]*aria-current="date"[^>]*>/)?.[0]
  expect(today).toContain('href="/dagatal/vika/53?ar=2026"')
  expect(today).toContain('laugardagur 2. janúar, í dag, Sigurjón, þín vika')
  expect(html).toContain('sunnudagur 3. janúar, Sigurjón, þín vika, laust')
  expect(html).toContain('föstudagur 1. janúar, Sigurjón, þín vika, liðinn, Nýársdagur')
  expect(html.match(/vika\/53\?ar=2026/g)).toHaveLength(6)
})

it('draws one bar per stay, named after whoever has the days', () => {
  const maggi = { id: 'M', house_id: 'H', name: 'Maggi', color: '#2060c8' }
  const claimed = (date: string) => ({
    id: date,
    week_allocation_id: 'w50',
    date,
    status: 'claimed' as const,
    claimed_by_household_id: 'M',
  })
  const html = renderToStaticMarkup(
    <CalendarGridView
      year={2026}
      today="2026-12-01"
      weeks={[
        {
          id: 'w50',
          year_id: 'y26',
          year: 2026,
          week_number: 50,
          week_start: '2026-12-10',
          week_end: '2026-12-16',
          type: 'household',
          household_id: 'S',
        },
      ]}
      releases={[claimed('2026-12-12'), claimed('2026-12-13')]}
      households={[sigurjon, maggi]}
      currentHouseholdId="M"
      plans={[]}
      approvedSwaps={[]}
      filter={null}
    />,
  )

  // Thu–Fri Sigurjón, Sat–Sun Maggi, then Mon–Wed Sigurjón on the next row
  const bars = [...html.matchAll(/style="width:(\d+)%"><span[^>]*>([^<]+)</g)]
  expect(bars.map(([, width, name]) => [name, width])).toEqual([
    ['Sigurjón', '200'],
    ['Maggi', '200'],
    ['Sigurjón', '300'],
  ])
})

it('in December carries on into January and marks confirmed days', () => {
  const week = {
    id: 'w53',
    year_id: 'y26',
    year: 2026,
    week_number: 53,
    week_start: '2026-12-31',
    week_end: '2027-01-06',
    type: 'household' as const,
    household_id: 'S',
  }
  const plan = (date: string) => ({ week_allocation_id: 'w53', date, household_id: 'S' })
  const html = renderToStaticMarkup(
    <CalendarGridView
      year={2026}
      today="2026-12-23"
      weeks={[week]}
      releases={[]}
      plans={[plan('2027-01-02'), plan('2027-01-03')]}
      households={[sigurjon]}
      currentHouseholdId="S"
      approvedSwaps={[]}
      filter={null}
    />,
  )

  expect(html).toContain('janúar 2027')
  expect(html).not.toContain('febrúar 2027') // no weeks there yet
  expect(html).toContain('laugardagur 2. janúar, Sigurjón, þín vika, staðfest')
  expect(html.match(/✓ Staðfest/g)).toHaveLength(1)
})
