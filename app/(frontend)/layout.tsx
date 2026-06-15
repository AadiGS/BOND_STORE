import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Satyakii Finadvisors',
  description:
    'Bond catalog and information site for Satyakii Finadvisors LLP. Listed bonds, mutual funds, and other financial products. Information only.',
}

export default function FrontendLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  )
}
