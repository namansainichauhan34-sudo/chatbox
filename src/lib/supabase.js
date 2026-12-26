import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

const validUrl = (() => {
  try {
    const parsedUrl = new URL(url)
    return parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:'
  } catch {
    return false
  }
})()
const isPlaceholder = url === 'https://your-project.supabase.co' || key === 'your-anon-key'

export const isSupabaseConfigured = Boolean(validUrl && key && !isPlaceholder)
export const supabase = isSupabaseConfigured ? createClient(url, key) : null
