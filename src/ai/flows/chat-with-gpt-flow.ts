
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
import { Part } from 'genkit';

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
        const adminApp = getAdminApp();
        const firestore = getFirestore(adminApp);

        const { userId, prompt, imageUri, model, operations_area, conversationId } = input;
        
        const promptParts: Part[] = [{ text: prompt }];
        if (imageUri) {
            promptParts.unshift({ media: { url: imageUri } });
        }

        const llmResponse = await ai.generate({
            model: `googleai/${model}`, // Assuming googleAI plugin is used, adjust if using another.
            prompt: promptParts,
        });

        const responseText = llmResponse.text;
        
        const timestamp = new Date().toISOString();
        
        const logCollectionRef = firestore.collection(`users/${userId}/chatgpt_logs`);
        
        // If a conversationId is provided, use it; otherwise, create a new document ref to get a new ID.
        const logDocRef = conversationId ? logCollectionRef.doc(conversationId) : logCollectionRef.doc();
        const currentConversationId = logDocRef.id;

        const logData = {
            id: currentConversationId,
            conversationId: currentConversationId,
            userId,
            prompt,
            response: responseText,
            model,
            operations_area,
            timestamp,
        };

        try {
            // Using set with merge is safe for both creating new and updating existing logs if needed in future.
            // For now, it will mostly create new docs grouped by conversationId.
            // A more robust implementation would fetch previous messages and add to an array.
            // For this version, we will create a new log entry for each turn.
            const newTurnRef = logCollectionRef.doc();
             await newTurnRef.set({
                id: newTurnRef.id,
                conversationId: currentConversationId,
                userId,
                prompt,
                response: responseText,
                model,
                operations_area,
                timestamp,
            });

        } catch (e) {
            console.error("Failed to write chat log to Firestore using Admin SDK:", e);
            throw new Error('Failed to log chat interaction.');
        }

        return {
            response: responseText,
            conversationId: currentConversationId,
        };
    }
);
