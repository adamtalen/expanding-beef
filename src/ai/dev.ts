
import { config } from 'dotenv';
config({ path: '.env.local' });
config();

import '@/ai/flows/validate-tool-inputs.ts';
import '@/ai/flows/qualify-lead-flow.ts';
import '@/ai/flows/extract-from-pdf-flow.ts';
import '@/ai/flows/create-filestore-flow.ts';
import '@/ai/flows/generic-webhook-flow.ts';
import '@/ai/flows/chat-with-gpt-flow.ts';
