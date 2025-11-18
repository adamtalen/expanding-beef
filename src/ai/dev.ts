
import { config } from 'dotenv';
config();

import '@/ai/flows/validate-tool-inputs.ts';
import '@/ai/flows/qualify-lead-flow.ts';
import '@/ai/flows/extract-from-pdf-flow.ts';
import '@/ai"use server";
/**
 * @fileOverview A flow to interact with ChatGPT, log the conversation, and return a response.
 *
 * - chatWithGpt - Handles the chat logic.
 * - ChatWithGptInput - The input type for the function.
 * - ChatWithGptOutput - The return type for the function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { doc, setDoc, collection, Firestore } from 'firebase/firestore';
import { getAdminApp } from '@/firebase/admin';

// Initialize Firestore from the admin app
const firestore = getAdminApp().firestore();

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
        const { userId, prompt, model, operations_area, conversationId } = input;
        
        // This is a placeholder. In a real scenario, you would call the
        // OpenAI API here using the prompt and model.
        const mockApiResponse = `This is a mock response from the ${model} model for your prompt: "${prompt}". The operational area is ${operations_area}.`;
        
        const timestamp = new Date().toISOString();
        
        // Determine if this is a new conversation or a continuation
        const currentConversationId = conversationId || doc(collection(firestore, `users/${userId}/chatgpt_logs`)).id;

        // Log the interaction to Firestore
        // Note: For a real chat app, you'd store messages within a conversation document.
        // Here, we'll create a new log entry for each turn for simplicity.
        const logRef = doc(firestore, `users/${userId}/chatgpt_logs`, doc(collection(firestore, 'id')).id);
        const logData = {
            id: logRef.id,
            conversationId: currentConversationId,
            userId,
            prompt,
            response: mockApiResponse,
            model,
            operations_area,
            timestamp,
        };

        try {
            await setDoc(logRef, logData);
        } catch (e) {
            console.error("Failed to write chat log to Firestore:", e);
            // Decide if you want to throw an error or just log it
            // For now, we'll continue so the user gets a response
        }

        return {
            response: mockApiResponse,
            conversationId: currentConversationId,
        };
    }
);
/flows/create-filestore-flow.ts';
import '@/ai/flows/generic-webhook-flow.ts';
import '@/ai/flows/chat-with-gpt-flow.ts';


    

    