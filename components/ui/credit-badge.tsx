'use client'

import { useState, useEffect } from 'react'
import { createSupabaseBrowser } from '@/app/lib/supabase'
import { Zap } from 'lucide-react'

export function CreditBadge() {
  const [credits, setCredits] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCredits()
  }, [])

  async function fetchCredits() {
    try {
      const supabase = createSupabaseBrowser()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', user.id)
        .single()

      if (error) throw error

      setCredits(data.credits)
    } catch (error) {
      console.error('Error fetching credits:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Zap className="h-4 w-4" />
        <span>...</span>
      </div>
    )
  }

  if (credits === null) return null

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-primary/10 text-primary">
      <Zap className="h-4 w-4 fill-current" />
      <span className="font-medium">{credits}</span>
    </div>
  )
}
