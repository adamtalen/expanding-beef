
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
import { z } from 'zod';

export async function extractFromPdf(input: ExtractFromPdfInput): Promise<ExtractFromPdfOutput> {
  return extractFromPdfFlow(input);
}

const extractFromPdfFlow = ai.defineFlow(
  {
    name: 'extractFromPdfFlow',
    inputSchema: ExtractFromPdfInputSchema,
    outputSchema: z.string(), // We expect a string back (text or JSON string)
  },
  async (input) => {
    const webhookUrl = process.env.TOOL_EXTRACT_FROM_PDF_WEBHOOK;
    if (!webhookUrl) {
      throw new Error('TOOL_EXTRACT_FROM_PDF_WEBHOOK environment variable is not set.');
    }

    console.log(`Sending PDF data to webhook for runId: ${input.runId} with action: ${input.action}`);
    
    // 1. Convert data URI to a Buffer/Blob
    const base64String = input.pdfDataUri.split(',')[1];
    if (!base64String) {
        throw new Error('Invalid PDF data URI format.');
    }
    const pdfBuffer = Buffer.from(base64String, 'base64');
    const pdfBlob = new Blob([pdfBuffer], { type: 'application/pdf' });

    // 2. Create FormData and append the file and other fields
    const formData = new FormData();
    formData.append('file', pdfBlob, 'upload.pdf'); // 'file' is the key n8n expects for file uploads
    formData.append('action', input.action);
    formData.append('userEmail', input.userEmail || '');
    formData.append('runId', input.runId);
    formData.append('toolName', input.toolName);
    formData.append('timestamp', input.timestamp);

    // 3. Send as multipart/form-data
    // Note: We do NOT set the 'Content-Type' header manually. 
    // The browser will automatically set it to 'multipart/form-data' with the correct boundary.
    const response = await fetch(webhookUrl, {
      method: 'POST',
      body: formData,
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

    