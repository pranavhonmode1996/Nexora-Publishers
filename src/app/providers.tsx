'use client';

import type { ReactNode } from 'react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from '@/styles/theme';
import { AuthProvider } from '@/components/auth/AuthProvider';

export function Providers({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={theme}><CssBaseline /><AuthProvider>{children}</AuthProvider></ThemeProvider>;
}
