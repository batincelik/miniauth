import Link from 'next/link';
import { Shell } from '@/components/shell';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <Shell>
      <div className="space-y-8">
        <div className="space-y-3">
          <p className="text-sm uppercase tracking-widest text-primary">Identity platform</p>
          <h1 className="text-4xl font-bold tracking-tight">Operate auth like a product team</h1>
          <p className="max-w-2xl text-muted-foreground">
            Register applications, manage users and sessions, audit security events, and extend toward OAuth — with
            production-minded defaults.
          </p>
        </div>
        <div className="flex gap-3">
          <Button asChild>
            <Link href="/register">Create account</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </div>
    </Shell>
  );
}
