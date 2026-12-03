import { createServerClient } from '@supabase/ssr';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { cookies } from 'next/headers';

function envValue(name: string): string {
  try {
    const env = getCloudflareContext().env as Record<string, unknown>;
    const value = env[name];
    if (typeof value === 'string' && value.trim()) return value.trim();
  } catch {}
  return process.env[name]?.trim() || '';
}

export async function customerOAuthClient() {
  const url = envValue('SUPABASE_URL') || envValue('NEXT_PUBLIC_SUPABASE_URL');
  const key = envValue('SUPABASE_PUBLISHABLE_KEY') || envValue('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') || envValue('SUPABASE_ANON_KEY') || envValue('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  if (!url || !key) throw new Error('Customer authentication is not configured');

  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {}
      },
    },
  });
}
