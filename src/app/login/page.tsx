import type { Metadata } from 'next';
import { LoginPage } from '@/components/login-page/LoginPage';
export const metadata: Metadata = { title: 'Login — Scholara', description: 'Sign in to the Scholara author, reviewer, or editor portal.' };
export default function LoginRoute() { return <LoginPage />; }
