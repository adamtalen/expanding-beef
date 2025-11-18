/**
 * @fileOverview Defines the types and schemas for the Extract from PDF flow.
 *
 * - ExtractFromPdfInputSchema - Zod schema for the input.
 * - ExtractFromPdfInput - TypeScript type for the input.
 * - ExtractFromPdfOutputSchema - Zod schema for the output.
 * - ExtractFromPdfOutput - TypeScript type for the output.
 */

import {z} from 'genkit';

export const ExtractFromPdfInputSchema = z.object({
  pdfDataUri: z.string().describe("A PDF file encoded as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:application/pdf;base64,<encoded_data>'."),
  action: z.enum(['extract', 'summarize', 'both']).describe("The action to perform on the PDF. 'extract' for full text, 'summarize' for a summary, or 'both'."),
  userEmail: z.string().email().optional().describe('The email of the user to notify.'),
  runId: z.string().describe('The unique ID for this tool run.'),
  toolName: z.string().describe('The name of the tool being run.'),
  timestamp: z.string().datetime().describe('The ISO 8601 timestamp of when the run was initiated.'),
  userId: z.string().describe("The user's unique ID."),
});
export type ExtractFromPdfInput = z.infer<typeof ExtractFromPdfInputSchema>;

export const ExtractFromPdfOutputSchema = z.string().describe('The response from the PDF extraction webhook.');
export type ExtractFromPdfOutput = z.infer<typeof ExtractFromPdfOutputSchema>;
