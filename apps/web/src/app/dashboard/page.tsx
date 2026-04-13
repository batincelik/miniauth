'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch, clearStoredTokens, getStoredTokens } from '@/lib/api';

interface Me {
  id: string;
  email: string;
  status: string;
  emailVerifiedAt: string | null;
  roles: string[];
}

export default function DashboardPage() {
  const { access } = getStoredTokens();
  const [me, setMe] = useState<Me | null>(null);
  const [sessions, setSessions] = useState<
    { id: string; ipAddress: string | null; userAgent: string | null; isCurrent: boolean }[]
  >([]);
  const [history, setHistory] = useState<{ id: string; result: string; createdAt: string }[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');

  useEffect(() => {
    if (!access) {
      setErr('Not signed in');
      return;
    }
    void (async () => {
      try {
        const m = await apiFetch<{ success: true; data: Me }>('/api/v1/auth/me', { accessToken: access });
        setMe(m.data);
        const s = await apiFetch<{
          success: true;
          data: { items: { id: string; ipAddress: string | null; userAgent: string | null; isCurrent: boolean }[] };
        }>('/api/v1/sessions', { accessToken: access });
        setSessions(s.data.items);
        const h = await apiFetch<{
          success: true;
          data: { items: { id: string; result: string; createdAt: string }[] };
        }>('/api/v1/auth/login-history', { accessToken: access });
        setHistory(h.data.items);
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Failed to load');
      }
    })();
  }, [access]);

  async function revoke(id: string) {
    const { access: a } = getStoredTokens();
    if (!a) return;
    await apiFetch(`/api/v1/sessions/${id}`, { method: 'DELETE', accessToken: a });
    const s = await apiFetch<{
      success: true;
      data: { items: { id: string; ipAddress: string | null; userAgent: string | null; isCurrent: boolean }[] };
    }>('/api/v1/sessions', { accessToken: a });
    setSessions(s.data.items);
  }

  async function changePw(e: React.FormEvent) {
    e.preventDefault();
    const { access: a } = getStoredTokens();
    if (!a) return;
    await apiFetch('/api/v1/auth/password/change', {
      method: 'POST',
      accessToken: a,
      body: JSON.stringify({
        currentPassword: curPw,
        newPassword: newPw,
        revokeOtherSessions: true,
      }),
    });
    clearStoredTokens();
    window.location.href = '/login';
  }

  if (!access) {
    return (
      <Shell>
        <p className="text-muted-foreground">Please sign in.</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-semibold">Security dashboard</h1>
          <p className="text-muted-foreground">Sessions, password, and recent sign-in activity.</p>
        </div>
        {err && <p className="text-red-400">{err}</p>}
        {me && (
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>Email: {me.email}</p>
              <p>Status: {me.status}</p>
              <p>Verified: {me.emailVerifiedAt ? 'yes' : 'no'}</p>
              <p>Roles: {me.roles.join(', ')}</p>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Active sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded border border-border p-3 text-sm">
                <div>
                  <p className="font-mono text-xs">{s.id.slice(0, 12)}…</p>
                  <p className="text-muted-foreground">{s.ipAddress ?? '—'} · {s.userAgent?.slice(0, 60) ?? '—'}</p>
                  {s.isCurrent && <p className="text-primary">Current session</p>}
                </div>
                {!s.isCurrent && (
                  <Button type="button" variant="outline" size="sm" onClick={() => void revoke(s.id)}>
                    Revoke
                  </Button>
                )}
              </div>
            ))}
            {sessions.length === 0 && <p className="text-sm text-muted-foreground">No active sessions.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3 max-w-md" onSubmit={(e) => void changePw(e)}>
              <div className="space-y-2">
                <Label htmlFor="c">Current</Label>
                <Input id="c" type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="n">New</Label>
                <Input id="n" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
              </div>
              <Button type="submit">Update password</Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent login activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {history.map((h) => (
              <div key={h.id} className="flex justify-between border-b border-border py-2">
                <span>{h.result}</span>
                <span className="text-muted-foreground">{new Date(h.createdAt).toLocaleString()}</span>
              </div>
            ))}
            {history.length === 0 && <p className="text-muted-foreground">No history yet.</p>}
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}
