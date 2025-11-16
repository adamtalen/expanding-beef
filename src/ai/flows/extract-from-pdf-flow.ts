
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
    const { webhookUrl, pdfDataUri, userEmail } = input;

    console.log('Sending PDF data to webhook for user:', userEmail);
    
    // Construct the webhook URL with the email as a query parameter
    const url = new URL(webhookUrl);
    if (userEmail) {
      url.searchParams.append('email', userEmail);
    }

    // Extract only the Base64 part of the data URI.
    const base64Data = pdfDataUri.split(',')[1];
    if (!base64Data) {
        throw new Error('Invalid data URI provided for PDF.');
    }
    
    // Decode the Base64 string into a binary Buffer.
    const pdfBuffer = Buffer.from(base64Data, 'base64');

    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        // Set the content type to indicate a binary PDF file.
        'Content-Type': 'application/pdf',
      },
      // Send the binary buffer directly as the body.
      body: pdfBuffer,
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
