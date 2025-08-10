"use client";
import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function LegacyEmailConfirmedRedirect() {
  const router = useRouter();
  const params = useSearchParams();
  useEffect(() => {
    // Preserve any existing code/token params if needed, but main goal: push login banner
    const qp = params.toString();
    const suffix = qp ? `&${qp}` : '';
    router.replace(`/login?email_confirmed=1`);
  }, [router, params]);
  return null;
}
