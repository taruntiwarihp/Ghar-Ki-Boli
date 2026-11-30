import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ghar Ki Boli',
  description: 'Keep your family language alive at home — voice-first.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f766e',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* Extensions like Grammarly add attributes to <body> before React loads;
          ignore that one-level mismatch instead of showing a hydration error. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
