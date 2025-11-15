/**
 * @fileOverview Defines the types and schemas for the Sales Lead Qualifier flow.
 *
 * - QualifyLeadInputSchema - Zod schema for the input.
 * - QualifyLeadInput - TypeScript type for the input.
 * - QualifyLeadOutputSchema - Zod schema for the output.
 * - QualifyLeadOutput - TypeScript type for the output.
 */

import {z} from 'genkit';

export const QualifyLeadInputSchema = z.object({
  linkedinUrl: z.string().url().describe('The URL of the LinkedIn profile.'),
  criteria: z.string().describe('The criteria for qualifying the lead.'),
  webhookUrl: z.string().url().describe('The webhook URL to send the data to.'),
});
export type QualifyLeadInput = z.infer<typeof QualifyLeadInputSchema>;

export const QualifyLeadOutputSchema = z.string().describe('The response from the lead qualification webhook.');
export type QualifyLeadOutput = z.infer<typeof QualifyLeadOutputSchema>;
