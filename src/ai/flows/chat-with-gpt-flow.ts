
'use server';
/**
 * @fileOverview A flow to interact with ChatGPT, log the conversation, and return a response.
 *
 * - chatWithGpt - Handles the chat logic.
 */

import { ai } from '@/ai/genkit';
import { getAdminApp } from '@/firebase/admin';
import { getFirestore } from 'firebase-admin/firestore';
import {
  ChatWithGptInput,
  ChatWithGptInputSchema,
  ChatWithGptOutput,
  ChatWithGptOutputSchema,
} from './chat-with-gpt-types';


// --- Main exported function ---
export async function chatWithGpt(input: ChatWithGptInput): Promise<ChatWithGptOutput> {
    return chatWithGptFlow(input);
}


// --- Genkit Flow Definition ---
const chatWithGptFlow = ai.defineFlow(
    {
        name: 'chatWithGptFlow',
        inputSchema: ChatWithGptInputSchema,
        outputSchema: ChatWithGptOutputSchema,
    },
    async (input) => {
        // Initialize Firestore inside the flow to prevent module-level initialization issues
        const adminApp = getAdminApp();
        const firestore = getFirestore(adminApp);

        const { userId, prompt, model, operations_area, conversationId } = input;
        
        // This is a placeholder. In a real scenario, you would call the
        // OpenAI API here using the prompt and model.
        const mockApiResponse = `This is a mock response from the ${model} model for your prompt: "${prompt}". The operational area is ${operations_area}.`;
        
        const timestamp = new Date().toISOString();
        
        // Use the Firestore Admin SDK to write the log
        const logCollectionRef = firestore.collection(`users/${userId}/chatgpt_logs`);
        const logDocRef = conversationId ? logCollectionRef.doc(conversationId) : logCollectionRef.doc();
        const currentConversationId = logDocRef.id;

        const logData = {
            id: currentConversationId,
            conversationId: currentConversationId,
            userId,
            prompt,
            response: mockApiResponse,
            model,
            operations_area,
            timestamp,
        };

        try {
            // Using the admin SDK, there are no security rules to worry about.
            await logDocRef.set(logData, { merge: true });
        } catch (e) {
            console.error("Failed to write chat log to Firestore using Admin SDK:", e);
            // Throw an error so the user knows something went wrong on the backend.
            throw new Error('Failed to log chat interaction.');
        }

        return {
            response: mockApiResponse,
            conversationId: currentConversationId,
        };
    }
);
