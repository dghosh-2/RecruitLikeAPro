import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const supabaseAdmin = supabaseServiceKey 
  ? createClient(supabaseUrl, supabaseServiceKey)
  : supabase;

export type User = {
  id: string;
  email: string;
  name: string | null;
  google_access_token: string | null;
  google_refresh_token: string | null;
  google_token_expiry: string | null;
  job_type_preference: 'fulltime' | 'intern' | 'both';
  spreadsheet_id: string | null;
  onboarding_complete: boolean;
  created_at: string;
  updated_at: string;
};

export type Industry = {
  id: string;
  user_id: string;
  name: string;
  sheet_tab_id: number | null;
  position: number;
  created_at: string;
};

export type Company = {
  id: string;
  user_id: string;
  industry_id: string | null;
  name: string;
  careers_url: string;
  last_scanned_at: string | null;
  created_at: string;
};

export type Job = {
  id: string;
  company_id: string;
  title: string;
  url: string | null;
  job_type: 'fulltime' | 'intern' | 'unknown';
  is_new: boolean;
  is_selected: boolean;
  application_status: 'not_applied' | 'applied' | 'rejected' | 'interviewing' | 'offer' | 'accepted' | 'declined';
  interview_status: string | null;
  notes: string | null;
  first_seen_at: string;
  sheet_row_index: number | null;
  created_at: string;
  updated_at: string;
};
