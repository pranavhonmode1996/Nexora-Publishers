import 'server-only';

import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getDatabase } from 'firebase-admin/database';
import { getStorage } from 'firebase-admin/storage';

const ADMIN_APP_NAME = 'nexora-publisher-admin';

function getAdminApp() {
  const existing = getApps().find((app) => app.name === ADMIN_APP_NAME);
  if (existing) return existing;

  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const databaseURL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID is required for Firebase Admin.');
  if (!databaseURL) throw new Error('NEXT_PUBLIC_FIREBASE_DATABASE_URL is required for Firebase Admin.');

  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');
  const credential = clientEmail && privateKey
    ? cert({ projectId, clientEmail, privateKey })
    : applicationDefault();

  return initializeApp({ credential, projectId, databaseURL, storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET }, ADMIN_APP_NAME);
}

export function getFirebaseAdminAuth() {
  return getAuth(getAdminApp());
}

export function getFirebaseAdminDatabase() {
  return getDatabase(getAdminApp());
}

export function getFirebaseAdminStorage() {
  return getStorage(getAdminApp());
}
