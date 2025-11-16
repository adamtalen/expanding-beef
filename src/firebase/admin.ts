
import * as admin from 'firebase-admin';

// This is a singleton to ensure we only initialize the admin app once.
let adminApp: admin.app.App;

export function getAdminApp(): admin.app.App {
  if (adminApp) {
    return adminApp;
  }

  const serviceAccountKeyBase64 = process.env.FIREBASE_ADMIN_SDK_BASE64;
  if (!serviceAccountKeyBase64) {
    throw new Error('FIREBASE_ADMIN_SDK_BASE64 environment variable is not set.');
  }

  const serviceAccountJson = Buffer.from(serviceAccountKeyBase64, 'base64').toString('utf8');
  const serviceAccount = JSON.parse(serviceAccountJson);

  adminApp = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  });

  return adminApp;
}
