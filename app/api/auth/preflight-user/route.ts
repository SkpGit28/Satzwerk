import { NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';

// POST { email } -> { exists: boolean }
export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email required' }, { status: 400 });
    }
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    try {
      const resp = await fetch(
        `${url}/auth/v1/admin/users?email=${encodeURIComponent(email)}`,
        {
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
          cache: 'no-store',
        }
      );
      if (resp.status === 404) {
        return NextResponse.json({ exists: false });
      }
      if (!resp.ok) {
        const txt = await resp.text();
        Sentry.captureMessage(
          'Preflight lookup non-OK',
          {
            level: 'warning',
            extra: { status: resp.status, body: txt },
          }
        );
        return NextResponse.json({ error: 'Lookup failed' }, { status: 500 });
      }
      const data: any = await resp.json();
      // Supabase returns { users: [...] }. We only block magic signup if a CONFIRMED user with this email exists.
      const users: any[] = Array.isArray(data?.users) ? data.users : [];
      const confirmedUser = users.find(u => 
        u.email === email && !!(u.confirmed_at || u.email_confirmed_at)
      );
      return NextResponse.json({ exists: !!confirmedUser });
    } catch (e: any) {
      Sentry.captureException(e, { extra: { phase: 'fetch-admin-users' } });
      return NextResponse.json({ error: 'Lookup failed' }, { status: 500 });
    }
  } catch (e: any) {
    Sentry.captureException(e);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
