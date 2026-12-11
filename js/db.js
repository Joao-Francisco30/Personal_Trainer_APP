import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

// `supabase` is the global loaded by the script tag in index.html
export const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
