import type { Metadata } from 'next'
import Link from 'next/link'
import { ClerkProvider, Show, SignInButton, SignUpButton, UserButton } from '@clerk/nextjs'
import { ArrowUpRight, ShieldCheck } from 'lucide-react'
import { Geist, Geist_Mono } from 'next/font/google'
import { Suspense } from 'react'
import { buttonVariants } from '@/components/ui/button'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Clearline | SaaS security, made clearer',
  description:
    'Get a clearer view of your SaaS security posture. Find risky access, close security gaps, and move forward with confidence.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ClerkProvider>
          <header
            id="top"
            className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur"
          >
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-5 px-6 sm:px-10 lg:px-12">
              <Link href="/" className="inline-flex shrink-0 items-center gap-2.5" aria-label="Clearline home">
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <ShieldCheck aria-hidden="true" className="size-5" />
                </span>
                <span className="text-lg font-semibold tracking-tight text-foreground">
                  Clearline
                </span>
              </Link>
              <nav
                aria-label="Main navigation"
                className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex"
              >
                <Link className="transition-colors hover:text-foreground" href="/#features">
                  Platform
                </Link>
                <Link className="transition-colors hover:text-foreground" href="/#how-it-works">
                  How it works
                </Link>
              </nav>
              <div className="flex shrink-0 items-center gap-3">
                <Suspense>
                  <Show when="signed-out">
                    <SignInButton>
                      <button className="hidden rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex">
                        Sign in
                      </button>
                    </SignInButton>
                    <SignUpButton>
                      <button
                        className={buttonVariants({
                          className: 'h-10 rounded-full px-4',
                        })}
                      >
                        Get started
                        <ArrowUpRight aria-hidden="true" data-icon="inline-end" />
                      </button>
                    </SignUpButton>
                  </Show>
                  <Show when="signed-in">
                    <UserButton />
                  </Show>
                </Suspense>
              </div>
            </div>
          </header>
          {children}
        </ClerkProvider>
      </body>
    </html>
  )
}