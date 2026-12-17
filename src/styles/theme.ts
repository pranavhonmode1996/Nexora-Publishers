import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: { mode: 'light', primary: { main: '#005f5b', contrastText: '#fff' }, secondary: { main: '#ba0035' }, background: { default: '#f6faf9', paper: '#fff' }, text: { primary: '#181c1c', secondary: '#3e4948' } },
  shape: { borderRadius: 12 },
  typography: { fontFamily: 'var(--font-body), Arial, sans-serif', h1: { fontFamily: 'var(--font-display), Georgia, serif', fontWeight: 700 }, h2: { fontFamily: 'var(--font-display), Georgia, serif', fontWeight: 700 } },
  components: { MuiButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, borderRadius: 999, minHeight: 44 } } }, MuiCard: { styleOverrides: { root: { borderRadius: 16, boxShadow: 'none' } } } },
});
