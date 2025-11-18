
'use server';
/**
 * @fileOverview A flow to interact with ChatGPT, log the conversation, and return a response.
 *
 * - chatWithGpt - Handles the chat logic.
 * - ChatWithGptInput - The input type for the function.
 * - ChatWithGptOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getAdminApp } from '@/firebase/admin';
import { getFirestore } from 'firebase-admin/firestore';


// --- Zod Schemas and TypeScript Types ---
export const ChatWithGptInputSchema = z.object({
    userId: z.string().describe("The user's unique ID."),
    userEmail: z.string().email().describe("The user's email address."),
    prompt: z.string().describe('The user prompt to send to the model.'),
    model: z.string().optional().default('gpt-4o').describe('The OpenAI model to use.'),
    operations_area: z.string().describe('The operational area for context.'),
    conversationId: z.string().optional().describe('The existing conversation ID to continue a thread.'),
});
export type ChatWithGptInput = z.infer<typeof ChatWithGptInputSchema>;

export const ChatWithGptOutputSchema = z.object({
    response: z.string().describe('The response from the model.'),
    conversationId: z.string().describe('The ID of the conversation thread.'),
});
export type ChatWithGptOutput = z.infer<typeof ChatWithGptOutputSchema>;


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
