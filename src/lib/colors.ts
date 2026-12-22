import type { CSSProperties } from 'react'

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: Number.parseInt(result[1], 16),
        g: Number.parseInt(result[2], 16),
        b: Number.parseInt(result[3], 16),
      }
    : null
}

/** Black or white, whichever is easier to read on `hex` (WCAG relative luminance) */
function getContrastColor(hex: string): string {
  const rgb = hexToRgb(hex)
  if (!rgb) return '#000000'
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((c) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000000' : '#ffffff'
}

export function getHouseholdStyle(color: string): CSSProperties {
  return {
    backgroundColor: color,
    color: getContrastColor(color),
  }
}

export function getHouseholdSharedStyle(color: string): CSSProperties {
  const rgb = hexToRgb(color)
  const base = rgb ? `rgba(${rgb.r},${rgb.g},${rgb.b},0.18)` : 'rgba(156,163,175,0.18)'
  const stripe = rgb ? `rgba(${rgb.r},${rgb.g},${rgb.b},0.06)` : 'rgba(156,163,175,0.06)'
  return {
    background: `repeating-linear-gradient(-45deg, ${base}, ${base} 10px, ${stripe} 10px, ${stripe} 14px)`,
    backgroundColor: '#ffffff',
    color: '#1c1917',
  }
}

export function getHouseholdFadedStyle(color: string): CSSProperties {
  const rgb = hexToRgb(color)
  if (!rgb) return { backgroundColor: color, color: '#000000', opacity: 0.33 }
  return {
    backgroundColor: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.33)`,
    color: color,
  }
}

/** The household's colour as a pale background, for dark text */
export function getHouseholdTint(color: string, alpha: number): string {
  const rgb = hexToRgb(color)
  return rgb ? `rgba(${rgb.r},${rgb.g},${rgb.b},${alpha})` : '#f5f5f4'
}

/** Free days look the same everywhere: a green dashed outline */
export const FREE_CLASS = 'border border-dashed border-green-700 bg-white text-green-800'
