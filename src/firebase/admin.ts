
import * as admin from 'firebase-admin';

// This is a singleton to ensure we only initialize the admin app once.
let adminApp: admin.app.App;

/**
 * A robust, singleton-pattern function to get the initialized Firebase Admin App.
 * This pattern prevents re-initialization errors in hot-reloading environments like Next.js development.
 */
function initializeAdminApp(): admin.app.App {
    // If the app is already initialized, return it.
    if (admin.apps.length > 0 && admin.apps[0]) {
        return admin.apps[0];
    }
    
    // Check for credentials in environment variables.
    if (process.env.FIREBASE_ADMIN_SDK_BASE64) {
        try {
            const serviceAccountJson = Buffer.from(process.env.FIREBASE_ADMIN_SDK_BASE64, 'base64').toString('utf8');
            const serviceAccount = JSON.parse(serviceAccountJson);

            return admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
                projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
            });
        } catch (e) {
            console.error("Error initializing Firebase Admin SDK with credentials:", e);
            throw new Error("Could not initialize Firebase Admin SDK. Service account may be invalid.");
        }
    } else {
        // Fallback for local development or environments without explicit credentials
        console.warn("FIREBASE_ADMIN_SDK_BASE64 not set. Initializing without credentials for local emulator or assumed default environment.");
        return admin.initializeApp({
            projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        });
    }
}

/**
 * Returns the singleton instance of the Firebase Admin App.
 */
export function getAdminApp(): admin.app.App {
  if (!adminApp) {
    adminApp = initializeAdminApp();
  }
  return adminApp;
}
