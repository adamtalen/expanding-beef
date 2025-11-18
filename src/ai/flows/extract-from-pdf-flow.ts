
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

    const { pdfDataUri, userEmail, runId, toolName, timestamp, action } = input;

    console.log(`Sending PDF data to webhook for runId: ${runId} with action: ${action}`);
    
    // Extract only the Base64 part of the data URI.
    const base64Data = pdfDataUri.split(',')[1];
    if (!base64Data) {
        throw new Error('Invalid data URI provided for PDF.');
    }
    
    // Decode the Base64 string into a binary Buffer.
    const pdfBuffer = Buffer.from(base64Data, 'base64');
    
    // Create a FormData object to send multipart data
    const formData = new FormData();
    // The 'file' field is what n8n will typically look for a file in
    formData.append('file', new Blob([pdfBuffer], { type: 'application/pdf' }), 'document.pdf');
    if (action) formData.append('action', action);
    if (userEmail) formData.append('email', userEmail);
    if (runId) formData.append('run_id', runId);
    if (toolName) formData.append('tool_name', toolName);
    if (timestamp) formData.append('timestamp', timestamp);

    const response = await fetch(webhookUrl, {
      method: 'POST',
      // The 'Content-Type' header is set automatically by fetch for FormData
      body: formData,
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
