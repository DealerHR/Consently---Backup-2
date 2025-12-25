import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey || supabaseUrl === 'your_supabase_url_here' || supabaseAnonKey === 'your_supabase_anon_key_here') {
  throw new Error('Missing Supabase environment variables. Please set up your Supabase connection.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Authentication helper functions
export const signInWithEmail = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  return { data, error }
}

export const signOut = async () => {
  const { error } = await supabase.auth.signOut()
  return { error }
}

export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser()
  return { user, error }
}

export const getSession = async () => {
  const { data: { session }, error } = await supabase.auth.getSession()
  return { session, error }
}
export interface ConsentRecord {
  id?: string
  full_name_aadhar: string
  aadhar_card_number: string
  mobile_number_aadhar: string
  employee_id: string
  dealership_name: string
  dealership_city: string
  omnicard_registered: boolean
  consent_given: boolean
  incentive_terms_consent_given: boolean
  terms_version: string
  ip_address?: string
  user_agent?: string
  consent_timestamp: string
  created_at?: string
  signature_image_url?: string
}