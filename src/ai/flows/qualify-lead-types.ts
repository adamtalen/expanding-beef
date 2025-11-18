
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
  linkedinUrls: z.array(z.string().url()).describe('An array of LinkedIn profile URLs.'),
  criteria: z.string().describe('The criteria for qualifying the leads.'),
  runId: z.string().describe('The unique ID for this tool run.'),
  toolName: z.string().describe('The name of the tool being run.'),
  timestamp: z.string().datetime().describe('The ISO 8601 timestamp of when the run was initiated.'),
  userId: z.string().describe("The user's unique ID."),
  notificationEmail: z.string().email().optional().describe("The user's email address for notifications."),
});
export type QualifyLeadInput = z.infer<typeof QualifyLeadInputSchema>;

export const QualifyLeadOutputSchema = z.string().describe('The response from the lead qualification webhook.');
export type QualifyLeadOutput = z.infer<typeof QualifyLeadOutputSchema>;
