import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/src/data/siteConfig';
import { ClientProviders } from './client-providers';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: `${SITE_CONFIG.siteName} — ${SITE_CONFIG.tagline}`,
    template: `%s | ${SITE_CONFIG.siteName}`,
  },
  description: `Australia's direct source for precision car parts, engine service kits, brake upgrades, 4x4 accessories and more. Free shipping over $${SITE_CONFIG.commerce.freeShippingThreshold}. ABN ${SITE_CONFIG.abn}.`,
  metadataBase: new URL(SITE_CONFIG.canonicalBase),
  openGraph: {
    type: 'website',
    siteName: SITE_CONFIG.siteName,
    locale: 'en_AU',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body className="flex min-h-screen flex-col bg-white text-slate-900 antialiased">
        <ClientProviders>
          {children}
        </ClientProviders>
      </body>
    </html>
  );
}
