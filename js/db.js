import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { toast } from './utils.js';

// Wraps every request so the PT always sees "Saved" or an error message.
async function notifyingFetch(url, opts = {}) {
  const u = String(url), method = (opts.method || 'GET').toUpperCase();
  try {
    const res = await fetch(url, opts);
    if (!res.ok && !u.includes('/auth/')) toast('Something went wrong. Please try again.', true);
    else if (res.ok && method !== 'GET' && method !== 'HEAD' && u.includes('/rest/v1/')) toast('Saved');
    return res;
  } catch (e) {
    toast('Network problem. Your last change may not have been saved.', true);
    throw e;
  }
}

// `supabase` is the global loaded by the script tag in index.html
export const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { fetch: notifyingFetch } });
