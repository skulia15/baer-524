export type ViewMode = 'list' | 'grid'

export const VIEW_COOKIE = 'calendar_view'

export const parseViewMode = (value: string | undefined): ViewMode =>
  value === 'list' ? 'list' : 'grid'
