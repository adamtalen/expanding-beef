
'use server';
/**
 * @fileOverview A flow to qualify a sales lead by sending data to a webhook.
 *
 * - qualifyLead - Qualifies a lead based on a LinkedIn URL and criteria.
 * - QualifyLeadInput - The input type for the qualifyLead function.
 * - QualifyLeadOutput - The return type for the qualifyLead function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

export const QualifyLeadInputSchema = z.object({
  linkedinUrl: z.string().url().describe('The URL of the LinkedIn profile.'),
  criteria: z.string().describe('The criteria for qualifying the lead.'),
});
export type QualifyLeadInput = z.infer<typeof QualifyLeadInputSchema>;

export const QualifyLeadOutputSchema = z.string().describe('The response from the lead qualification webhook.');
export type QualifyLeadOutput = z.infer<typeof QualifyLeadOutputSchema>;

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
