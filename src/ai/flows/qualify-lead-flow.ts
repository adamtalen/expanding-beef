'use server';
/**
 * @fileOverview A flow to qualify a sales lead by sending data to a webhook.
 *
 * - qualifyLead - Qualifies a lead based on a LinkedIn URL and criteria.
 */

import {ai} from '@/ai/genkit';
import {
  QualifyLeadInput,
  QualifyLeadInputSchema,
  QualifyLeadOutput,
  QualifyLeadOutputSchema,
} from './qualify-lead-types';

export async function qualifyLead(input: QualifyLeadInput): Promise<QualifyLeadOutput> {
  return qualifyLeadFlow(input);
}

const qualifyLeadFlow = ai.defineFlow(
  {
    name: 'qualifyLeadFlow',
    inputSchema: QualifyLeadInputSchema,
    outputSchema: QualifyLeadOutputSchema,
  },
  async (input) => {
    const webhookUrl = 'https://n8nserver.wbcpartners.com/webhook/2541f12e-f167-4334-a718-065cf18ab461';

    console.log('Sending data to webhook:', input);

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Webhook error:', errorText);
      throw new Error(`Webhook failed with status ${response.status}: ${errorText}`);
    }

    // n8n can return different content types, handle text as a safe default
    const responseData = await response.text();
    
    // Check if the response is JSON and try to parse it prettily
    try {
        const jsonResponse = JSON.parse(responseData);
        return JSON.stringify(jsonResponse, null, 2);
    } catch (e) {
        // If it's not JSON, return the raw text
        return responseData;
    }
  }
);
