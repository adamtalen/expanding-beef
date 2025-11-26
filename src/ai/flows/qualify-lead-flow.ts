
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
    const webhookUrl = process.env.TOOL_SALES_LEAD_QUALIFIER_WEBHOOK;
    if (!webhookUrl) {
        throw new Error('TOOL_SALES_LEAD_QUALIFIER_WEBHOOK environment variable is not set.');
    }
    
    // Construct the webhook body with the expected properties.
    const webhookBody = {
        linkedinUrls: input.linkedinUrls,
        criteria: input.criteria,
        runId: input.runId,
        toolName: input.toolName,
        timestamp: input.timestamp,
        userId: input.userId,
        notificationEmail: input.notificationEmail
    };
    
    console.log('--- Sending to Sales Lead Qualifier Webhook ---');
    console.log(JSON.stringify(webhookBody, null, 2));


    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(webhookBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Webhook error:', errorText);
      throw new Error(`Webhook failed with status ${response.status}: ${errorText}`);
    }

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
