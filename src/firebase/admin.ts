
import * as admin from 'firebase-admin';

// This is a singleton to ensure we only initialize the admin app once.
let adminApp: admin.app.App;

function initializeAdminApp() {
    // Check if running in a server environment where environment variables are available
    if (process.env.FIREBASE_ADMIN_SDK_BASE64) {
        const serviceAccountKeyBase64 = process.env.FIREBASE_ADMIN_SDK_BASE64;
        
        try {
            const serviceAccountJson = Buffer.from(serviceAccountKeyBase64, 'base64').toString('utf8');
            const serviceAccount = JSON.parse(serviceAccountJson);

            // Use a unique name for the admin app instance to avoid conflicts
            return admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
                projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
            }, 'adminApp'); 
        } catch(e) {
            console.error("Error initializing Firebase Admin SDK:", e);
            throw new Error("Could not initialize Firebase Admin SDK. Service account may be invalid.");
        }
    } else if (process.env.NODE_ENV !== 'production') {
        // Fallback for local development if the main env var isn't set
        // This is useful for running Genkit flows locally without a .env.local file
        console.warn("FIREBASE_ADMIN_SDK_BASE64 not set. Attempting to initialize without credentials for local emulator.")
         return admin.initializeApp({
            projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        }, 'adminApp');
    }
    
    else {
        throw new Error('Firebase Admin SDK is not initialized. Ensure FIREBASE_ADMIN_SDK_BASE64 is set in your server environment.');
    }
}

export function getAdminApp(): admin.app.App {
  if (admin.apps.some(app => app?.name === 'adminApp')) {
    return admin.app('adminApp');
  }
  return initializeAdminApp();
}

    