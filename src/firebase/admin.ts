
import * as admin from 'firebase-admin';

// This is a singleton to ensure we only initialize the admin app once.
let adminApp: admin.app.App;

function initializeAdminApp(): admin.app.App {
    // If the default app is already initialized, return it.
    if (admin.apps.length > 0 && admin.apps[0]) {
        return admin.apps[0];
    }

    // Check if running in a server environment where environment variables are available
    if (process.env.FIREBASE_ADMIN_SDK_BASE64) {
        const serviceAccountKeyBase64 = process.env.FIREBASE_ADMIN_SDK_BASE64;
        
        try {
            const serviceAccountJson = Buffer.from(serviceAccountKeyBase64, 'base64').toString('utf8');
            const serviceAccount = JSON.parse(serviceAccountJson);

            adminApp = admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
                projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
            }); 
            return adminApp;
        } catch(e) {
            console.error("Error initializing Firebase Admin SDK:", e);
            throw new Error("Could not initialize Firebase Admin SDK. Service account may be invalid.");
        }
    } else {
        // Fallback for local development if the main env var isn't set
        console.warn("FIREBASE_ADMIN_SDK_BASE64 not set. Initializing without credentials for local emulator.")
         adminApp = admin.initializeApp({
            projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        });
        return adminApp;
    }
}

export function getAdminApp(): admin.app.App {
  if (!adminApp) {
    adminApp = initializeAdminApp();
  }
  return adminApp;
}
