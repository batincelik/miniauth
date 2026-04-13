import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MiniAuth — Identity Platform',
  description: 'Authentication and identity management console',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
