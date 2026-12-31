import type { Metadata } from 'next'
import { Familjen_Grotesk, Modak } from 'next/font/google'
import './globals.css'

const familjen = Familjen_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-familjen' })
const modak = Modak({ subsets: ['latin', 'latin-ext'], weight: '400', variable: '--font-modak' })

export const metadata: Metadata = {
  title: 'Dry by Friday Painting: quote follow-up demo',
  description: 'A demo with an invented painting company. 25 quotes, three messages at most, and the owner approves each one.',
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA" className={`${familjen.variable} ${modak.variable}`}>
      <body>{children}</body>
    </html>
  )
}
