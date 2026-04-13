'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shell } from '@/components/shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch, getStoredTokens } from '@/lib/api';

interface AppRow {
  id: string;
  name: string;
  slug: string;
  clientId: string;
  status: string;
  redirectUris: { uri: string; kind: string }[];
  allowedOrigins: { origin: string }[];
}

export default function AppsPage() {
  const { access } = getStoredTokens();
  const [items, setItems] = useState<AppRow[]>([]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [redirect, setRedirect] = useState('');
  const [secret, setSecret] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!access) return;
    const res = await apiFetch<{ success: true; data: { items: AppRow[] } }>('/api/v1/apps', {
      accessToken: access,
    });
    setItems(res.data.items);
  }, [access]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createApp(e: React.FormEvent) {
    e.preventDefault();
    if (!access) return;
    const res = await apiFetch<{
      success: true;
      data: { application: AppRow; clientSecret?: string };
    }>('/api/v1/apps', {
      method: 'POST',
      accessToken: access,
      body: JSON.stringify({
        name,
        slug,
        redirectUris: redirect ? [redirect] : [],
        allowedOrigins: [],
      }),
    });
    setSecret(res.data.clientSecret ?? null);
    setName('');
    setSlug('');
    setRedirect('');
    await load();
  }

  if (!access) {
    return (
      <Shell>
        <p className="text-muted-foreground">Sign in to manage applications.</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-semibold">Applications</h1>
          <p className="text-muted-foreground">OAuth-ready client configuration per app.</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Register application</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="grid max-w-lg gap-4 md:grid-cols-2" onSubmit={(e) => void createApp(e)}>
              <div className="space-y-2">
                <Label htmlFor="n">Name</Label>
                <Input id="n" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="s">Slug</Label>
                <Input id="s" value={slug} onChange={(e) => setSlug(e.target.value)} required />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="r">Redirect URI</Label>
                <Input id="r" value={redirect} onChange={(e) => setRedirect(e.target.value)} placeholder="https://…" />
              </div>
              <Button type="submit" className="md:col-span-2">
                Create
              </Button>
            </form>
            {secret && (
              <p className="mt-4 rounded border border-primary/30 bg-primary/5 p-3 text-sm">
                Copy your client secret now — it will not be shown again: <code className="break-all">{secret}</code>
              </p>
            )}
          </CardContent>
        </Card>
        <div className="space-y-3">
          {items.map((a) => (
            <Card key={a.id}>
              <CardHeader>
                <CardTitle className="text-base">
                  {a.name}{' '}
                  <span className="text-muted-foreground font-normal">({a.slug})</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  <span className="text-muted-foreground">client_id:</span> {a.clientId}
                </p>
                <p>
                  <span className="text-muted-foreground">redirects:</span>{' '}
                  {a.redirectUris.map((r) => r.uri).join(', ') || '—'}
                </p>
              </CardContent>
            </Card>
          ))}
          {items.length === 0 && <p className="text-sm text-muted-foreground">No applications yet.</p>}
        </div>
      </div>
    </Shell>
  );
}
