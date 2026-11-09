import { createClient } from '@supabase/supabase-js'

// Түлхүүрүүдийг .env файлаас уншина (кодонд шууд бичихгүй).
// Энд зөвхөн anon (public) түлхүүр байна. Хамгаалалтыг RLS хариуцна.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('.env файлд VITE_SUPABASE_URL болон VITE_SUPABASE_ANON_KEY бичнэ үү')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
