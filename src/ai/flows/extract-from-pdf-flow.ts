
'use server';
/**
 * @fileOverview A flow to extract text from a PDF by sending it to a webhook.
 *
 * - extractFromPdf - Extracts text from a PDF data URI.
 */

import {ai} from '@/ai/genkit';
import {
  ExtractFromPdfInput,
  ExtractFromPdfInputSchema,
  ExtractFromPdfOutput,
  ExtractFromPdfOutputSchema,
} from './extract-from-pdf-types';

export async function extractFromPdf(input: ExtractFromPdfInput): Promise<ExtractFromPdfOutput> {
  return extractFromPdfFlow(input);
}

const extractFromPdfFlow = ai.defineFlow(
  {
    name: 'extractFromPdfFlow',
    inputSchema: ExtractFromPdfInputSchema,
    outputSchema: ExtractFromPdfOutputSchema,
  },
  async (input) => {
    const webhookUrl = process.env.TOOL_EXTRACT_FROM_PDF_WEBHOOK;
    if (!webhookUrl) {
      throw new Error('TOOL_EXTRACT_FROM_PDF_WEBHOOK environment variable is not set.');
    }

    console.log(`Sending PDF data to webhook for runId: ${input.runId} with action: ${input.action}`);
    
    // Send a simple JSON payload to the webhook.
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
    
    const responseData = await response.text();
    
    // n8n can return different content types, so we try to parse as JSON but fall back to text.
    try {
        // Prettify the JSON string if it is JSON
        const jsonResponse = JSON.parse(responseData);
        return JSON.stringify(jsonResponse, null, 2);
    } catch (e) {
        // If it's not JSON, return the raw text
        return responseData;
    }
  }
);
