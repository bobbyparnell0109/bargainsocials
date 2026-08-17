import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { CategoryRow } from '@/lib/database.types'

let cache: CategoryRow[] | null = null

/** Categories barely change, so the first fetch is shared across the session. */
export function useCategories() {
  const [categories, setCategories] = useState<CategoryRow[]>(cache ?? [])
  const [loading, setLoading] = useState(cache === null)

  useEffect(() => {
    if (cache) return

    let active = true

    supabase
      .from('categories')
      .select('*')
      .order('name')
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          console.error('Failed to load categories', error)
        } else if (data) {
          cache = data
          setCategories(data)
        }
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return { categories, loading }
}
