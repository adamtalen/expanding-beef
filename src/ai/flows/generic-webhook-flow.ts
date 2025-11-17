
'use server';
/**
 * @fileOverview A generic flow for calling a pre-configured webhook with text input.
 *
 * - callGenericWebhook - Sends data to a webhook URL from environment variables.
 */

import {ai} from '@/ai/genkit';
import {
  GenericWebhookInput,
  GenericWebhookInputSchema,
  GenericWebhookOutput,
  GenericWebhookOutputSchema,
} from './generic-webhook-types';

export async function callGenericWebhook(input: GenericWebhookInput): Promise<GenericWebhookOutput> {
  return genericWebhookFlow(input);
}

const genericWebhookFlow = ai.defineFlow(
  {
    name: 'genericWebhookFlow',
    inputSchema: GenericWebhookInputSchema,
    outputSchema: GenericWebhookOutputSchema,
  },
  async (input) => {
    const webhookUrl = process.env.GENERIC_WEBHOOK_URL;
    if (!webhookUrl) {
        throw new Error('GENERIC_WEBHOOK_URL environment variable is not set.');
    }
    
    const { ...dataToSend } = input;

    console.log(`Sending data to generic webhook for runId: ${dataToSend.runId}`);

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(dataToSend),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Webhook error:', errorText);
      throw new Error(`Webhook failed with status ${response.status}: ${errorText}`);
    }

    const responseData = await response.text();
    
    try {
        const jsonResponse = JSON.parse(responseData);
        return JSON.stringify(jsonResponse, null, 2);
    } catch (e) {
        return responseData;
    }
  }
);

    