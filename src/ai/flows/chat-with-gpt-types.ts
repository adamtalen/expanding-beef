/**
 * @fileOverview Defines the types and schemas for the ChatGPT flow.
 *
 * - ChatWithGptInputSchema - Zod schema for the input.
 * - ChatWithGptInput - TypeScript type for the input.
 * - ChatWithGptOutputSchema - Zod schema for the output.
 * - ChatWithGptOutput - TypeScript type for the output.
 */

import { z } from 'genkit';

export const ChatWithGptInputSchema = z.object({
  userId: z.string().describe("The user's unique ID."),
  userEmail: z.string().email().describe("The user's email address."),
  prompt: z.string().describe('The user prompt to send to the model.'),
  imageUri: z.string().optional().describe("An image file encoded as a data URI. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
  model: z.string().optional().default('gemini-1.5-flash-latest').describe('The AI model to use.'),
  operations_area: z.string().describe('The operational area for context.'),
  conversationId: z.string().optional().describe('The existing conversation ID to continue a thread.'),
});
export type ChatWithGptInput = z.infer<typeof ChatWithGptInputSchema>;

export const ChatWithGptOutputSchema = z.object({
  response: z.string().describe('The response from the model.'),
  conversationId: z.string().describe('The ID of the conversation thread.'),
});
export type ChatWithGptOutput = z.infer<typeof ChatWithGptOutputSchema>;
