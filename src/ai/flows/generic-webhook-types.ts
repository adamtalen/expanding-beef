
/**
 * @fileOverview Defines the types and schemas for the Generic Webhook flow.
 *
 * - GenericWebhookInputSchema - Zod schema for the input.
 * - GenericWebhookInput - TypeScript type for the input.
 * - GenericWebhookOutputSchema - Zod schema for the output.
 * - GenericWebhookOutput - TypeScript type for the output.
 */

import {z} from 'genkit';

export const GenericWebhookInputSchema = z.object({
  inputText: z.string().describe('The text input for the webhook.'),
  runId: z.string().describe('The unique ID for this tool run.'),
  toolName: z.string().describe('The name of the tool being run.'),
  timestamp: z.string().datetime().describe('The ISO 8601 timestamp of when the run was initiated.'),
  userId: z.string().describe("The user's unique ID."),
});
export type GenericWebhookInput = z.infer<typeof GenericWebhookInputSchema>;

export const GenericWebhookOutputSchema = z.string().describe('The response from the generic webhook.');
export type GenericWebhookOutput = z.infer<typeof GenericWebhookOutputSchema>;

    
