'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LuponRedirect() {
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(data => {
      if (data.user) {
        router.push('/dashboard');
      } else {
        router.push('/login');
      }
    });
  }, [router]);

  return <div className="flex items-center justify-center p-12 text-slate-500">Redirecting...</div>;
}
