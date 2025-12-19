'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createSupabaseBrowser } from '@/app/lib/supabase'
import { Menu, X } from 'lucide-react'

interface HeaderProps {
  user?: { email?: string; full_name?: string } | null
}

export function Header({ user }: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const router = useRouter()
  const supabase = createSupabaseBrowser()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
        {/* Logo */}
        <Link
          href={user ? '/dashboard' : '/'}
          className="text-xl font-bold text-foreground hover:opacity-80 transition-opacity"
        >
          <span className="bg-gradient-to-r from-[#F5D563] to-[#FFD700] bg-clip-text text-transparent">
            VIBD AI
          </span>
        </Link>

        {/* Desktop Navigation */}
        {user && (
          <nav className="hidden md:flex items-center gap-8">
            <Link
              href="/dashboard"
              className="text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/chat"
              className="text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors"
            >
              Chat
            </Link>
            <Link
              href="/projects"
              className="text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors"
            >
              Projects
            </Link>
            <Link
              href="/settings"
              className="text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors"
            >
              Settings
            </Link>
          </nav>
        )}

        {/* User Menu */}
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <span className="hidden sm:block text-sm text-foreground-secondary">
                {user.full_name || user.email}
              </span>
              <button
                onClick={handleSignOut}
                className="px-4 py-2 text-sm font-medium bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
              >
                Sign Out
              </button>

              {/* Mobile menu button */}
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="md:hidden p-2 text-foreground-secondary hover:text-foreground transition-colors"
                aria-label="Toggle menu"
              >
                {isMenuOpen ? (
                  <X className="w-6 h-6" />
                ) : (
                  <Menu className="w-6 h-6" />
                )}
              </button>
            </>
          ) : (
            <div className="flex gap-3">
              <Link
                href="/login"
                className="px-4 py-2 text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="px-4 py-2 text-sm font-medium bg-[#F5D563] text-black rounded-lg hover:bg-[#FFD700] transition-colors"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {user && isMenuOpen && (
        <div className="md:hidden bg-background-secondary/95 backdrop-blur-xl border-t border-border">
          <nav className="flex flex-col px-4 py-4 gap-4">
            <Link
              href="/dashboard"
              onClick={() => setIsMenuOpen(false)}
              className="text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors py-2"
            >
              Dashboard
            </Link>
            <Link
              href="/chat"
              onClick={() => setIsMenuOpen(false)}
              className="text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors py-2"
            >
              Chat
            </Link>
            <Link
              href="/projects"
              onClick={() => setIsMenuOpen(false)}
              className="text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors py-2"
            >
              Projects
            </Link>
            <Link
              href="/settings"
              onClick={() => setIsMenuOpen(false)}
              className="text-sm font-medium text-foreground-secondary hover:text-foreground transition-colors py-2"
            >
              Settings
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
