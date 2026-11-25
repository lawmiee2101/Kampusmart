// Connects the website to our Supabase database. Every file that reads or saves data imports from here.
import { createClient } from '@supabase/supabase-js'

// The project's address and public key come from .env.local (NEXT_PUBLIC_ means the browser can see them).
// The anon key is safe to show: the RLS rules in Supabase decide what each user may actually read or change.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// One shared client used for login (supabase.auth) and for the tables (supabase.from("products")...)
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// NEXT_PUBLIC_DATA_MODE=local runs the offline demo: data is saved in the browser (localStorage) instead of Supabase,
// so the prototype still works with no Wi-Fi during the presentation.
export const isLocalMode = process.env.NEXT_PUBLIC_DATA_MODE === 'local'