// Where the reader left the calendar. Kept in memory only: it is for coming back from a
// week, not for the next time the app is opened.
let lastVisit: { year: number; scrollY: number } | null = null

export const getLastVisit = () => lastVisit
export const rememberVisit = (year: number) => {
  lastVisit = { year, scrollY: window.scrollY }
}
