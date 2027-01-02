import type { Metadata, Viewport } from 'next';
import { Figtree, Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';
import { RegisterServiceWorker } from './RegisterServiceWorker';

// Loaded when the app is built and served from the app itself, with no request to another site.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const figtree = Figtree({ subsets: ['latin'], weight: '700', variable: '--font-figtree', display: 'swap' });

export const metadata: Metadata = {
  title: 'Goal tracker',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B0D10',
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${figtree.variable}`}>
      <body>
        <RegisterServiceWorker />
        {children}
      </body>
    </html>
  );
}
