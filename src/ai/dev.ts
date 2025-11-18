
// IMPORTANT: This line must be the first to execute to ensure secrets are loaded.
import { config } from 'dotenv';
config({ path: '.env.local' });
config(); // Also load .env if it exists, for non-secret vars.

// Dynamically import flows after environment is configured.
// This prevents race conditions and initialization errors with Firebase Admin, etc.
async function start() {
    await import('@/ai/flows/validate-tool-inputs.ts');
    await import('@/ai/flows/qualify-lead-flow.ts');
    await import('@/ai/flows/extract-from-pdf-flow.ts');
    await import('@/ai/flows/create-filestore-flow.ts');
    await import('@/ai/flows/generic-webhook-flow.ts');
    await import('@/ai/flows/chat-with-gpt-flow.ts');
}

start();
