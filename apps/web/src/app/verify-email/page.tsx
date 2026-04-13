'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Shell } from '@/components/shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch } from '@/lib/api';

function VerifyInner() {
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus('err');
      setMsg('Missing token');
      return;
    }
    void (async () => {
      try {
        await apiFetch('/api/v1/auth/verify-email/confirm', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        setStatus('ok');
        setMsg('Email verified. You can sign in.');
      } catch (e) {
        setStatus('err');
        setMsg(e instanceof Error ? e.message : 'Verification failed');
      }
    })();
  }, [token]);

  return (
    <p className="text-sm">
      {status === 'idle' && 'Verifying…'}
      {status !== 'idle' && msg}
    </p>
  );
}

export default function VerifyEmailPage() {
  return (
    <Shell>
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle>Email verification</CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense>
            <VerifyInner />
          </Suspense>
        </CardContent>
      </Card>
    </Shell>
  );
}
