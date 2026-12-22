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
      approvedSwaps={[]}
    />,
  )

  const today = html.match(/<a[^>]*aria-current="date"[^>]*>/)?.[0]
  expect(today).toContain('href="/dagatal/vika/53?ar=2026"')
  expect(today).toContain('laugardagur 2. janúar, í dag, Sigurjón, þín vika')
  expect(html).toContain('sunnudagur 3. janúar, Sigurjón, þín vika, laust')
  expect(html).toContain('föstudagur 1. janúar, Sigurjón, þín vika, liðinn, Nýársdagur')
  expect(html.match(/vika\/53\?ar=2026/g)).toHaveLength(6)
})
