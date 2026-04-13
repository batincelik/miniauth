'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell } from '@/components/shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiFetch, getStoredTokens } from '@/lib/api';

interface UserRow {
  id: string;
  email: string;
  status: string;
}

export default function AdminPage() {
  const { access } = getStoredTokens();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [audit, setAudit] = useState<{ id: string; action: string; createdAt: string }[]>([]);
  const [events, setEvents] = useState<{ id: string; email: string; result: string; createdAt: string }[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!access) return;
    try {
      const u = await apiFetch<{ success: true; data: { items: UserRow[] } }>('/api/v1/admin/users', {
        accessToken: access,
      });
      setUsers(u.data.items);
      const a = await apiFetch<{ success: true; data: { items: { id: string; action: string; createdAt: string }[] } }>(
        '/api/v1/admin/audit',
        { accessToken: access },
      );
      setAudit(a.data.items);
      const e = await apiFetch<{
        success: true;
        data: { items: { id: string; email: string; result: string; createdAt: string }[] };
      }>('/api/v1/admin/security-events', { accessToken: access });
      setEvents(e.data.items);
      setErr(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Forbidden or failed to load');
    }
  }, [access]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStatus(id: string, status: string) {
    if (!access) return;
    await apiFetch(`/api/v1/admin/users/${id}/status`, {
      method: 'PATCH',
      accessToken: access,
      body: JSON.stringify({ status }),
    });
    await load();
  }

  if (!access) {
    return (
      <Shell>
        <p className="text-muted-foreground">Sign in as admin.</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-semibold">Admin console</h1>
          <p className="text-muted-foreground">Users, audit trail, and security events.</p>
        </div>
        {err && <p className="text-red-400">{err}</p>}
        <Card>
          <CardHeader>
            <CardTitle>Users</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {users.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 text-sm">
                <div>
                  <p className="font-medium">{u.email}</p>
                  <p className="text-muted-foreground">{u.status}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" type="button" onClick={() => void setStatus(u.id, 'LOCKED')}>
                    Lock
                  </Button>
                  <Button size="sm" variant="outline" type="button" onClick={() => void setStatus(u.id, 'ACTIVE')}>
                    Activate
                  </Button>
                  <Button size="sm" variant="outline" type="button" onClick={() => void setStatus(u.id, 'DISABLED')}>
                    Disable
                  </Button>
                </div>
              </div>
            ))}
            {users.length === 0 && !err && <p className="text-sm text-muted-foreground">No users.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Audit log</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {audit.map((a) => (
              <div key={a.id} className="flex justify-between border-b border-border py-1">
                <span>{a.action}</span>
                <span className="text-muted-foreground">{new Date(a.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Security events</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {events.map((ev) => (
              <div key={ev.id} className="flex justify-between border-b border-border py-1">
                <span>
                  {ev.email} — {ev.result}
                </span>
                <span className="text-muted-foreground">{new Date(ev.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}
