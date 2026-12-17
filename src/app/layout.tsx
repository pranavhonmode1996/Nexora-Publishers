import type { Metadata } from 'next';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { Providers } from './providers';
import './globals.scss';

export const metadata: Metadata = {
  title: 'Scholara — Open-Access Scholarly Publishing',
  description: 'Publish your research and reach the world with transparent peer review across 180+ open-access journals.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppRouterCacheProvider><Providers>{children}</Providers></AppRouterCacheProvider></body></html>;
}
