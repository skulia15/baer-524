import type { Metadata } from 'next'
import { Crimson_Pro, DM_Sans } from 'next/font/google'
import './globals.css'

const display = Crimson_Pro({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-crimson',
})
const sans = DM_Sans({ subsets: ['latin'], variable: '--font-dm-sans' })

export const metadata: Metadata = {
  title: { default: 'Bær 524', template: '%s · Bær 524' },
  description: 'Bæjardagatal',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="is" className={`${display.variable} ${sans.variable}`}>
      <body className="bg-white text-gray-900 antialiased">{children}</body>
    </html>
  )
}
