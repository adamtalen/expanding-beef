
import * as admin from 'firebase-admin';

// This is a singleton to ensure we only initialize the admin app once.
let adminApp: admin.app.App;

export function getAdminApp(): admin.app.App {
  if (adminApp) {
    return adminApp;
  }

  // Check if running in a server environment where environment variables are available
  if (typeof process !== 'undefined' && process.env.FIREBASE_ADMIN_SDK_BASE64) {
    const serviceAccountKeyBase64 = process.env.FIREBASE_ADMIN_SDK_BASE64;
    
    try {
      const serviceAccountJson = Buffer.from(serviceAccountKeyBase64, 'base64').toString('utf8');
      const serviceAccount = JSON.parse(serviceAccountJson);

      adminApp = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      }, 'adminApp'); // Use a unique name for the admin app instance
    } catch(e) {
      console.error("Error initializing Firebase Admin SDK:", e);
      throw new Error("Could not initialize Firebase Admin SDK. Service account may be invalid.");
    }

  } else if (admin.apps.length > 0 && admin.app('adminApp')) {
      // If already initialized elsewhere (less ideal but a fallback)
      adminApp = admin.app('adminApp');
  } else {
    throw new Error('Firebase Admin SDK is not initialized. Ensure FIREBASE_ADMIN_SDK_BASE64 is set in your server environment.');
  }

  return adminApp;
}
