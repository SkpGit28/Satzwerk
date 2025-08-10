import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import * as Sentry from '@sentry/nextjs';

function runtimeBase(req: Request) {
  const envBase = process.env.NEXT_PUBLIC_BASE_URL;
  if (envBase) return envBase.replace(/\/$/, '');
  const host = req.headers.get('host') || 'localhost:3000';
  const protocol = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https';
  return `${protocol}://${host}`;
}

interface CookieKV { name: string; value: string; options?: any }
function parseRequestCookies(req: Request): CookieKV[] {
  const header = req.headers.get('cookie') || '';
  if (!header) return [];
  return header.split(';').map(p => p.trim()).filter(Boolean).map(p => {
    const idx = p.indexOf('=');
    if (idx === -1) return { name: p, value: '' };
    return { name: decodeURIComponent(p.slice(0, idx)), value: decodeURIComponent(p.slice(idx + 1)) };
  });
}

export async function GET(req: Request) {
  const base = runtimeBase(req);
  const url = new URL(req.url);
  const code = url.searchParams.get('code'); // Supabase magic link / signup code param
  const next = url.searchParams.get('next') || '/satzwerk';
  const mode = url.searchParams.get('mode') || '';
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';

  if (!code) {
    const r = NextResponse.redirect(`${base}/login?error=${encodeURIComponent('Invalid or missing link parameters.')}`);
    return r;
  }

  const incomingCookies = parseRequestCookies(req);
  const setCookies: CookieKV[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_OR_ANON_KEY!,
    {
      cookies: {
        getAll() { return incomingCookies; },
        setAll(cookies) { cookies.forEach(c => setCookies.push(c)); }
      }
    }
  );

  let authError: any = null;
  try {
    // Exchange code for session (works for magic link + signup confirmation)
    const { error } = await (supabase as any).auth.exchangeCodeForSession(code);
    if (error) authError = error;
  } catch (e: any) {
    authError = e;
  }

  if (authError) {
    let message = authError.message || 'Verification failed';
    if (/code challenge does not match/i.test(message)) message = 'This link was opened in a different browser or session. Please request a new link from the same browser.';
    if (/expired/i.test(message)) message = 'This link has expired. Please request a new one.';
    if (/already.*used|used token/i.test(message)) message = 'This link has already been used. Please request a new one.';
    if (/invalid/i.test(message)) message = 'Invalid or malformed link. Please request a new one.';
    Sentry.captureException(authError, { extra: { ip, mode, codePresent: !!code, query: url.searchParams.toString() } });
    const r = NextResponse.redirect(`${base}/login?error=${encodeURIComponent(message)}`);
    setCookies.forEach(c => r.cookies.set(c.name, c.value, c.options));
    return r;
  }

  Sentry.captureMessage('PKCE email link verified', { level: 'info', extra: { ip, mode, query: url.searchParams.toString() } });
  // Success: redirect to next with notice (signup vs login)
  const successMsg = mode === 'signup' ? 'Account verified. You are now logged in.' : 'Login verified.';
  const r = NextResponse.redirect(`${base}${next}?notice=${encodeURIComponent(successMsg)}`);
  setCookies.forEach(c => r.cookies.set(c.name, c.value, c.options));
  return r;
}
