import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';
import { getFirestore } from 'firebase-admin/firestore';

try {
  process.loadEnvFile('.env.local');
} catch {
  // Deployment environments can provide variables directly without a local env file.
}

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const databaseURL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');

if (!projectId || !databaseURL) {
  throw new Error('Set FIREBASE_PROJECT_ID and NEXT_PUBLIC_FIREBASE_DATABASE_URL before migration.');
}

const credential = clientEmail && privateKey
  ? cert({ projectId, clientEmail, privateKey })
  : applicationDefault();
const app = getApps()[0] ?? initializeApp({ projectId, databaseURL, credential });
const database = getDatabase(app);
const firestore = getFirestore(app);

const usersSnapshot = await database.ref('users').get();
const users = usersSnapshot.val() && typeof usersSnapshot.val() === 'object' ? usersSnapshot.val() : {};
let migrated = 0;
let skipped = 0;

for (const [uid, userValue] of Object.entries(users)) {
  const profile = userValue && typeof userValue === 'object' ? userValue.profile : null;
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    skipped += 1;
    continue;
  }

  const userDocument = firestore.collection('users').doc(uid);
  const currentDocument = await userDocument.get();
  const currentProfile = currentDocument.data()?.profile;
  await userDocument.set({ profile: { ...profile, ...(currentProfile ?? {}) } }, { merge: true });
  migrated += 1;
}

console.log(`Registration profile migration complete: ${migrated} copied, ${skipped} skipped.`);
