import type { ViewMode } from './view-mode'

// Where the reader left the calendar. Kept in memory only: it is for coming back from a
// week, not for the next time the app is opened.
interface Visit {
  year: number
  view: ViewMode
  scrollY: number
  /** Household picked in the filter; null shows everyone */
  filter: string | null
}

let lastVisit: Visit | null = null

export const getLastVisit = () => lastVisit
export const rememberVisit = (visit: Omit<Visit, 'scrollY'>) => {
  lastVisit = { ...visit, scrollY: window.scrollY }
}
