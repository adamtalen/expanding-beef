
'use server';
/**
 * @fileOverview A flow to create a company intelligence filestore by calling a webhook.
 *
 * - createFilestore - Calls an n8n webhook to provision a new filestore.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

export const CreateFilestoreInputSchema = z.object({
  displayName: z.string().describe('The human-readable name for the new filestore.'),
});
export type CreateFilestoreInput = z.infer<typeof CreateFilestoreInputSchema>;

export const CreateFilestoreOutputSchema = z.object({
    fileSearchStoreId: z.string(),
    fileSearchStoreName: z.string(),
});
export type CreateFilestoreOutput = z.infer<typeof CreateFilestoreOutputSchema>;

export async function createFilestore(input: CreateFilestoreInput): Promise<CreateFilestoreOutput> {
  return createFilestoreFlow(input);
}

const createFilestoreFlow = ai.defineFlow(
  {
    name: 'createFilestoreFlow',
    inputSchema: CreateFilestoreInputSchema,
    outputSchema: CreateFilestoreOutputSchema,
  },
  async (input) => {
    const webhookUrl = process.env.CREATE_FILESTORE_WEBHOOK;
    if (!webhookUrl) {
      throw new Error('CREATE_FILESTORE_WEBHOOK environment variable is not set.');
    }

    console.log(`Sending request to create filestore: ${input.displayName}`);

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ displayName: input.displayName }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Webhook error:', errorText);
      throw new Error(`Webhook failed with status ${response.status}: ${errorText}`);
    }

    const responseData = await response.json();
    
    // The webhook returns an array with a single object
    if (Array.isArray(responseData) && responseData.length > 0) {
        const result = responseData[0];
        if (result.fileSearchStoreId && result.fileSearchStoreName) {
            return {
                fileSearchStoreId: result.fileSearchStoreId,
                fileSearchStoreName: result.fileSearchStoreName,
            };
        }
    }
    
    // If the response is not in the expected format
    console.error('Unexpected webhook response format:', responseData);
    throw new Error('Failed to parse filestore details from webhook response.');
  }
);
